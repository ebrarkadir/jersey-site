const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BASE_URL = API_URL.replace('/api', '');

/**
 * Ürün görseli URL'ini çözer.
 * Eğer URL zaten http ile başlıyorsa olduğu gibi döner.
 * Değilse backend base URL'ini başına ekler.
 * @param {string} path - Görsel yolu
 * @returns {string} - Tam görsel URL'i
 */
export const getImageUrl = (path) => {
  if (!path) return '/logo.png';
  if (path.startsWith('http')) return path;
  
  // path / ile başlıyorsa çift / olmaması için kontrol et
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
};
