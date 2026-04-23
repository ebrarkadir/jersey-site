const { body, param } = require('express-validator');
const Product = require('../models/Product');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sanitize } = require('../utils/sanitize');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// Validation kuralları
// ============================================================
exports.productValidation = [
  body('name').trim().notEmpty().withMessage('Ürün adı zorunludur').customSanitizer(sanitize),
  body('category').notEmpty().withMessage('Kategori seçimi zorunludur'),
  body('price').isFloat({ min: 0 }).withMessage('Fiyat (USD) 0 veya daha büyük bir sayı olmalıdır'),
  body('image').optional().trim(), // Dosya yükleme varsa body.image opsiyonel
  body('images').optional().isArray(), // Arrays form data
  body('existingImages').optional().isArray(),
  body('description').trim().notEmpty().withMessage('Ürün açıklaması zorunludur').customSanitizer(sanitize),
  body('sizeStocks')
    .optional()
    .isObject()
    .withMessage('sizeStocks bir obje olmalıdır'),
];

exports.productUpdateValidation = [
  param('id').isMongoId().withMessage('Geçersiz ürün ID formatı'),
  body('name').optional().trim().notEmpty().withMessage('Ürün adı boş olamaz').customSanitizer(sanitize),
  body('category').optional().isMongoId().withMessage('Geçersiz kategori ID formatı'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Fiyat (USD) 0 veya daha büyük olmalıdır'),
  body('image').optional().trim(),
  body('images').optional().isArray(),
  body('existingImages').optional().isArray(),
  body('description').optional().trim().notEmpty().withMessage('Açıklama boş olamaz').customSanitizer(sanitize),
  body('sizeStocks')
    .optional()
    .isObject()
    .withMessage('sizeStocks bir obje olmalıdır'),
  body('isActive').optional().isBoolean().withMessage('isActive true veya false olmalıdır'),
];

// ============================================================
// @desc    Aktif ürünleri listele (kategori bilgisiyle birlikte)
// @route   GET /api/products
// @access  Public
// ============================================================
exports.getProducts = asyncHandler(async (req, res) => {
  // Query parametreleriyle filtreleme desteği
  const filter = { isActive: true };

  // Kategori ID'ye göre filtreleme: /api/products?category=xxx
  if (req.query.category) {
    filter.$or = [
      { category: req.query.category },
      { categories: req.query.category }
    ];
  }
  
  // Arama metnine göre filtreleme (name description içinde geçen kelimeler): /api/products?search=xxx
  if (req.query.search) {
     const searchRegex = new RegExp(req.query.search, 'i');
     filter.$or = [
       { name: searchRegex },
       { description: searchRegex }
     ];
  }

  // Sadece stokta olanlar filtresi: /api/products?inStock=true
  if (req.query.inStock === 'true') {
     filter.stock = { $gt: 0 };
  }

  const products = await Product.find(filter)
    .populate('category', 'name') // Eski alan
    .populate('categories', 'name') // Yeni alan
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: products.length,
    data: products,
  });
});

// ============================================================
// @desc    Tüm ürünleri listele (Admin için - pasifler dahil)
// @route   GET /api/admin/products
// @access  Admin
// ============================================================
exports.getAllProducts = asyncHandler(async (req, res) => {
// = [MODIFIED] populate both for backward compatibility
  const products = await Product.find()
    .populate('category', 'name') 
    .populate('categories', 'name')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: products.length,
    data: products,
  });
});

// ============================================================
// @desc    Tek ürün detayı
// @route   GET /api/products/:id
// @access  Public
// ============================================================
exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name')
    .populate('categories', 'name');

  // Public tarafta pasif ürünler görünmemeli
  if (!product || !product.isActive) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  res.json({
    success: true,
    data: product,
  });
});

