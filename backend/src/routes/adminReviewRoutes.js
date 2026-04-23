const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');

// Tüm admin review route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/reviews - Tüm yorumları listele (?product=ID&isActive=true filtre)
router.get('/', reviewController.getAllReviews);

// DELETE /api/admin/reviews/:id - Yorumu pasife al
router.delete(
  '/:id',
  reviewController.reviewIdValidation,
  validate,
  reviewController.deactivateReview
);

module.exports = router;
