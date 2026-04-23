const AuditLog = require('../models/AuditLog');

/**
 * Audit log oluştur (fire-and-forget).
 *
 * Ana akışı ASLA engellememeli — hata olursa sadece console'a yazar.
 * Promise döner ama await ETMEMEK önerilir (catch ile güvenli hale getirildi).
 *
 * @param {Object} options
 * @param {Object}  [options.req]        - Express request (ip + user-agent için)
 * @param {Object}  [options.actor]      - Kullanıcı objesi veya ID
 * @param {String}  [options.actorRole]  - 'admin' | 'customer' | 'system' | 'anonymous'
 * @param {String}   options.action      - Aksiyon kodu (örn: 'LOGIN_SUCCESS')
 * @param {String}  [options.entityType] - Entity tipi (örn: 'User')
 * @param {*}       [options.entityId]   - Entity ID
 * @param {String}   options.message     - Okunabilir açıklama
 * @param {Object}  [options.meta]       - Ek bilgi
 */
const createAuditLog = ({ req, actor, actorRole, action, entityType, entityId, message, meta }) => {
  // IP ve User-Agent
  let ipAddress;
  let userAgent;

  if (req) {
    ipAddress = req.ip || req.headers?.['x-forwarded-for'] || req.connection?.remoteAddress;
    // req.get is standard for express, but let's be safe
    userAgent = typeof req.get === 'function' ? req.get('User-Agent') : req.headers?.['user-agent'];
  }

  // Actor bilgisi
  let actorId;
  let role = actorRole || 'anonymous';

  if (actor) {
    actorId = actor._id || actor;
    if (!actorRole && actor.role) {
      role = actor.role;
    }
  } else if (req?.user) {
    actorId = req.user._id;
    role = actorRole || req.user.role || 'customer';
  }

  // Fire-and-forget: await etme, hata olursa logla ama ana akışı bozma
  AuditLog.create({
    actor: actorId,
    actorRole: role,
    action,
    entityType,
    entityId,
    message,
    ipAddress,
    userAgent,
    meta,
  }).catch((err) => {
    // Audit log hatası kritik değildir ama takip edilmelidir
    console.error(`[Audit Error] [${action}]:`, err.message);
  });
};

module.exports = { createAuditLog };
