const { param } = require('express-validator');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// Validation kuralları
// ============================================================

exports.notificationIdValidation = [
  param('id').isMongoId().withMessage('Geçersiz bildirim ID formatı'),
];

// ============================================================
// Yardımcı: Pagination
// ============================================================
const paginate = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// ============================================================
// @desc    Bildirimlerimi listele
// @route   GET /api/notifications
// @access  Private
// ============================================================
exports.getMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  const filter = { user: req.user._id };

  // Okunmamış filtresi: ?unread=true
  if (req.query.unread === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    unreadCount,
    data: notifications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Okunmamış bildirim sayısını getir (badge)
// @route   GET /api/notifications/unread-count
// @access  Private
// ============================================================
exports.getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.json({
    success: true,
    unreadCount,
  });
});

// ============================================================
// @desc    Tek bildirimi okundu olarak işaretle
// @route   PUT /api/notifications/:id/read
// @access  Private
// ============================================================
exports.markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    throw new ApiError(404, 'Bildirim bulunamadı');
  }

  // Sadece kendi bildirimini okundu yapabilir
  if (notification.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Bu bildirimi işaretleme yetkiniz yok');
  }

  notification.isRead = true;
  await notification.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'NOTIFICATION_READ',
    entityType: 'Notification',
    entityId: notification._id,
    message: 'Bildirim okundu',
  });

  res.json({
    success: true,
    message: 'Bildirim okundu olarak işaretlendi',
  });
});

// ============================================================
// @desc    Tüm bildirimleri okundu olarak işaretle
// @route   PUT /api/notifications/read-all
// @access  Private
// ============================================================
exports.markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { isRead: true }
  );

  createAuditLog({
    req,
    actor: req.user,
    action: 'NOTIFICATIONS_READ_ALL',
    entityType: 'Notification',
    message: `${result.modifiedCount} bildirim okundu olarak işaretlendi`,
    meta: { count: result.modifiedCount },
  });

  res.json({
    success: true,
    message: `${result.modifiedCount} bildirim okundu olarak işaretlendi`,
  });
});
