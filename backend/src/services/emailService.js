/**
 * Email Servisi (simülasyon).
 *
 * Şu anda gerçek email göndermez, sadece console.log ile simülasyon yapar.
 * İleride gerçek bir sağlayıcıya geçmek için bu dosyadaki sendEmail
 * fonksiyonunun içini değiştirmek yeterlidir.
 *
 * Geçiş örnekleri:
 * - nodemailer (SMTP)
 * - @sendgrid/mail
 * - resend
 * - brevo (eski Sendinblue)
 *
 * Tüm proje bu tek fonksiyonu kullandığı için geçiş tek noktadan yapılır.
 */

/**
 * Email gönderir (şimdilik simülasyon).
 *
 * @param {string} to      - Alıcı email adresi
 * @param {string} subject - Email konusu
 * @param {string} text    - Email içeriği (düz metin)
 * @returns {Promise<void>}
 */
const sendEmail = async (to, subject, text) => {
  try {
    // ──────────────────────────────────────────────────────
    // SİMÜLASYON: Gerçek email gönderimi yerine log yapar.
    // İleride bu bloğu gerçek mail sağlayıcısıyla değiştir.
    //
    // Örnek nodemailer entegrasyonu:
    //
    //   const transporter = nodemailer.createTransport({
    //     host: process.env.SMTP_HOST,
    //     port: process.env.SMTP_PORT,
    //     auth: {
    //       user: process.env.SMTP_USER,
    //       pass: process.env.SMTP_PASS,
    //     },
    //   });
    //
    //   await transporter.sendMail({
    //     from: process.env.SMTP_FROM,
    //     to,
    //     subject,
    //     text,
    //   });
    // ──────────────────────────────────────────────────────

    console.log('');
    console.log('📧 ═══════════════════════════════════════');
    console.log(`   EMAIL -> to: ${to}`);
    console.log(`   subject: ${subject}`);
    console.log(`   text: ${text}`);
    console.log('═══════════════════════════════════════ 📧');
    console.log('');
  } catch (error) {
    // Email hatası ana akışı bozmamalı
    console.error('⚠️  Email gönderim hatası (simülasyon):', error.message);
  }
};

module.exports = { sendEmail };
