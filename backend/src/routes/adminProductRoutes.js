const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

// Tüm admin ürün route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/products - Tüm ürünleri listele (Admin)
router.get('/', productController.getAllProducts);

// POST /api/admin/products - Yeni ürün ekle
router.post(
  '/',
  upload.array('images', 5),
  (req, res, next) => {
    // FormData ile gelen string verileri orijinal tiplerine dönüştür
    if (typeof req.body.sizeStocks === 'string') {
      try { req.body.sizeStocks = JSON.parse(req.body.sizeStocks); } catch (e) {
        req.body.sizeStocks = {};
      }
    }
    if (typeof req.body.categories === 'string') {
      try { req.body.categories = JSON.parse(req.body.categories); } catch (e) {
        req.body.categories = [];
      }
    }
    if (typeof req.body.existingImages === 'string') {
      try { req.body.existingImages = JSON.parse(req.body.existingImages); } catch (e) {
        req.body.existingImages = [];
      }
    }
    if (req.body.isActive !== undefined) {
      req.body.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }
    next();
  },
  productController.productValidation,
  validate,
  productController.createProduct
);

// PUT /api/admin/products/:id - Ürün güncelle
router.put(
  '/:id',
  upload.array('images', 5),
  (req, res, next) => {
    // FormData ile gelen string verileri orijinal tiplerine dönüştür
    if (typeof req.body.sizeStocks === 'string') {
      try { req.body.sizeStocks = JSON.parse(req.body.sizeStocks); } catch (e) {
        req.body.sizeStocks = undefined; 
      }
    }
    if (typeof req.body.categories === 'string') {
      try { req.body.categories = JSON.parse(req.body.categories); } catch (e) {
        req.body.categories = undefined;
      }
    }
    if (typeof req.body.existingImages === 'string') {
      try { req.body.existingImages = JSON.parse(req.body.existingImages); } catch (e) {
        req.body.existingImages = [];
      }
    }
    if (req.body.isActive !== undefined) {
      req.body.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }
    next();
  },
  productController.productUpdateValidation,
  validate,
  productController.updateProduct
);

// DELETE /api/admin/products/:id - Ürün pasife al
router.delete('/:id', productController.deleteProduct);

module.exports = router;
