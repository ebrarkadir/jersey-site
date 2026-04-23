const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');

// GET /api/categories - Aktif kategorileri listele (herkes erişebilir)
router.get('/', categoryController.getCategories);

module.exports = router;
