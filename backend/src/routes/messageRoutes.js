const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// Tüm mesaj route'ları login gerektirir
router.use(protect);

// POST /api/messages - Yeni konuşma başlat
router.post(
  '/',
  messageController.newConversationValidation,
  validate,
  messageController.createConversation
);

// GET /api/messages - Kendi konuşmalarımı listele
router.get('/', messageController.getMyConversations);

// GET /api/messages/:id - Konuşma detayı
router.get(
  '/:id',
  messageController.conversationIdValidation,
  validate,
  messageController.getConversation
);

// POST /api/messages/:id/reply - Mevcut konuşmaya cevap yaz
router.post(
  '/:id/reply',
  messageController.replyValidation,
  validate,
  messageController.customerReply
);

// PUT /api/messages/:id/close - Konuşmayı kapat (customer)
router.put(
  '/:id/close',
  messageController.conversationIdValidation,
  validate,
  messageController.customerCloseConversation
);

module.exports = router;
