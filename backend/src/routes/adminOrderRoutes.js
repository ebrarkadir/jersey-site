const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');

// Tüm admin sipariş route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/orders - Tüm siparişleri listele (?status=pending filtre)
router.get('/', orderController.getAllOrders);

// GET /api/admin/orders/:id - Tek sipariş detayı (admin, tüm alanlar)
router.get('/:id', orderController.getOrderAdmin);

// PUT /api/admin/orders/:id/process - İşleme al (pending → processing)
router.put(
  '/:id/process',
  orderController.statusUpdateValidation,
  validate,
  orderController.processOrder
);

// PUT /api/admin/orders/:id/confirm - Sipariş verildi (processing → ordered)
router.put(
  '/:id/confirm',
  orderController.statusUpdateValidation,
  validate,
  orderController.confirmOrder
);

// PUT /api/admin/orders/:id/ship - Kargola (ordered → shipped)
router.put(
  '/:id/ship',
  orderController.shippingValidation,
  validate,
  orderController.shipOrder
);

// PUT /api/admin/orders/:id/deliver - Teslim edildi (shipped → delivered)
router.put(
  '/:id/deliver',
  orderController.statusUpdateValidation,
  validate,
  orderController.deliverOrder
);

// PUT /api/admin/orders/:id/cancel - İptal et (delivered hariç)
router.put(
  '/:id/cancel',
  orderController.statusUpdateValidation,
  validate,
  orderController.cancelOrder
);

// PUT /api/admin/orders/:id/note - Admin notu güncelle
router.put(
  '/:id/note',
  orderController.adminNoteValidation,
  validate,
  orderController.updateAdminNote
);

// PUT /api/admin/orders/:id/payment - Ödeme durumu güncelle
router.put('/:id/payment', orderController.updatePaymentStatus);

module.exports = router;
