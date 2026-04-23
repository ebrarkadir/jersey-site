const mongoose = require('mongoose');

/**
 * Hero slider — çok dilli içerik (Tr / En).
 * Eski kayıtlar için title, description, buttonText alanları isteğe bağlı tutulur.
 */
const sliderSchema = new mongoose.Schema(
  {
    titleTr: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Türkçe başlık en fazla 300 karakter olabilir'],
    },
    titleEn: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'English title en fazla 300 karakter olabilir'],
    },
    subtitleTr: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Türkçe açıklama en fazla 2000 karakter olabilir'],
    },
    subtitleEn: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'English description en fazla 2000 karakter olabilir'],
    },
    buttonTextTr: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Buton metni en fazla 120 karakter olabilir'],
    },
    buttonTextEn: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Button text en fazla 120 karakter olabilir'],
    },
    buttonLink: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2048, 'Buton linki çok uzun'],
    },
    image: {
      type: String,
      required: [true, 'Görsel yolu zorunludur'],
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
      min: [0, 'Sıra negatif olamaz'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    title: { type: String, trim: true },
    description: { type: String, trim: true, default: '' },
    buttonText: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
  }
);

sliderSchema.index({ isActive: 1, order: 1 });

module.exports = mongoose.model('Slider', sliderSchema);
