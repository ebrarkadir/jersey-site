const { body, param } = require('express-validator');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sendEmail } = require('../services/emailService');
const notificationService = require('../services/notificationService');
const { sanitize } = require('../utils/sanitize');
const { createAuditLog } = require('../services/auditService');

// Admin email
const getAdminEmail = () =>
  process.env.ADMIN_NOTIFICATION_EMAIL || 'admin@jerseystore.com';

// ============================================================
// Validation kuralları
// ============================================================

exports.newConversationValidation = [
  body('subject')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Konu en fazla 200 karakter olabilir')
    .customSanitizer(sanitize),
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Mesaj metni zorunludur')
    .isLength({ max: 2000 })
    .withMessage('Mesaj en fazla 2000 karakter olabilir')
    .customSanitizer(sanitize),
];

exports.replyValidation = [
  param('id').isMongoId().withMessage('Geçersiz konuşma ID formatı'),
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Mesaj metni zorunludur')
    .isLength({ max: 2000 })
    .withMessage('Mesaj en fazla 2000 karakter olabilir')
    .customSanitizer(sanitize),
];

exports.conversationIdValidation = [
  param('id').isMongoId().withMessage('Geçersiz konuşma ID formatı'),
];

// ============================================================
// Yardımcı: Pagination hesaplama
// ============================================================
const paginate = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// ============================================================
// KULLANICI İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Yeni konuşma başlat (ilk mesajı gönder)
// @route   POST /api/messages
// @access  Private
// ============================================================
exports.createConversation = asyncHandler(async (req, res) => {
  const { subject, text } = req.body;

  const conversation = await Conversation.create({
    user: req.user._id,
    subject: subject || 'Genel',
    messages: [
      {
        senderRole: 'customer',
        sender: req.user._id,
        text,
      },
    ],
    lastMessageAt: new Date(),
  });

  // Admin'e email simülasyonu
  try {
    await sendEmail(
      getAdminEmail(),
      `Yeni Mesaj: ${conversation.subject}`,
      [
        `Yeni bir müşteri mesajı alındı.`,
        ``,
        `Müşteri : ${req.user.name} (${req.user.email})`,
        `Konu    : ${conversation.subject}`,
        `Mesaj   : ${text}`,
        `Tarih   : ${new Date().toLocaleString('tr-TR')}`,
      ].join('\n')
    );
  } catch (error) {
    console.error('⚠️  Mesaj bildirim hatası:', error.message);
  }

  // DB bildirim (admin'lere)
  notificationService.onCustomerMessage(conversation, req.user);

  createAuditLog({
    req,
    actor: req.user,
    action: 'CONVERSATION_STARTED',
    entityType: 'Conversation',
    entityId: conversation._id,
    message: `Yeni sohbet başlatıldı: ${conversation.subject}`,
  });

  res.status(201).json({
    success: true,
    message: 'Mesajınız gönderildi. En kısa sürede size dönüş yapacağız.',
    data: conversation,
  });
});

// ============================================================
// @desc    Kullanıcının kendi konuşmalarını listele
// @route   GET /api/messages
// @access  Private
// ============================================================
exports.getMyConversations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  const filter = { user: req.user._id };

  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .select('subject lastMessageAt isClosed createdAt')
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit),
    Conversation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: conversations,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Kullanıcının kendi konuşma detayı
// @route   GET /api/messages/:id
// @access  Private
// ============================================================
exports.getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('messages.sender', 'name role');

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  // Kullanıcı sadece kendi konuşmasını görebilir
  if (conversation.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Bu konuşmayı görüntüleme yetkiniz yok');
  }

  res.json({
    success: true,
    data: conversation,
  });
});

// ============================================================
// @desc    Kullanıcı mevcut konuşmaya mesaj eklesin
// @route   POST /api/messages/:id/reply
// @access  Private
// ============================================================
exports.customerReply = asyncHandler(async (req, res) => {
  const { text } = req.body;

  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  if (conversation.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Bu konuşmaya mesaj gönderme yetkiniz yok');
  }

  if (conversation.isClosed) {
    throw new ApiError(400, 'Bu konuşma kapatılmış, yeni mesaj gönderilemez');
  }

  conversation.messages.push({
    senderRole: 'customer',
    sender: req.user._id,
    text,
  });
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // Admin'e bildirim
  try {
    await sendEmail(
      getAdminEmail(),
      `Yeni Cevap: ${conversation.subject}`,
      [
        `Müşteri mevcut konuşmaya cevap yazdı.`,
        ``,
        `Müşteri : ${req.user.name} (${req.user.email})`,
        `Konu    : ${conversation.subject}`,
        `Mesaj   : ${text}`,
      ].join('\n')
    );
  } catch (error) {
    console.error('⚠️  Mesaj bildirim hatası:', error.message);
  }

  // DB bildirim (admin'lere)
  notificationService.onCustomerMessage(conversation, req.user);

  createAuditLog({
    req,
    actor: req.user,
    action: 'MESSAGE_REPLIED',
    entityType: 'Conversation',
    entityId: conversation._id,
    message: 'Müşteri mevcut sohbete cevap yazdı',
  });

  res.json({
    success: true,
    message: 'Mesajınız gönderildi',
    data: conversation,
  });
});

