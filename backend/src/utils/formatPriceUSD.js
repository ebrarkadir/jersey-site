/**
 * Sunucu tarafında bildirim / log metinleri için USD formatı.
 * Ürün ve sipariş `price` / `totalAmount` alanları sayısal USD olarak tutulur.
 */
function formatPriceUSD(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

module.exports = { formatPriceUSD };
