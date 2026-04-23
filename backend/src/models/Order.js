const mongoose = require('mongoose');

// ============================================================
// OrderItem alt şeması — her sipariş kalemini temsil eder
// ============================================================
const orderItemSchema = new mongoose.Schema(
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
    // Sipariş anındaki birim fiyat (USD), ürün fiyatının kopyası
    price: {
      type: Number,
      required: true,
      min: [0, 'Fiyat negatif olamaz'],
    },
  },
  { _id: false }
);

// ============================================================
// StatusHistory alt şeması — her durum değişikliği kaydedilir
// ============================================================
const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
    },
    note: {
      type: String,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// ============================================================
// Sipariş modeli
//
// Durum akışı (state machine):
//   pending → processing → ordered → shipped → delivered
//                                                  ↑ iptal edilemez
//   pending/processing/ordered/shipped → cancelled (delivered hariç)
//
// paymentStatus: unpaid → paid → refunded
// ============================================================
const orderSchema = new mongoose.Schema(
  {
    // Benzersiz, okunabilir sipariş numarası (ör: ORD-1711653189000-A3F2)
    orderNumber: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: 'Siparişte en az bir ürün olmalıdır',
      },
    },
    // Sipariş toplamı (USD)
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Toplam tutar negatif olamaz'],
    },

    // Sipariş durumu
    status: {
      type: String,
      enum: ['pending', 'processing', 'ordered', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },

    // Ödeme durumu (ileride ödeme entegrasyonu eklenince kullanılacak)
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'unpaid',
    },

    // Kargo bilgileri
    trackingNumber: {
      type: String,
      trim: true,
      default: '',
    },
    shippingCompany: {
      type: String,
      trim: true,
      default: '',
    },

    // Admin notu
    adminNote: {
      type: String,
      trim: true,
      default: '',
    },

    // Teslimat adresi
    shippingAddress: {
      address: { type: String, required: [true, 'Adres zorunludur'] },
      city: { type: String, required: [true, 'Şehir zorunludur'] },
      postalCode: { type: String, required: [true, 'Posta kodu zorunludur'] },
    },

    // Önemli tarihler
    orderedAt: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },

    // Durum değişiklik geçmişi
    statusHistory: [statusHistorySchema],
  },
  {
    timestamps: true, // createdAt + updatedAt
  }
);

// ============================================================
// Pre-save hook: İlk kayıt sırasında orderNumber oluştur
// Format: ORD-<timestamp>-<rastgele 4 hex>
// ============================================================
orderSchema.pre('save', function () {
  if (this.isNew && !this.orderNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(16).substring(2, 6).toUpperCase();
    this.orderNumber = `ORD-${timestamp}-${random}`;
  }
});

module.exports = mongoose.model('Order', orderSchema);
