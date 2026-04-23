const dotenv = require('dotenv');

// .env dosyasını yükle (diğer modüllerden önce olmalı)
dotenv.config();

// ============================================================
// Kritik environment variable kontrolü
// Eksik değerlerde uygulama başlamadan hata verir.
// ============================================================
const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length > 0) {
  console.error('HATA: Eksik environment variable(s):');
  missingEnvVars.forEach((key) => console.error(`  - ${key}`));
  console.error('\n.env dosyasını kontrol edin. .env.example dosyasına bakabilirsiniz.');
  process.exit(1);
}

// Zayıf JWT secret uyarısı
if (process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  UYARI: JWT_SECRET çok kısa. Production için en az 32 karakterlik güçlü bir secret kullanın.');
}

const app = require('./app');
const connectDB = require('./config/db');

// Port numarası
const PORT = process.env.PORT || 5000;

// Veritabanına bağlan ve sunucuyu başlat
const startServer = async () => {
  try {
    // MongoDB Atlas'a bağlan
    await connectDB();

    // Express sunucusunu başlat
    app.listen(PORT, () => {
      console.log(`Sunucu ${PORT} portunda çalışıyor (${process.env.NODE_ENV || 'development'})`);
      console.log(`API: http://localhost:${PORT}`);
      console.log(`Swagger: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error('Sunucu başlatılamadı:', error.message);
    process.exit(1);
  }
};

startServer();
