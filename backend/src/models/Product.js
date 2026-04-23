const mongoose = require('mongoose');

/**
 * Ürün modeli.
 * Her ürün bir kategoriye bağlıdır (ref: Category).
 * Silme yerine isActive false yapılarak pasife alınır.
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ürün adı zorunludur'],
      trim: true,
      maxlength: [200, 'Ürün adı en fazla 200 karakter olabilir'],
    },
    // Ana kategori (Geri dönük uyumluluk için tutulur)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Kategori seçimi zorunludur'],
    },
    // Çoklu kategori desteği
    categories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }],
    // Sayısal değer USD cinsindendir. Eski veritabanı kayıtları TL ile girildiyse
    // tutarları manuel veya migration ile güncelleyin; otomatik kur dönüşümü yoktur.
    price: {
      type: Number,
      required: [true, 'Fiyat alanı zorunludur (USD)'],
      min: [0, 'Fiyat negatif olamaz'],
    },
    image: {
      type: String,
      trim: true,
    },
    images: {
      type: [String],
      default: []
    },
    description: {
      type: String,
      required: [true, 'Ürün açıklaması zorunludur'],
      trim: true,
      maxlength: [2000, 'Açıklama en fazla 2000 karakter olabilir'],
    },
    sizeStocks: {
      S: { type: Number, default: 0, min: [0, 'S beden stoku negatif olamaz'] },
      M: { type: Number, default: 0, min: [0, 'M beden stoku negatif olamaz'] },
      L: { type: Number, default: 0, min: [0, 'L beden stoku negatif olamaz'] },
      XL: { type: Number, default: 0, min: [0, 'XL beden stoku negatif olamaz'] },
    },
    stock: {
      type: Number,
      min: [0, 'Stok negatif olamaz'],
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Yorum istatistikleri (Review modeli tarafından otomatik güncellenir)
    averageRating: {
      type: Number,
      default: 0,
      min: [0, 'Ortalama puan negatif olamaz'],
      max: [5, 'Ortalama puan 5\'ten büyük olamaz'],
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: [0, 'Yorum sayısı negatif olamaz'],
    },
  },
  {
    timestamps: true,
  }
);

// Toplam stoğu otomatik hesapla
productSchema.pre('save', async function () {
  if (this.sizeStocks) {
    this.stock = 
      (this.sizeStocks.S || 0) + 
      (this.sizeStocks.M || 0) + 
      (this.sizeStocks.L || 0) + 
      (this.sizeStocks.XL || 0);
  }
});

module.exports = mongoose.model('Product', productSchema);
