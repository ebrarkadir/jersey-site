const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// Tüm sepet route'ları login gerektirir
router.use(protect);

// GET /api/cart - Sepeti getir
router.get('/', cartController.getCart);

// POST /api/cart/items - Sepete ürün ekle
router.post(
  '/items',
  cartController.addItemValidation,
  validate,
  cartController.addItem
);

// PUT /api/cart/items/:productId/:size - Ürün adetini güncelle
router.put(
  '/items/:productId/:size',
  cartController.updateItemValidation,
  validate,
  cartController.updateItem
);

// DELETE /api/cart/items/:productId/:size - Ürünü sepetten çıkar
router.delete(
  '/items/:productId/:size',
  cartController.removeItemValidation,
  validate,
  cartController.removeItem
);

// DELETE /api/cart - Tüm sepeti temizle
router.delete('/', cartController.clearCart);

module.exports = router;
