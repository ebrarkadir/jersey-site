const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = 'uploads/sliders';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/sliders/');
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'slide-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  cb(new Error('Sadece .png, .jpg ve .jpeg formatındaki resimler yüklenebilir!'), false);
};

const sliderUpload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter,
});

module.exports = sliderUpload;
