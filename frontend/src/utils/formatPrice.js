/**
 * Tüm müşteri arayüzü fiyatları USD olarak gösterilir.
 * `price` değerleri API'den sayı (USD) olarak gelir.
 */
export function formatPriceUSD(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/** Birim fiyat × adet (USD). */
export function formatLineTotalUSD(unitPrice, quantity) {
  return formatPriceUSD(Number(unitPrice || 0) * Number(quantity || 0));
}
