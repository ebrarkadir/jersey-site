const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerSpecs = require('./config/swagger');
const mongoSanitize = require('express-mongo-sanitize');
const errorHandler = require('./middleware/errorHandler');
const path = require('path');

// Route dosyaları
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const adminCategoryRoutes = require('./routes/adminCategoryRoutes');
const productRoutes = require('./routes/productRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminReviewRoutes = require('./routes/adminReviewRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminOrderRoutes = require('./routes/adminOrderRoutes');
const cartRoutes = require('./routes/cartRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminMessageRoutes = require('./routes/adminMessageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminAuditRoutes = require('./routes/adminAuditRoutes');
const sliderRoutes = require('./routes/sliderRoutes');
const adminSliderRoutes = require('./routes/adminSliderRoutes');

const app = express();

// ============================================================
// Dosya Yükleme (Static Serve)
// ============================================================

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ============================================================
// Güvenlik Middleware'leri
// ============================================================

app.use(helmet());

const corsOptions = {
  origin:
    process.env.NODE_ENV === 'production'
      ? [process.env.CLIENT_URL, process.env.ADMIN_URL].filter(Boolean)
      : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};
app.use(cors(corsOptions));

// ============================================================
// Body Parsing
// ============================================================

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// ============================================================
// NoSQL Injection Koruması
// ============================================================

app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize.sanitize(req.body);
  if (req.params) req.params = mongoSanitize.sanitize(req.params);
  if (req.query) {
    // Express 5'te req.query read-only (getter), bu yüzden objeyi mutate ediyoruz
    const sanitized = mongoSanitize.sanitize(req.query);
    for (const key in req.query) delete req.query[key];
    Object.assign(req.query, sanitized);
  }
  next();
});

// ============================================================
// Request Logging
// ============================================================

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ============================================================
// Rate Limiting
// ============================================================

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000000,
  message: {
    success: false,
    message: 'Çok fazla istek gönderildi, lütfen daha sonra tekrar deneyin',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(generalLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Çok fazla giriş denemesi, lütfen 15 dakika sonra tekrar deneyin',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Çok fazla istek, lütfen biraz bekleyip tekrar deneyin',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const writeOnlyLimiter = (req, res, next) => {
  if (req.method === 'GET') {
    return next();
  }
  return createLimiter(req, res, next);
};

// ============================================================
// Route'lar
// ============================================================

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpecs, {
    customSiteTitle: 'Jersey Store API Docs',
  })
);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Jersey Store API çalışıyor 🚀',
    version: '1.0.0',
  });
});

// Auth
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth', authRoutes);

// Categories
app.use('/api/categories', categoryRoutes);
app.use('/api/admin/categories', adminCategoryRoutes);

// Hero sliders (public list + admin CRUD)
app.use('/api/sliders', sliderRoutes);
app.use('/api/admin/sliders', adminSliderRoutes);

// Products
app.use('/api/products', productRoutes);
app.use('/api/admin/products', adminProductRoutes);

// Reviews
app.use('/api/products/:id/reviews', writeOnlyLimiter);
app.use('/api/products/:id/reviews', reviewRoutes);
app.use('/api/admin/reviews', adminReviewRoutes);

// Cart
app.use('/api/cart/items', writeOnlyLimiter);
app.use('/api/cart', cartRoutes);

// Orders
app.use('/api/orders', writeOnlyLimiter);
app.use('/api/orders', orderRoutes);
app.use('/api/admin/orders', adminOrderRoutes);

// Messages
app.use('/api/messages', writeOnlyLimiter);
app.use('/api/messages', messageRoutes);
app.use('/api/admin/messages', adminMessageRoutes);

// Notifications
app.use('/api/notifications', notificationRoutes);

// Audit
app.use('/api/admin/audit-logs', adminAuditRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint bulunamadı: ${req.originalUrl}`,
  });
});

// Error handler
app.use(errorHandler);

module.exports = app;