const mongoose = require('mongoose');

/**
 * Kategori modeli.
 * Ürünler bir kategoriye bağlıdır.
 * Silme yerine isActive false yapılarak pasife alınır (soft delete).
 */
const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Kategori adı zorunludur'],
      unique: true,
      trim: true,
      maxlength: [100, 'Kategori adı en fazla 100 karakter olabilir'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Açıklama en fazla 500 karakter olabilir'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    image: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Category', categorySchema);
