const express = require('express');
const router = express.Router({ mergeParams: true }); // productId paramını al
const reviewController = require('../controllers/reviewController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// GET /api/products/:id/reviews - Ürün yorumlarını listele (public)
router.get(
  '/',
  reviewController.productIdValidation,
  validate,
  reviewController.getProductReviews
);

// POST /api/products/:id/reviews - Yorum ekle (login gerekli)
router.post(
  '/',
  protect,
  reviewController.productIdValidation,
  reviewController.reviewValidation,
  validate,
  reviewController.createReview
);

// PUT /api/products/:id/reviews - Kendi yorumunu güncelle (login gerekli)
router.put(
  '/',
  protect,
  reviewController.productIdValidation,
  reviewController.reviewUpdateValidation,
  validate,
  reviewController.updateReview
);

module.exports = router;
