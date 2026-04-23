const mongoose = require('mongoose');

/**
 * MongoDB Atlas'a bağlanır.
 * Connection string .env dosyasındaki MONGODB_URI değerinden okunur.
 *
 * Güvenlik: Host bilgisi loglanır ama tam connection string (şifre dahil) ASLA loglanmaz.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('HATA: MONGODB_URI environment variable tanımlı değil');
    console.error('.env dosyasını kontrol edin');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB bağlantısı başarılı: ${conn.connection.host}`);
  } catch (error) {
    // Hata mesajında connection string sızmaz — sadece error.message loglanır
    console.error(`MongoDB bağlantı hatası: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
