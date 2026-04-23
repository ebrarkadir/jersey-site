const ApiError = require('../utils/ApiError');

/**
 * Admin yetki kontrolü middleware'i.
 * Bu middleware'i kullanmadan önce protect middleware'i çalışmış olmalı
 * (req.user mevcut olmalı).
 *
 * Kullanım:
 *   router.post('/', protect, admin, controller.create);
 */
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    throw new ApiError(403, 'Bu işlem için admin yetkisi gerekiyor');
  }
};

module.exports = admin;
