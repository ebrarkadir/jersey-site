/**
 * Bildirim yardımcı modülü.
 *
 * Sipariş yaşam döngüsündeki bildirimleri tek noktadan yönetir.
 * emailService üzerinden email simülasyonu gönderir.
 * Controller'larda mail metinlerinin dağılmasını önler.
 *
 * İleride eklenebilecek kanallar:
 * - Gerçek email (nodemailer, sendgrid, vs.)
 * - Push notification (Firebase, OneSignal)
 * - WebSocket ile anlık bildirim
 * - SMS bildirimi
 */

const { sendEmail } = require('../services/emailService');
const { formatPriceUSD } = require('./formatPriceUSD');

// Admin email adresi .env'den alınır
const getAdminEmail = () =>
  process.env.ADMIN_NOTIFICATION_EMAIL || 'admin@jerseystore.com';

// ============================================================
// Yeni sipariş oluştuğunda admin'e bildirim
// ============================================================
exports.notifyAdminNewOrder = async (order, user) => {
  try {
    const adminEmail = getAdminEmail();
    const subject = `Yeni Sipariş: ${order.orderNumber}`;
    const text = [
      `Yeni bir sipariş oluşturuldu.`,
      ``,
      `Sipariş No  : ${order.orderNumber}`,
      `Müşteri     : ${user ? user.name : 'Bilinmiyor'} (${user ? user.email : '-'})`,
      `Tutar       : ${formatPriceUSD(order.totalAmount)}`,
      `Kalem Sayısı: ${order.items.length}`,
      `Tarih       : ${new Date().toLocaleString('tr-TR')}`,
    ].join('\n');

    await sendEmail(adminEmail, subject, text);
  } catch (error) {
    console.error('⚠️  Admin bildirim hatası:', error.message);
  }
};

// ============================================================
// Sipariş kargolandığında kullanıcıya bildirim
// ============================================================
exports.notifyUserOrderShipped = async (order, user) => {
  try {
    if (!user || !user.email) return;

    const subject = `Siparişiniz Kargoya Verildi: ${order.orderNumber}`;
    const text = [
      `Merhaba ${user.name},`,
      ``,
      `${order.orderNumber} numaralı siparişiniz kargoya verildi!`,
      ``,
      `Kargo Firması    : ${order.shippingCompany || '-'}`,
      `Takip Numarası   : ${order.trackingNumber || '-'}`,
      `Kargo Tarihi     : ${order.shippedAt ? new Date(order.shippedAt).toLocaleString('tr-TR') : '-'}`,
      ``,
      `Kargo takip numaranız ile gönderinizi takip edebilirsiniz.`,
      `İyi alışverişler!`,
    ].join('\n');

    await sendEmail(user.email, subject, text);
  } catch (error) {
    console.error('⚠️  Kullanıcı shipped bildirim hatası:', error.message);
  }
};

// ============================================================
// Sipariş teslim edildiğinde kullanıcıya bildirim
// ============================================================
exports.notifyUserOrderDelivered = async (order, user) => {
  try {
    if (!user || !user.email) return;

    const subject = `Siparişiniz Teslim Edildi: ${order.orderNumber}`;
    const text = [
      `Merhaba ${user.name},`,
      ``,
      `${order.orderNumber} numaralı siparişiniz teslim edildi.`,
      `Teslim Tarihi: ${order.deliveredAt ? new Date(order.deliveredAt).toLocaleString('tr-TR') : '-'}`,
      ``,
      `İyi günlerde kullanın!`,
      `Bizi tercih ettiğiniz için teşekkür ederiz.`,
    ].join('\n');

    await sendEmail(user.email, subject, text);
  } catch (error) {
    console.error('⚠️  Kullanıcı delivered bildirim hatası:', error.message);
  }
};

// ============================================================
// Durum değişikliği mesajı (response'a eklenir)
// ============================================================
exports.getStatusChangeMessage = (orderNumber, oldStatus, newStatus) => {
  const messages = {
    processing: `Siparişiniz (${orderNumber}) işleme alındı.`,
    ordered: `Siparişiniz (${orderNumber}) sipariş verildi, hazırlanıyor.`,
    shipped: `Siparişiniz (${orderNumber}) kargoya verildi! Kargo takip bilgilerinize sipariş detayından ulaşabilirsiniz.`,
    delivered: `Siparişiniz (${orderNumber}) teslim edildi. İyi günlerde kullanın!`,
    cancelled: `Siparişiniz (${orderNumber}) iptal edildi.`,
  };

  return messages[newStatus] || `Sipariş durumu güncellendi: ${newStatus}`;
};
