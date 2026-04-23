const mongoose = require('mongoose');

/**
 * Sepet öğesi alt şeması.
 * Her satır bir ürünü ve adedini temsil eder.
 */
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    size: {
      type: String,
      required: [true, 'Beden (size) seçimi zorunludur'],
      enum: {
        values: ['S', 'M', 'L', 'XL'],
        message: '{VALUE} desteklenen bir beden değildir (S, M, L, XL)'
      }
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Adet en az 1 olmalıdır'],
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/**
 * Sepet modeli.
 * Her kullanıcının tek bir sepeti olur (user alanı unique).
 * Aynı ürün tekrar eklendiğinde quantity artırılır, yeni item oluşturulmaz.
 * Ürün fiyatı sepette saklanmaz — her sorguda ürünün USD fiyatından hesaplanır.
 */
const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // Her kullanıcı için tek sepet
    },
    items: [cartItemSchema],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Cart', cartSchema);
