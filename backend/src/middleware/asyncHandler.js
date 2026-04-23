/**
 * Async controller fonksiyonlarını try-catch ile sarar.
 * Her controller'da tekrar tekrar try-catch yazmamak için kullanılır.
 *
 * Kullanım:
 *   const asyncHandler = require('../middleware/asyncHandler');
 *   exports.getProducts = asyncHandler(async (req, res) => { ... });
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
