const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');

const upload = require('../middleware/categoryUpload');

// Tüm admin kategori route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/categories - Tüm kategorileri listele (Admin)
router.get('/', categoryController.getAllCategories);

// POST /api/admin/categories - Yeni kategori oluştur
router.post(
  '/',
  upload.single('image'),
  categoryController.categoryValidation,
  validate,
  categoryController.createCategory
);

// PUT /api/admin/categories/:id - Kategori güncelle
router.put(
  '/:id',
  upload.single('image'),
  categoryController.categoryUpdateValidation,
  validate,
  categoryController.updateCategory
);

// DELETE /api/admin/categories/:id - Kategori pasife al
router.delete('/:id', categoryController.deleteCategory);

module.exports = router;