// ============================================================
// ADMIN İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Tüm konuşmaları listele (admin)
// @route   GET /api/admin/messages
// @access  Admin
// ============================================================
exports.getAllConversations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  const filter = {};

  // isClosed filtresi: ?closed=true veya ?closed=false
  if (req.query.closed !== undefined) {
    filter.isClosed = req.query.closed === 'true';
  }

  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .populate('user', 'name email')
      .select('user subject lastMessageAt isClosed createdAt')
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit),
    Conversation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: conversations,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============================================================
// @desc    Konuşma detayı (admin — tüm alanlar)
// @route   GET /api/admin/messages/:id
// @access  Admin
// ============================================================
exports.getConversationAdmin = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('user', 'name email')
    .populate('messages.sender', 'name role');

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  res.json({
    success: true,
    data: conversation,
  });
});

// ============================================================
// @desc    Admin cevap yaz
// @route   POST /api/admin/messages/:id/reply
// @access  Admin
// ============================================================
exports.adminReply = asyncHandler(async (req, res) => {
  const { text } = req.body;

  const conversation = await Conversation.findById(req.params.id).populate(
    'user',
    'name email'
  );

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  conversation.messages.push({
    senderRole: 'admin',
    sender: req.user._id,
    text,
  });
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // Kullanıcıya email simülasyonu
  try {
    if (conversation.user && conversation.user.email) {
      await sendEmail(
        conversation.user.email,
        `Mesajınıza Yanıt: ${conversation.subject}`,
        [
          `Merhaba ${conversation.user.name},`,
          ``,
          `"${conversation.subject}" konulu mesajınıza yanıt verildi:`,
          ``,
          `${text}`,
          ``,
          `Yanıt vermek için hesabınıza giriş yapabilirsiniz.`,
        ].join('\n')
      );
    }
  } catch (error) {
    console.error('⚠️  Kullanıcı mesaj bildirim hatası:', error.message);
  }

  // DB bildirim (kullanıcıya)
  if (conversation.user && conversation.user._id) {
    notificationService.onAdminReply(conversation, conversation.user);
  }

  createAuditLog({
    req,
    actor: req.user,
    action: 'MESSAGE_REPLIED',
    entityType: 'Conversation',
    entityId: conversation._id,
    message: 'Admin tarafından sohbete cevap yazıldı',
  });

  res.json({
    success: true,
    message: 'Cevabınız gönderildi',
    data: conversation,
  });
});

// ============================================================
// @desc    Konuşmayı kapat (admin)
// @route   PUT /api/admin/messages/:id/close
// @access  Admin
// ============================================================
exports.closeConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  conversation.isClosed = true;
  await conversation.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'CONVERSATION_CLOSED',
    entityType: 'Conversation',
    entityId: conversation._id,
    message: 'Sohbet admin tarafından kapatıldı',
  });

  res.json({
    success: true,
    message: 'Konuşma kapatıldı',
    data: conversation,
  });
});

// ============================================================
// @desc    Konuşmayı kapat (customer — sadece kendi konuşması)
// @route   PUT /api/messages/:id/close
// @access  Private
// ============================================================
exports.customerCloseConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    throw new ApiError(404, 'Konuşma bulunamadı');
  }

  // Sadece kendi konuşmasını kapatabilir
  if (conversation.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Bu konuşmayı kapatma yetkiniz yok');
  }

  if (conversation.isClosed) {
    throw new ApiError(400, 'Bu konuşma zaten kapatılmış');
  }

  conversation.isClosed = true;
  await conversation.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'CONVERSATION_CLOSED',
    entityType: 'Conversation',
    entityId: conversation._id,
    message: 'Sohbet müşteri tarafından kapatıldı',
  });

  res.json({
    success: true,
    message: 'Konuşma kapatıldı',
    data: conversation,
  });
});

