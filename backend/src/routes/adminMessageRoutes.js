const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');

// Tüm admin mesaj route'ları protect + admin middleware'inden geçer
router.use(protect, admin);

// GET /api/admin/messages - Tüm konuşmaları listele (?closed=true/false filtre)
router.get('/', messageController.getAllConversations);

// GET /api/admin/messages/:id - Konuşma detayı
router.get(
  '/:id',
  messageController.conversationIdValidation,
  validate,
  messageController.getConversationAdmin
);

// POST /api/admin/messages/:id/reply - Admin cevap yaz
router.post(
  '/:id/reply',
  messageController.replyValidation,
  validate,
  messageController.adminReply
);

// PUT /api/admin/messages/:id/close - Konuşmayı kapat
router.put(
  '/:id/close',
  messageController.conversationIdValidation,
  validate,
  messageController.closeConversation
);

module.exports = router;
