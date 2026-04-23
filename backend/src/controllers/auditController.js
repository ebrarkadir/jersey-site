const { param, query } = require('express-validator');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');

// ============================================================
// Validation kuralları
// ============================================================

exports.auditLogListValidation = [
  query('action').optional().isString().withMessage('action bir metin olmalıdır'),
  query('actor').optional().isMongoId().withMessage('Geçersiz actor ID formatı'),
  query('entityType')
    .optional()
    .isIn(['User', 'Category', 'Product', 'Order', 'Cart', 'Conversation', 'Review', 'Notification'])
    .withMessage('Geçersiz entityType'),
  query('page').optional().isInt({ min: 1 }).withMessage('page en az 1 olmalıdır'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit 1-100 arası olmalıdır'),
];

exports.auditLogIdValidation = [
  param('id').isMongoId().withMessage('Geçersiz audit log ID formatı'),
];

// ============================================================
// Yardımcı: Pagination
// ============================================================
const paginate = (q) => {
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// ============================================================
// @desc    Audit log listesi
// @route   GET /api/admin/audit-logs
// @access  Admin
// ============================================================
exports.getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  const filter = {};

  if (req.query.action) filter.action = req.query.action;
  if (req.query.actor) filter.actor = req.query.actor;
  if (req.query.entityType) filter.entityType = req.query.entityType;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Tek audit log detayı
// @route   GET /api/admin/audit-logs/:id
// @access  Admin
// ============================================================
exports.getAuditLog = asyncHandler(async (req, res) => {
  const log = await AuditLog.findById(req.params.id).populate('actor', 'name email role');

  if (!log) {
    throw new ApiError(404, 'Audit log bulunamadı');
  }

  res.json({
    success: true,
    data: log,
  });
});
