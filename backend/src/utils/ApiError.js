/**
 * Özel API hata sınıfı.
 * Controller'larda hata fırlatmak için kullanılır.
 * errorHandler middleware'i bu hatayı yakalayıp istemciye uygun formatta döner.
 */
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = ApiError;
