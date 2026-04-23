const { body, param } = require('express-validator');
const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sanitize } = require('../utils/sanitize');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// Validation kuralları
// ============================================================
exports.categoryValidation = [
  body('name').trim().notEmpty().withMessage('Kategori adı zorunludur').customSanitizer(sanitize),
];

exports.categoryUpdateValidation = [
  param('id').isMongoId().withMessage('Geçersiz kategori ID formatı'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Kategori adı boş olamaz')
    .customSanitizer(sanitize),
  body('description')
    .optional()
    .isString()
    .withMessage('Açıklama bir metin olmalıdır')
    .customSanitizer(sanitize),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive true veya false olmalıdır'),
];

// ============================================================
// @desc    Aktif kategorileri listele
// @route   GET /api/categories
// @access  Public
// ============================================================
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({
    createdAt: -1,
  });

  res.json({
    success: true,
    count: categories.length,
    data: categories,
  });
});

// ============================================================
// @desc    Tüm kategorileri listele (Admin için)
// @route   GET /api/admin/categories
// @access  Admin
// ============================================================
exports.getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({
    createdAt: -1,
  });

  res.json({
    success: true,
    count: categories.length,
    data: categories,
  });
});

// ============================================================
// @desc    Yeni kategori oluştur
// @route   POST /api/admin/categories
// @access  Admin
// ============================================================
exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description, isActive } = req.body;
  let image = '';

  if (req.file) {
    image = `/uploads/categories/${req.file.filename}`;
  }

  const category = await Category.create({ 
    name, 
    description,
    isActive: isActive !== undefined ? isActive : true,
    image
  });

  createAuditLog({
    req,
    actor: req.user,
    action: 'CATEGORY_CREATED',
    entityType: 'Category',
    entityId: category._id,
    message: `Kategori oluşturuldu: ${category.name}`,
  });

  res.status(201).json({
    success: true,
    data: category,
  });
});

// ============================================================
// @desc    Kategori güncelle
// @route   PUT /api/admin/categories/:id
// @access  Admin
// ============================================================
exports.updateCategory = asyncHandler(async (req, res) => {
  const { name, description, isActive } = req.body;

  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new ApiError(404, 'Kategori bulunamadı');
  }

  // İsim değişiyorsa aynı isimde başka kategori var mı kontrol et
  if (name && name !== category.name) {
    const duplicate = await Category.findOne({ name, _id: { $ne: category._id } });
    if (duplicate) {
      throw new ApiError(400, 'Bu isimde bir kategori zaten mevcut');
    }
  }

  // Alanları güncelle
  if (name !== undefined) category.name = name;
  if (description !== undefined) category.description = description;
  if (isActive !== undefined) category.isActive = isActive;
  
  if (req.file) {
    category.image = `/uploads/categories/${req.file.filename}`;
  }

  await category.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'CATEGORY_UPDATED',
    entityType: 'Category',
    entityId: category._id,
    message: `Kategori güncellendi: ${category.name}`,
    meta: { name, isActive },
  });

  res.json({
    success: true,
    message: 'Kategori güncellendi',
    data: category,
  });
});

// ============================================================
// @desc    Kategori pasife al (soft delete)
// @route   DELETE /api/admin/categories/:id
// @access  Admin
//
// Not: Kategori silinmek yerine pasife alınır.
// Bu kategoriye bağlı ürünler de pasife alınır.
// Böylece veri kaybı yaşanmaz ve ürünler de otomatik gizlenir.
// ============================================================
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new ApiError(404, 'Kategori bulunamadı');
  }

  // Kategoriyi pasife al
  category.isActive = false;
  await category.save();

  // Bu kategoriye bağlı tüm ürünleri de pasife al
  await Product.updateMany(
    { category: category._id },
    { isActive: false }
  );

  createAuditLog({
    req,
    actor: req.user,
    action: 'CATEGORY_DELETED',
    entityType: 'Category',
    entityId: category._id,
    message: `Kategori (ve bağlı ürünler) pasife alındı: ${category.name}`,
  });

  res.json({
    success: true,
    message: 'Kategori ve bağlı ürünler pasife alındı',
  });
});
