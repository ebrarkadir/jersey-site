const { validationResult } = require('express-validator');

/**
 * express-validator sonuçlarını kontrol eden middleware.
 * Route tanımlarında validation chain'den sonra eklenir.
 *
 * Kullanım:
 *   router.post('/register', [
 *     body('email').isEmail(),
 *     body('password').isLength({ min: 6 }),
 *   ], validate, authController.register);
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Hataları okunabilir formatta dön
    const messages = errors.array().map((err) => err.msg);
    return res.status(400).json({
      success: false,
      errors: messages,
    });
  }

  next();
};

module.exports = validate;
