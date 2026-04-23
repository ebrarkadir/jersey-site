const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');

// Tüm audit route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/audit-logs - Audit log listesi (filtrelenebilir)
router.get(
  '/',
  auditController.auditLogListValidation,
  validate,
  auditController.getAuditLogs
);

// GET /api/admin/audit-logs/:id - Tek audit log detayı
router.get(
  '/:id',
  auditController.auditLogIdValidation,
  validate,
  auditController.getAuditLog
);

module.exports = router;
