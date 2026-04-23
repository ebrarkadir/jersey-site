const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('./asyncHandler');

/**
 * JWT doğrulama middleware'i (protect).
 * Authorization header'ından "Bearer <token>" formatında token alır,
 * doğrular ve req.user'a kullanıcı bilgilerini ekler.
 *
 * Kontroller:
 * 1. Token var mı
 * 2. Token geçerli mi (jwt.verify)
 * 3. Kullanıcı hâlâ var mı
 * 4. Kullanıcı aktif mi (isActive)
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Token'ı header'dan al
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Bu işlem için giriş yapmanız gerekiyor');
  }

  // Token'ı doğrula
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // Kullanıcıyı bul (şifre hariç)
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    throw new ApiError(401, 'Bu token ile ilişkili kullanıcı bulunamadı');
  }

  // Kullanıcı pasif mi kontrol et
  if (!user.isActive) {
    throw new ApiError(403, 'Hesabınız devre dışı bırakılmış. Destek ile iletişime geçin.');
  }

  // Kullanıcıyı request nesnesine ekle
  req.user = user;
  next();
});

module.exports = protect;
