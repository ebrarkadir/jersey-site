const mongoose = require('mongoose');

/**
 * Bildirim modeli.
 *
 * Hem kullanıcı hem admin için bildirim kaydı tutar.
 * Okunmamış bildirim sayısı (badge) bu model üzerinden hesaplanır.
 *
 * type değerleri:
 * - order_created     (kullanıcıya: siparişin oluşturuldu)
 * - order_shipped     (kullanıcıya: siparişin kargoya verildi)
 * - order_delivered   (kullanıcıya: siparişin teslim edildi)
 * - message_received  (kullanıcıya veya admin'e: yeni mesaj var)
 * - admin_new_order   (admin'e: yeni sipariş geldi)
 *
 * meta alanı ek bağlam bilgileri tutar (orderId, conversationId, vs.)
 */
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Bildirim sahibi zorunludur'],
    },
    type: {
      type: String,
      required: [true, 'Bildirim tipi zorunludur'],
      enum: [
        'order_created',
        'order_shipped',
        'order_delivered',
        'message_received',
        'admin_new_order',
      ],
    },
    title: {
      type: String,
      required: [true, 'Bildirim başlığı zorunludur'],
      trim: true,
      maxlength: [200, 'Başlık en fazla 200 karakter olabilir'],
    },
    message: {
      type: String,
      required: [true, 'Bildirim mesajı zorunludur'],
      trim: true,
      maxlength: [500, 'Mesaj en fazla 500 karakter olabilir'],
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Kullanıcıya göre hızlı sorgulama ve okunmamış sayısı için index
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
