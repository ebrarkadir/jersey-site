const mongoose = require('mongoose');

/**
 * Mesaj alt şeması.
 * Her mesaj bir gönderen rolü (customer/admin), gönderen kullanıcı ve metin içerir.
 */
const messageSchema = new mongoose.Schema(
  {
    senderRole: {
      type: String,
      enum: ['customer', 'admin'],
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    text: {
      type: String,
      required: [true, 'Mesaj metni zorunludur'],
      trim: true,
      maxlength: [2000, 'Mesaj en fazla 2000 karakter olabilir'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Konuşma modeli.
 *
 * Her konuşma bir müşteri tarafından başlatılır.
 * Admin tüm konuşmaları görebilir ve cevap yazabilir.
 * Kullanıcı sadece kendi konuşmalarını görebilir.
 *
 * lastMessageAt: son mesajın tarihi (listelerde sıralama için)
 * isClosed: konuşma kapatıldıysa true (opsiyonel, ileride kullanılabilir)
 */
const conversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subject: {
      type: String,
      trim: true,
      maxlength: [200, 'Konu en fazla 200 karakter olabilir'],
      default: 'Genel',
    },
    messages: [messageSchema],
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    isClosed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Conversation', conversationSchema);
