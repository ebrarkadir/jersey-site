const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sanitize } = require('../utils/sanitize');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// Yardımcı: JWT token oluştur
// ============================================================
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// ============================================================
// Validation kuralları
// ============================================================
exports.registerValidation = [
  body('name').trim().notEmpty().withMessage('İsim zorunludur').customSanitizer(sanitize),
  body('email').isEmail().withMessage('Geçerli bir email adresi girin').normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Şifre en az 6 karakter olmalıdır'),
];

exports.loginValidation = [
  body('email').isEmail().withMessage('Geçerli bir email adresi girin'),
  body('password').notEmpty().withMessage('Şifre zorunludur'),
];

exports.updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('İsim boş olamaz')
    .customSanitizer(sanitize),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Geçerli bir email adresi girin')
    .normalizeEmail(),
];

exports.changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Mevcut şifre zorunludur'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Yeni şifre en az 6 karakter olmalıdır'),
];

// ============================================================
// @desc    Yeni kullanıcı kaydı
// @route   POST /api/auth/register
// @access  Public
// ============================================================
exports.register = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const email = req.body.email?.toLowerCase().trim();

  // Email daha önce kullanılmış mı kontrol et
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'Bu email adresi zaten kayıtlı');
  }

  // İlk kullanıcı admin olacak, sonrakiler customer
  //
  // ⚠️  PRODUCTION UYARISI: Bu yaklaşım race condition riski taşır.
  // Eşzamanlı iki register isteği gelirse ikisi de admin olabilir.
  // Production'da admin hesabını seed script ile oluşturun
  // veya bu mantığı kaldırıp admin'i manuel atayın.
  const userCount = await User.countDocuments();
  const role = userCount === 0 ? 'admin' : 'customer';

  // Kullanıcıyı oluştur
  const user = await User.create({ name, email, password, role });

  // JWT token oluştur
  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  });

  createAuditLog({
    req,
    actor: user,
    action: 'REGISTER',
    entityType: 'User',
    entityId: user._id,
    message: `Yeni kullanıcı kaydı: ${user.name} (${user.email})`,
  });
});

// ============================================================
// @desc    Kullanıcı girişi
// @route   POST /api/auth/login
// @access  Public
// ============================================================
exports.login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const email = req.body.email?.toLowerCase().trim();

  // Kullanıcıyı bul (şifreyi de getir çünkü select: false)
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    createAuditLog({
      req,
      action: 'LOGIN_FAILED',
      message: `Başarısız giriş denemesi (Kullanıcı bulunamadı): ${email}`,
    });
    throw new ApiError(401, 'Email veya şifre hatalı');
  }

  // Şifre doğrulaması
  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    createAuditLog({
      req,
      action: 'LOGIN_FAILED',
      message: `Başarısız giriş denemesi (Hatalı şifre): ${email}`,
    });
    throw new ApiError(401, 'Email veya şifre hatalı');
  }

  // JWT token oluştur
  const token = generateToken(user._id);

  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  });

  createAuditLog({
    req,
    actor: user,
    action: 'LOGIN_SUCCESS',
    entityType: 'User',
    entityId: user._id,
    message: `Kullanıcı girişi başarılı: ${user.email}`,
  });
});

// ============================================================
// @desc    Giriş yapmış kullanıcının profilini getir
// @route   GET /api/auth/me
// @access  Private
// ============================================================
exports.getMe = asyncHandler(async (req, res) => {
  // req.user protect middleware'inden geliyor
  res.json({
    success: true,
    data: req.user,
  });
});

// ============================================================
// @desc    Profil bilgilerini güncelle
// @route   PUT /api/auth/me
// @access  Private
// ============================================================
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  const user = await User.findById(req.user._id);

  // Email değişiyorsa başka kullanıcıda var mı kontrol et
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ApiError(400, 'Bu email adresi zaten başka bir hesaba ait');
    }
  }

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;

  await user.save();

  createAuditLog({
    req,
    action: 'PROFILE_UPDATED',
    entityType: 'User',
    entityId: user._id,
    message: 'Kullanıcı profilini güncelledi',
  });

  res.json({
    success: true,
    message: 'Profil güncellendi',
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// ============================================================
// @desc    Şifre değiştir
// @route   PUT /api/auth/change-password
// @access  Private
// ============================================================
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Kullanıcıyı şifresiyle birlikte getir
  const user = await User.findById(req.user._id).select('+password');

  // Mevcut şifreyi doğrula
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Mevcut şifre hatalı');
  }

  // Yeni şifreyi set et (pre-save hook hashler)
  user.password = newPassword;
  await user.save();

  createAuditLog({
    req,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id,
    message: 'Kullanıcı şifresini değiştirdi',
  });

  res.json({
    success: true,
    message: 'Şifreniz başarıyla değiştirildi',
  });
});

