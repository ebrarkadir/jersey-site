/**
 * Notification Service.
 *
 * Tüm bildirim oluşturma işlemleri bu servisten geçer.
 * Controller'larda bildirim mantığı dağılmasın diye merkezi bir yer sağlar.
 *
 * Her fonksiyon try-catch içinde çalışır:
 * bildirim hatası ana akışı (sipariş, mesaj vs.) ASLA bozmaz.
 */

const Notification = require('../models/Notification');
const User = require('../models/User');
const { formatPriceUSD } = require('../utils/formatPriceUSD');

// ============================================================
// Yardımcı: Admin kullanıcıları bul
// ============================================================
const getAdminUsers = async () => {
  return await User.find({ role: 'admin' }).select('_id').lean();
};

// ============================================================
// SİPARİŞ BİLDİRİMLERİ
// ============================================================

/**
 * Yeni sipariş oluşturulduğunda:
 * - Sipariş sahibine "siparişin oluşturuldu" bildirimi
 * - Tüm admin'lere "yeni sipariş geldi" bildirimi
 */
exports.onOrderCreated = async (order, user) => {
  try {
    // Kullanıcıya bildirim
    await Notification.create({
      user: user._id,
      type: 'order_created',
      title: 'Siparişiniz Oluşturuldu',
      message: `${order.orderNumber} numaralı siparişiniz başarıyla oluşturuldu.`,
      meta: { orderId: order._id, orderNumber: order.orderNumber },
    });

    // Admin'lere bildirim
    const admins = await getAdminUsers();
    const adminNotifications = admins.map((admin) => ({
      user: admin._id,
      type: 'admin_new_order',
      title: 'Yeni Sipariş',
      message: `${user.name} tarafından ${order.orderNumber} numaralı yeni sipariş oluşturuldu. Tutar: ${formatPriceUSD(order.totalAmount)}`,
      meta: { orderId: order._id, orderNumber: order.orderNumber, customerName: user.name },
    }));

    if (adminNotifications.length > 0) {
      await Notification.insertMany(adminNotifications);
    }
  } catch (error) {
    console.error('⚠️  Sipariş bildirim hatası:', error.message);
  }
};

/**
 * Sipariş kargolandığında kullanıcıya bildirim.
 */
exports.onOrderShipped = async (order, user) => {
  try {
    await Notification.create({
      user: user._id,
      type: 'order_shipped',
      title: 'Siparişiniz Kargoya Verildi',
      message: `${order.orderNumber} numaralı siparişiniz ${order.shippingCompany || ''} kargoya verildi. Takip No: ${order.trackingNumber || '-'}`,
      meta: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        trackingNumber: order.trackingNumber,
        shippingCompany: order.shippingCompany,
      },
    });
  } catch (error) {
    console.error('⚠️  Kargo bildirim hatası:', error.message);
  }
};

/**
 * Sipariş teslim edildiğinde kullanıcıya bildirim.
 */
exports.onOrderDelivered = async (order, user) => {
  try {
    await Notification.create({
      user: user._id,
      type: 'order_delivered',
      title: 'Siparişiniz Teslim Edildi',
      message: `${order.orderNumber} numaralı siparişiniz teslim edildi. İyi günlerde kullanın!`,
      meta: { orderId: order._id, orderNumber: order.orderNumber },
    });
  } catch (error) {
    console.error('⚠️  Teslim bildirim hatası:', error.message);
  }
};

// ============================================================
// MESAJ BİLDİRİMLERİ
// ============================================================

/**
 * Kullanıcı mesaj gönderdiğinde admin'lere bildirim.
 */
exports.onCustomerMessage = async (conversation, user) => {
  try {
    const admins = await getAdminUsers();
    const adminNotifications = admins.map((admin) => ({
      user: admin._id,
      type: 'message_received',
      title: 'Yeni Müşteri Mesajı',
      message: `${user.name} "${conversation.subject}" konulu yeni bir mesaj gönderdi.`,
      meta: { conversationId: conversation._id, customerName: user.name },
    }));

    if (adminNotifications.length > 0) {
      await Notification.insertMany(adminNotifications);
    }
  } catch (error) {
    console.error('⚠️  Mesaj bildirim hatası:', error.message);
  }
};

/**
 * Admin cevap yazdığında kullanıcıya bildirim.
 */
exports.onAdminReply = async (conversation, customerUser) => {
  try {
    await Notification.create({
      user: customerUser._id,
      type: 'message_received',
      title: 'Mesajınıza Yanıt Verildi',
      message: `"${conversation.subject}" konulu mesajınıza yanıt verildi.`,
      meta: { conversationId: conversation._id },
    });
  } catch (error) {
    console.error('⚠️  Mesaj yanıt bildirim hatası:', error.message);
  }
};
