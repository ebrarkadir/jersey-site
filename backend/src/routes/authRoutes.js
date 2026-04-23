const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');

// POST /api/auth/register - Yeni kullanıcı kaydı
router.post(
  '/register',
  authController.registerValidation,
  validate,
  authController.register
);

// POST /api/auth/login - Kullanıcı girişi
router.post(
  '/login',
  authController.loginValidation,
  validate,
  authController.login
);

// GET /api/auth/me - Profil bilgisi (giriş yapmış kullanıcı)
router.get('/me', protect, authController.getMe);

// PUT /api/auth/me - Profil güncelle
router.put(
  '/me',
  protect,
  authController.updateProfileValidation,
  validate,
  authController.updateProfile
);

// PUT /api/auth/change-password - Şifre değiştir
router.put(
  '/change-password',
  protect,
  authController.changePasswordValidation,
  validate,
  authController.changePassword
);

module.exports = router;
