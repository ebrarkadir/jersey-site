const mongoose = require('mongoose');

/**
 * Audit Log modeli.
 * Kritik işlemleri kayıt altına alır — kim, ne yaptı, ne zaman.
 *
 * Ana akışı ASLA engellememeli: audit log yazımı başarısız olsa bile
 * controller işlemi devam etmelidir (fire-and-forget).
 */
const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    actorRole: {
      type: String,
      enum: ['admin', 'customer', 'system', 'anonymous'],
      default: 'anonymous',
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ['User', 'Category', 'Product', 'Order', 'Cart', 'Conversation', 'Review', 'Notification'],
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.Mixed,
    },
    message: {
      type: String,
      required: true,
    },
    ipAddress: String,
    userAgent: String,
    meta: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index — admin listeleme ve filtreleme performansı
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
