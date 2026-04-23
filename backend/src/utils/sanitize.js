/**
 * Input sanitization yardımcıları.
 *
 * XSS / HTML injection risklerini azaltmak için kullanılır.
 * Global middleware yerine field-level kontrol sağlar —
 * hangi alanların sanitize edileceğini controller seçer.
 *
 * NoSQL injection koruması express-mongo-sanitize middleware'i ile
 * global olarak sağlanır (app.js'de).
 */

/**
 * Tehlikeli HTML etiketlerini ve script içeriklerini temizler.
 * Düz metni korur, sadece zararlı markup'ı kaldırır.
 *
 * @param {string} str
 * @returns {string}
 */
const stripHtml = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
};

/**
 * Genel metin sanitizasyonu.
 * trim + HTML strip + fazla boşluk temizleme.
 *
 * @param {string} str
 * @returns {string}
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return stripHtml(str)
    .trim()
    .replace(/\s{2,}/g, ' ');
};

/**
 * Email normalizasyonu.
 * trim + lowercase.
 *
 * @param {string} email
 * @returns {string}
 */
const normalizeEmail = (email) => {
  if (typeof email !== 'string') return email;
  return email.trim().toLowerCase();
};

/**
 * express-validator customSanitizer olarak kullanılabilecek wrapper.
 * Validation chain'e eklenebilir: body('name').customSanitizer(sanitize)
 */
const sanitize = (value) => sanitizeString(value);

module.exports = {
  stripHtml,
  sanitizeString,
  normalizeEmail,
  sanitize,
};
