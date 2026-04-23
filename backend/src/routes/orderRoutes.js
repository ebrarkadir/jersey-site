const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// Tüm sipariş route'ları login gerektirir
router.use(protect);

// POST /api/orders - Yeni sipariş oluştur (manuel item listesiyle)
router.post(
  '/',
  orderController.orderValidation,
  validate,
  orderController.createOrder
);

// POST /api/orders/from-cart - Sepetten sipariş oluştur
router.post(
  '/from-cart',
  orderController.fromCartValidation,
  validate,
  orderController.createOrderFromCart
);

// GET /api/orders - Kullanıcının kendi siparişleri
router.get('/', orderController.getMyOrders);

// GET /api/orders/:id - Sipariş detayı (kendi siparişi)
router.get('/:id', orderController.getOrder);

// PUT /api/orders/:id/confirm-delivered - Sipariş teslim onayı (kendi siparişi)
router.put('/:id/confirm-delivered', orderController.confirmDeliveryCustomer);

module.exports = router;
