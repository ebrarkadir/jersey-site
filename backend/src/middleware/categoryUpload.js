const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Upload klasörünü kontrol et ve yoksa oluştur
const uploadDir = 'uploads/categories';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage ayarları
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/categories/');
  },
  filename: function (req, file, cb) {
    // Unique dosya ismi oluştur (timestamp + original name)
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'cat-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Dosya filtresi (Sadece resim dosyaları)
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Sadece .png, .jpg ve .jpeg formatındaki resimler yüklenebilir!'), false);
  }
};

const uploadCategory = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB limit for categories
  },
  fileFilter: fileFilter
});

module.exports = uploadCategory;
