const { body, param } = require('express-validator');
const Review = require('../models/Review');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { createAuditLog } = require('../services/auditService');
const { sanitize } = require('../utils/sanitize');

// ============================================================
// Validation kuralları
// ============================================================

exports.reviewValidation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Puan 1 ile 5 arasında bir tam sayı olmalıdır'),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Yorum metni zorunludur')
    .isLength({ max: 1000 })
    .withMessage('Yorum en fazla 1000 karakter olabilir')
    .customSanitizer(sanitize),
];

exports.reviewUpdateValidation = [
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Puan 1 ile 5 arasında bir tam sayı olmalıdır'),
  body('comment')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Yorum metni boş olamaz')
    .isLength({ max: 1000 })
    .withMessage('Yorum en fazla 1000 karakter olabilir')
    .customSanitizer(sanitize),
];

exports.productIdValidation = [
  param('id').isMongoId().withMessage('Geçersiz ürün ID formatı'),
];

exports.reviewIdValidation = [
  param('id').isMongoId().withMessage('Geçersiz yorum ID formatı'),
];

// ============================================================
// Yardımcı: Pagination
// ============================================================
const paginate = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// ============================================================
// PUBLIC / KULLANICI İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Bir ürünün aktif yorumlarını listele
// @route   GET /api/products/:id/reviews
// @access  Public
// ============================================================
exports.getProductReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const productId = req.params.id;

  // Ürün var mı kontrol et
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  const filter = { product: productId, isActive: true };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name')
      .select('user rating comment createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: reviews,
    averageRating: product.averageRating,
    reviewCount: product.reviewCount,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Ürüne yorum ekle
// @route   POST /api/products/:id/reviews
// @access  Private
// ============================================================
exports.createReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const productId = req.params.id;

  // Ürün var mı ve aktif mi kontrol et
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }
  if (!product.isActive) {
    throw new ApiError(400, 'Pasif ürüne yorum yapılamaz');
  }

  // Aynı kullanıcı aynı ürüne daha önce yorum yapmış mı
  const existingReview = await Review.findOne({
    user: req.user._id,
    product: productId,
  });
  if (existingReview) {
    throw new ApiError(400, 'Bu ürüne zaten yorum yapmışsınız. Yorumunuzu güncelleyebilirsiniz.');
  }

  const review = await Review.create({
    user: req.user._id,
    product: productId,
    rating,
    comment,
  });

  // Ürün ortalama puanını güncelle
  await Review.calculateAverageRating(product._id);

  createAuditLog({
    req,
    actor: req.user,
    action: 'REVIEW_CREATED',
    entityType: 'Review',
    entityId: review._id,
    message: `Yeni ürün yorumu eklendi (Puan: ${rating})`,
    meta: { productId, rating },
  });

  res.status(201).json({
    success: true,
    message: 'Yorumunuz eklendi',
    data: review,
  });
});

// ============================================================
// @desc    Kendi yorumunu güncelle
// @route   PUT /api/products/:id/reviews
// @access  Private
// ============================================================
exports.updateReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const productId = req.params.id;

  const review = await Review.findOne({
    user: req.user._id,
    product: productId,
  });

  if (!review) {
    throw new ApiError(404, 'Bu ürüne ait yorumunuz bulunamadı');
  }

  if (!review.isActive) {
    throw new ApiError(400, 'Bu yorum admin tarafından kaldırılmış, güncellenemez');
  }

  if (rating !== undefined) review.rating = rating;
  if (comment !== undefined) review.comment = comment;

  await review.save();

  // Ürün ortalama puanını güncelle
  await Review.calculateAverageRating(review.product);

  createAuditLog({
    req,
    actor: req.user,
    action: 'REVIEW_UPDATED',
    entityType: 'Review',
    entityId: review._id,
    message: `Ürün yorumu güncellendi (Yeni Puan: ${review.rating})`,
    meta: { productId, rating: review.rating },
  });

  res.json({
    success: true,
    message: 'Yorumunuz güncellendi',
    data: review,
  });
});

// ============================================================
// ADMIN İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Tüm yorumları listele (admin)
// @route   GET /api/admin/reviews
// @access  Admin
// ============================================================
exports.getAllReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  const filter = {};

  // Ürüne göre filtre: ?product=PRODUCT_ID
  if (req.query.product) {
    filter.product = req.query.product;
  }

  // Aktiflik filtresi: ?isActive=true veya ?isActive=false
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true';
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name email')
      .populate('product', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: reviews,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Yorumu pasife al (admin soft delete)
// @route   DELETE /api/admin/reviews/:id
// @access  Admin
// ============================================================
exports.deactivateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new ApiError(404, 'Yorum bulunamadı');
  }

  review.isActive = false;
  await review.save();

  // Ürün ortalama puanını güncelle (pasif yorum hariç tutulur)
  await Review.calculateAverageRating(review.product);

  createAuditLog({
    req,
    actor: req.user,
    action: 'REVIEW_DELETED',
    entityType: 'Review',
    entityId: review._id,
    message: 'Yorum admin tarafından pasife alındı',
  });

  res.json({
    success: true,
    message: 'Yorum pasife alındı',
  });
});
