const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// Tüm bildirim route'ları login gerektirir
router.use(protect);

// GET /api/notifications - Bildirimlerimi listele (?unread=true&page=1&limit=20)
router.get('/', notificationController.getMyNotifications);

// GET /api/notifications/unread-count - Okunmamış sayısı (badge)
router.get('/unread-count', notificationController.getUnreadCount);

// PUT /api/notifications/read-all - Tümünü okundu yap
router.put('/read-all', notificationController.markAllAsRead);

// PUT /api/notifications/:id/read - Tek bildirimi okundu yap
router.put(
  '/:id/read',
  notificationController.notificationIdValidation,
  validate,
  notificationController.markAsRead
);

module.exports = router;
