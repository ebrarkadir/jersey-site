const mongoose = require('mongoose');

/**
 * Ürün inceleme/yorum modeli.
 *
 * - Her kullanıcı bir ürüne sadece 1 yorum bırakabilir (compound unique index)
 * - Silme yerine isActive false yapılır (admin soft delete)
 * - Yorum oluşturma/güncelleme/silme sonrası Product'taki
 *   averageRating ve reviewCount güncellenir
 */
const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Kullanıcı bilgisi zorunludur'],
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Ürün bilgisi zorunludur'],
    },
    rating: {
      type: Number,
      required: [true, 'Puan zorunludur'],
      min: [1, 'Puan en az 1 olmalıdır'],
      max: [5, 'Puan en fazla 5 olmalıdır'],
    },
    comment: {
      type: String,
      required: [true, 'Yorum metni zorunludur'],
      trim: true,
      maxlength: [1000, 'Yorum en fazla 1000 karakter olabilir'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Bir kullanıcı aynı ürüne sadece 1 yorum bırakabilir
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

/**
 * Statik method: Bir ürünün ortalama puanını ve yorum sayısını hesaplar
 * ve Product dokümanını günceller.
 */
reviewSchema.statics.calculateAverageRating = async function (productId) {
  const result = await this.aggregate([
    {
      $match: {
        product: productId,
        isActive: true,
      },
    },
    {
      $group: {
        _id: '$product',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const Product = mongoose.model('Product');

  if (result.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(result[0].averageRating * 10) / 10,
      reviewCount: result[0].reviewCount,
    });
  } else {
    // Aktif yorum kalmadıysa sıfırla
    await Product.findByIdAndUpdate(productId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }
};

reviewSchema.post('save', function () {
  this.constructor.calculateAverageRating(this.product);
});

reviewSchema.post('remove', function () {
  this.constructor.calculateAverageRating(this.product);
});

module.exports = mongoose.model('Review', reviewSchema);
