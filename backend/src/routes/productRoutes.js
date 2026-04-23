const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// GET /api/products - Aktif ürünleri listele (herkes erişebilir)
router.get('/', productController.getProducts);

// GET /api/products/:id - Ürün detayı (herkes erişebilir)
router.get('/:id', productController.getProduct);

module.exports = router;
