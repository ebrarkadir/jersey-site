/**
 * Merkezi hata yakalama middleware'i.
 * Tüm controller'lardan fırlatılan veya next(err) ile iletilen hatalar
 * buraya düşer ve istemciye tutarlı formatta döner.
 *
 * Production'da stack trace bilgisi ASLA istemciye sızmaz.
 */
const errorHandler = (err, req, res, next) => {
  // Varsayılan değerler
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Sunucu hatası';

  // ============================================================
  // Mongoose Validation hatası (gerekli alan eksik, vs.)
  // ============================================================
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((val) => val.message);
    message = messages.join(', ');
  }

  // ============================================================
  // Mongoose CastError (geçersiz ObjectId)
  // ============================================================
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Geçersiz ${err.path || 'ID'} formatı`;
  }

  // ============================================================
  // Mongoose duplicate key hatası (örn. aynı email ile kayıt)
  // ============================================================
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {}).join(', ');
    message = `Bu ${field || 'değer'} zaten kullanılıyor`;
  }

  // ============================================================
  // JWT hataları
  // ============================================================
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Geçersiz token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token süresi dolmuş, lütfen tekrar giriş yapın';
  }

  // ============================================================
  // Payload too large
  // ============================================================
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'İstek boyutu çok büyük';
  }

  // ============================================================
  // Geliştirme ortamında hatanın detayını logla
  // Production'da sadece mesajı logla (stack bilgisi console'a bile sınırlı)
  // ============================================================
  if (process.env.NODE_ENV === 'development') {
    console.error('HATA:', err);
  } else if (statusCode === 500) {
    // Production'da sadece 500 hatalarını logla (öngörülemeyen hatalar)
    console.error(`[${new Date().toISOString()}] SERVER ERROR:`, err.message);
  }

  // Response — production'da stack ASLA dönmez
  const response = {
    success: false,
    message,
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