// ============================================================
// @desc    Yeni ürün ekle
// @route   POST /api/admin/products
// @access  Admin
// ============================================================
exports.createProduct = asyncHandler(async (req, res) => {
  let { name, category, categories, price, description, sizeStocks } = req.body;
  let finalImages = [];
  
  if (req.files && req.files.length > 0) {
    req.files.forEach(file => {
      finalImages.push(`/uploads/products/${file.filename}`);
    });
  }

  if (finalImages.length === 0) {
    throw new ApiError(400, 'En az bir ürün görseli yüklemelisiniz');
  }

  // İlk görseli ana image olarak belirle (geri dönük uyumluluk)
  const image = finalImages[0];

  // Çoklu kategori vs tekli kategori (Admin formundan hangisi gelirse)
  // Eğer categories array olarak geldiyse onu kullan, gelmediyse tekli category'yi array yap
  let categoryArray = [];
  if (categories && Array.isArray(categories) && categories.length > 0) {
    categoryArray = categories;
    // Geri dönük uyumluluk için ilkini ana kategori yap
    if (!category) category = categories[0];
  } else if (category) {
    categoryArray = [category];
  }

  if (categoryArray.length === 0) {
    throw new ApiError(400, 'En az bir kategori seçmelisiniz');
  }

  // Kategorilerin varlığını kontrol et
  const validCategories = await Category.find({ _id: { $in: categoryArray }, isActive: true });
  if (validCategories.length === 0) {
    throw new ApiError(400, 'Geçerli bir kategori seçmelisiniz');
  }

  // sizeStocks string olarak gelebilir (FormData kullanımında), objeye çevir
  if (typeof sizeStocks === 'string') {
    try {
      sizeStocks = JSON.parse(sizeStocks);
    } catch (e) {
      console.error('sizeStocks parse hatası:', e);
    }
  }

  const product = await Product.create({
    name,
    category: category || categoryArray[0],
    categories: categoryArray,
    price: parseFloat(price),
    image,
    images: finalImages,
    description,
    sizeStocks,
  });

  createAuditLog({
    req,
    actor: req.user,
    action: 'PRODUCT_CREATED',
    entityType: 'Product',
    entityId: product._id,
    message: `Yeni ürün eklendi: ${product.name}`,
  });

  res.status(201).json({
    success: true,
    data: product,
  });
});

// ============================================================
// @desc    Ürün güncelle
// @route   PUT /api/admin/products/:id
// @access  Admin
// ============================================================
exports.updateProduct = asyncHandler(async (req, res) => {
  let { name, category, categories, price, description, sizeStocks, isActive } = req.body;
  // Dosya güncellemeleri
  let finalImages = [];
  
  // existingImages array olarak gelmiş olabilir
  let existingImages = req.body.existingImages;
  if (!existingImages) existingImages = [];
  if (typeof existingImages === 'string') {
    try { existingImages = JSON.parse(existingImages); } catch(e) { existingImages = []; }
  }
  if (!Array.isArray(existingImages)) {
    existingImages = [existingImages].filter(Boolean);
  }
  finalImages = [...existingImages];
  
  // Eğer yeni dosya yüklendiyse, their paths
  if (req.files && req.files.length > 0) {
    req.files.forEach(file => {
      finalImages.push(`/uploads/products/${file.filename}`);
    });
  }

  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  // Kategori güncellemeleri
  let categoryArray = product.categories;
  if (categories !== undefined) {
    if (Array.isArray(categories)) {
      categoryArray = categories;
      // İlkini ana kategori yap
      if (categories.length > 0) category = categories[0];
    } else if (categories) {
      categoryArray = [categories];
    }
  } else if (category) {
    categoryArray = [category];
  }

  // Alanları güncelle
  if (name !== undefined) product.name = name;
  if (category !== undefined) product.category = category;
  if (categoryArray !== undefined) product.categories = categoryArray;
  if (price !== undefined) product.price = parseFloat(price);
  if (finalImages.length > 0) {
    product.images = finalImages;
    product.image = finalImages[0];
  }
  if (description !== undefined) product.description = description;
  if (sizeStocks !== undefined) product.sizeStocks = sizeStocks;
  if (isActive !== undefined) product.isActive = (isActive === 'true' || isActive === true);

  await product.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'PRODUCT_UPDATED',
    entityType: 'Product',
    entityId: product._id,
    message: `Ürün güncellendi: ${product.name}`,
    meta: { isActive },
  });

  res.json({
    success: true,
    data: product,
  });
});

// ============================================================
// @desc    Ürün pasife al (soft delete)
// @route   DELETE /api/admin/products/:id
// @access  Admin
// ============================================================
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  product.isActive = false;
  await product.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'PRODUCT_DELETED',
    entityType: 'Product',
    entityId: product._id,
    message: `Ürün pasife alındı: ${product.name}`,
  });

  res.json({
    success: true,
    message: 'Ürün pasife alındı',
  });
});
