const mongoose = require('mongoose');
const { body, param } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sanitize } = require('../utils/sanitize');
const {
  notifyAdminNewOrder,
  notifyUserOrderShipped,
  notifyUserOrderDelivered,
  getStatusChangeMessage,
} = require('../utils/notificationHelper');
const notificationService = require('../services/notificationService');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// İzin verilen durum geçişleri (state machine)
//
// pending    → processing, cancelled
// processing → ordered, cancelled
// ordered    → shipped, cancelled
// shipped    → delivered, cancelled
// delivered  → (son durum, değiştirilemez)
// cancelled  → (son durum, değiştirilemez)
// ============================================================
const ALLOWED_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['ordered', 'cancelled'],
  ordered: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [], // Son durum
  cancelled: [], // Son durum
};

// ============================================================
// Validation kuralları
// ============================================================

exports.orderValidation = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Siparişte en az bir ürün olmalıdır'),
  body('items.*.product')
    .notEmpty()
    .withMessage('Ürün ID zorunludur')
    .isMongoId()
    .withMessage('Geçersiz ürün ID formatı'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Adet en az 1 olmalıdır'),
  body('items.*.size')
    .notEmpty()
    .withMessage('Beden zorunludur')
    .isIn(['S', 'M', 'L', 'XL'])
    .withMessage('Beden S, M, L, XL olmalıdır'),
  body('shippingAddress.address')
    .trim()
    .notEmpty()
    .withMessage('Adres zorunludur')
    .customSanitizer(sanitize),
  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('Şehir zorunludur')
    .customSanitizer(sanitize),
  body('shippingAddress.postalCode')
    .trim()
    .notEmpty()
    .withMessage('Posta kodu zorunludur')
    .customSanitizer(sanitize),
];

exports.fromCartValidation = [
  body('shippingAddress.address')
    .trim()
    .notEmpty()
    .withMessage('Adres zorunludur')
    .customSanitizer(sanitize),
  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('Şehir zorunludur')
    .customSanitizer(sanitize),
  body('shippingAddress.postalCode')
    .trim()
    .notEmpty()
    .withMessage('Posta kodu zorunludur')
    .customSanitizer(sanitize),
];

exports.statusUpdateValidation = [
  param('id').isMongoId().withMessage('Geçersiz sipariş ID formatı'),
  body('note')
    .optional()
    .isString()
    .withMessage('Not bir metin olmalıdır')
    .isLength({ max: 500 })
    .withMessage('Not en fazla 500 karakter olabilir')
    .customSanitizer(sanitize),
];

exports.shippingValidation = [
  param('id').isMongoId().withMessage('Geçersiz sipariş ID formatı'),
  body('trackingNumber')
    .trim()
    .notEmpty()
    .withMessage('Kargo takip numarası zorunludur')
    .customSanitizer(sanitize),
  body('shippingCompany')
    .trim()
    .notEmpty()
    .withMessage('Kargo firması zorunludur')
    .customSanitizer(sanitize),
  body('note')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .customSanitizer(sanitize),
];

exports.adminNoteValidation = [
  param('id').isMongoId().withMessage('Geçersiz sipariş ID formatı'),
  body('adminNote')
    .trim()
    .notEmpty()
    .withMessage('Admin notu zorunludur')
    .isLength({ max: 1000 })
    .withMessage('Admin notu en fazla 1000 karakter olabilir')
    .customSanitizer(sanitize),
];

// ============================================================
// KULLANICI İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Yeni sipariş oluştur (transaction ile)
// @route   POST /api/orders
// @access  Private
//
// İşlem adımları (tek transaction içinde):
// 1. Her ürünün var olduğunu, aktif olduğunu ve stok yeterliliğini kontrol et
// 2. Birim fiyatları veritabanından al (USD, istemciye güvenme)
// 3. Toplam tutarı hesapla
// 4. Stokları düş
// 5. Siparişi oluştur ve statusHistory'ye ilk kaydı ekle
// 6. Transaction'ı commit et
// ============================================================
exports.createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress } = req.body;

  // Mongoose transaction başlat
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    let totalAmount = 0;
    const orderItems = [];

    // Her ürünü kontrol et ve sipariş kalemlerini hazırla
    for (const item of items) {
      const product = await Product.findById(item.product).session(session);

      if (!product) {
        throw new ApiError(400, `Ürün bulunamadı: ${item.product}`);
      }

      if (!product.isActive) {
        throw new ApiError(
          400,
          `Bu ürün şu anda satışta değil: ${product.name}`
        );
      }

      const sizeStock = product.sizeStocks?.[item.size] || 0;

      if (sizeStock < item.quantity) {
        throw new ApiError(
          400,
          `Yetersiz stok: "${product.name}" ${item.size} bedeni için ${sizeStock} adet mevcut, ${item.quantity} adet istendi`
        );
      }

      // Birim fiyatı veritabanından al
      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        size: item.size,
        price: product.price,
      });

      totalAmount += product.price * item.quantity;

      // Stoku düş (size alanına göre)
      if (product.sizeStocks) {
        product.sizeStocks[item.size] -= item.quantity;
      }
      await product.save({ session });
    }

    // Siparişi oluştur
    const [order] = await Order.create(
      [
        {
          user: req.user._id,
          items: orderItems,
          totalAmount,
          shippingAddress,
          status: 'processing', // FAKE PAYMENT
          paymentStatus: 'paid', // FAKE PAYMENT
          statusHistory: [
            {
              status: 'pending',
              note: 'Sipariş oluşturuldu',
            },
            {
              status: 'processing',
              note: '[DEV] Fake payment başarılı, sipariş işleme alındı',
            },
          ],
        },
      ],
      { session }
    );

    // Transaction'ı commit et
    await session.commitTransaction();

    // Bildirim simülasyonu (transaction sonrası, hata olsa bile order bozulmaz)
    notifyAdminNewOrder(order, req.user);
    notificationService.onOrderCreated(order, req.user);

    res.status(201).json({
      success: true,
      message: `Siparişiniz başarıyla oluşturuldu. Sipariş numaranız: ${order.orderNumber}`,
      data: order,
    });

    createAuditLog({
      req,
      actor: req.user,
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: order._id,
      message: `Yeni sipariş oluşturuldu: ${order.orderNumber}`,
      meta: { totalAmount: order.totalAmount, itemCount: order.items.length },
    });
  } catch (error) {
    // Hata durumunda transaction'ı geri al
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

// ============================================================
// @desc    Sepetten sipariş oluştur (transaction ile)
// @route   POST /api/orders/from-cart
// @access  Private
//
// İşlem adımları (tek transaction içinde):
// 1. Kullanıcının sepetini al
// 2. Sepet boşsa hata fırlat
// 3. Her ürünün aktif ve stokta olduğunu kontrol et
// 4. Fiyatları Product'tan al (USD, istemciye güvenme)
// 5. Stokları düş
// 6. Siparişi oluştur
// 7. Sepeti temizle
// 8. Transaction'ı commit et
// ============================================================
exports.createOrderFromCart = asyncHandler(async (req, res) => {
  const { shippingAddress } = req.body;

  // Mongoose transaction başlat
  const session = await mongoose.startSession();
  session.startTransaction()

  try {
    // 1. Kullanıcının sepetini al
    const cart = await Cart.findOne({ user: req.user._id }).session(session);

    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Sepetiniz boş, sipariş oluşturulamaz');
    }

    let totalAmount = 0;
    const orderItems = [];

    // 2-4. Her ürünü kontrol et
    for (const cartItem of cart.items) {
      const product = await Product.findById(cartItem.product).session(session);

      if (!product) {
        throw new ApiError(
          400,
          `Sepetinizdeki bir ürün artık mevcut değil (ID: ${cartItem.product})`
        );
      }

      if (!product.isActive) {
        throw new ApiError(
          400,
          `"${product.name}" artık satışta değil. Lütfen sepetinizi güncelleyin.`
        );
      }

      const sizeStock = product.sizeStocks?.[cartItem.size] || 0;

      if (sizeStock < cartItem.quantity) {
        throw new ApiError(
          400,
          `Yetersiz stok: "${product.name}" ${cartItem.size} bedeni için ${sizeStock} adet mevcut, sepetinizde ${cartItem.quantity} adet var`
        );
      }

      // Fiyatı veritabanından al
      orderItems.push({
        product: product._id,
        quantity: cartItem.quantity,
        size: cartItem.size,
        price: product.price,
      });

      totalAmount += product.price * cartItem.quantity;

      // 5. Stoku düş (size alanına göre)
      if (product.sizeStocks) {
        product.sizeStocks[cartItem.size] -= cartItem.quantity;
      }
      await product.save({ session });
    }

    // 6. Siparişi oluştur
    const [order] = await Order.create(
      [
        {
          user: req.user._id,
          items: orderItems,
          totalAmount,
          shippingAddress,
          status: 'processing', // FAKE PAYMENT
          paymentStatus: 'paid', // FAKE PAYMENT
          statusHistory: [
            {
              status: 'pending',
              note: 'Sepetten sipariş oluşturuldu',
            },
            {
              status: 'processing',
              note: '[DEV] Fake payment başarılı, sipariş işleme alındı',
            },
          ],
        },
      ],
      { session }
    );

    // 7. Sepeti temizle
    cart.items = [];
    await cart.save({ session });

    // 8. Transaction'ı commit et
    await session.commitTransaction();

    // Bildirim simülasyonu (transaction sonrası, hata olsa bile order bozulmaz)
    notifyAdminNewOrder(order, req.user);
    notificationService.onOrderCreated(order, req.user);

    res.status(201).json({
      success: true,
      message: `Sepetinizdeki ürünlerden sipariş oluşturuldu. Sipariş numaranız: ${order.orderNumber}`,
      data: order,
    });

    createAuditLog({
      req,
      actor: req.user,
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: order._id,
      message: `Sepetten yeni sipariş oluşturuldu: ${order.orderNumber}`,
      meta: { totalAmount: order.totalAmount, itemCount: order.items.length },
    });
  } catch (error) {
    // Hata durumunda transaction'ı geri al — sepet ve stoklar bozulmaz
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

// ============================================================
// @desc    Giriş yapmış kullanıcının siparişlerini listele
// @route   GET /api/orders
// @access  Private
// ============================================================
exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('items.product', 'name image price')
    .select('-statusHistory -adminNote') // Kullanıcıya gerek olmayan alanları gizle
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

// ============================================================
// @desc    Tek sipariş detayı (kullanıcı kendi siparişi)
// @route   GET /api/orders/:id
// @access  Private
// ============================================================
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate(
    'items.product',
    'name image price'
  );

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  // Kullanıcı sadece kendi siparişini görebilir
  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Bu siparişi görüntüleme yetkiniz yok');
  }

  res.json({
    success: true,
    data: {
      _id: order._id,
      orderNumber: order.orderNumber,
      items: order.items,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      trackingNumber: order.trackingNumber,
      shippingCompany: order.shippingCompany,
      shippingAddress: order.shippingAddress,
      adminNote: order.adminNote,
      orderedAt: order.orderedAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

// ============================================================
// @desc    Siparişi teslim alındı olarak işaretle (müşteri)
// @route   PUT /api/orders/:id/confirm-delivered
// @access  Private
// ============================================================
exports.confirmDeliveryCustomer = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı veya yetkiniz yok');
  }

  if (order.status !== 'shipped') {
    throw new ApiError(400, 'Sadece kargolanmış durumdaki siparişler teslim alındı olarak işaretlenebilir');
  }

  order.status = 'delivered';
  order.deliveredAt = new Date();
  
  order.statusHistory.push({
    status: 'delivered',
    note: 'Müşteri tarafından teslim alındı olarak onaylandı',
    changedAt: new Date(),
  });

  await order.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'ORDER_STATUS_CHANGED',
    entityType: 'Order',
    entityId: order._id,
    message: `Müşteri teslimat onayını verdi: ${order.orderNumber}`,
    meta: { oldStatus: 'shipped', newStatus: 'delivered', customerConfirmed: true },
  });

  res.json({
    success: true,
    message: 'Siparişiniz teslim alındı olarak işaretlendi',
    data: order,
  });
});

// ============================================================
// ADMIN İŞLEMLERİ
// ============================================================

// ============================================================
// @desc    Tüm siparişleri listele (admin)
// @route   GET /api/admin/orders
// @access  Admin
// ============================================================
exports.getAllOrders = asyncHandler(async (req, res) => {
  // Opsiyonel status filtresi: /api/admin/orders?status=pending
  const filter = {};
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .populate('items.product', 'name image price')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

// ============================================================
// @desc    Tek sipariş detayı (admin — tüm alanlar görünür)
// @route   GET /api/admin/orders/:id
// @access  Admin
// ============================================================
exports.getOrderAdmin = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email')
    .populate('items.product', 'name image price');

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  res.json({
    success: true,
    data: order,
  });
});

// ============================================================
// Durum geçişi yardımcı fonksiyonu (DRY)
// Tüm admin status endpoint'leri bu fonksiyonu kullanır.
// ============================================================
const transitionStatus = async (req, orderId, targetStatus, extras = {}) => {
  const order = await Order.findById(orderId);

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  // Geçerli bir geçiş mi kontrol et
  const allowed = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowed.includes(targetStatus)) {
    throw new ApiError(
      400,
      `Geçersiz durum geçişi: "${order.status}" → "${targetStatus}" yapılamaz. İzin verilen geçişler: ${allowed.join(', ') || 'yok (son durum)'}`
    );
  }

  const oldStatus = order.status;
  order.status = targetStatus;

  // Ek alanları set et
  if (extras.trackingNumber !== undefined)
    order.trackingNumber = extras.trackingNumber;
  if (extras.shippingCompany !== undefined)
    order.shippingCompany = extras.shippingCompany;
  if (extras.adminNote !== undefined)
    order.adminNote = extras.adminNote;

  // Tarih alanlarını set et
  if (targetStatus === 'ordered') order.orderedAt = new Date();
  if (targetStatus === 'shipped') order.shippedAt = new Date();
  if (targetStatus === 'delivered') order.deliveredAt = new Date();

  // StatusHistory'ye kayıt ekle
  order.statusHistory.push({
    status: targetStatus,
    note: extras.note || '',
    changedAt: new Date(),
  });

  await order.save();

  createAuditLog({
    req,
    action: 'ORDER_STATUS_CHANGED',
    entityType: 'Order',
    entityId: order._id,
    message: `Sipariş durumu güncellendi: ${oldStatus} → ${targetStatus} (Sipariş: ${order.orderNumber})`,
    meta: { oldStatus, newStatus: targetStatus, ...extras },
  });

  // Bildirim mesajı oluştur
  const notificationMessage = getStatusChangeMessage(
    order.orderNumber,
    oldStatus,
    targetStatus
  );

  return { order, oldStatus, notificationMessage };
};

// ============================================================
// @desc    Siparişi işleme al (pending → processing)
// @route   PUT /api/admin/orders/:id/process
// @access  Admin
// ============================================================
exports.processOrder = asyncHandler(async (req, res) => {
  const { note } = req.body;

  const { order, notificationMessage } = await transitionStatus(
    req,
    req.params.id,
    'processing',
    { note }
  );

  res.json({
    success: true,
    message: notificationMessage,
    data: order,
  });
});

// ============================================================
// @desc    Sipariş verildi olarak işaretle (processing → ordered)
// @route   PUT /api/admin/orders/:id/confirm
// @access  Admin
// ============================================================
exports.confirmOrder = asyncHandler(async (req, res) => {
  const { note } = req.body;

  const { order, notificationMessage } = await transitionStatus(
    req,
    req.params.id,
    'ordered',
    { note }
  );

  res.json({
    success: true,
    message: notificationMessage,
    data: order,
  });
});

// ============================================================
// @desc    Kargo bilgisi gir ve kargolandı yap (ordered → shipped)
// @route   PUT /api/admin/orders/:id/ship
// @access  Admin
// ============================================================
exports.shipOrder = asyncHandler(async (req, res) => {
  const { trackingNumber, shippingCompany, note } = req.body;

  const { order, notificationMessage } = await transitionStatus(
    req,
    req.params.id,
    'shipped',
    { trackingNumber, shippingCompany, note }
  );

  // Kullanıcıya kargo bildirimi gönder
  const orderUser = await User.findById(order.user);
  notifyUserOrderShipped(order, orderUser);
  notificationService.onOrderShipped(order, orderUser);

  res.json({
    success: true,
    message: notificationMessage,
    data: order,
  });
});

// ============================================================
// @desc    Teslim edildi yap (shipped → delivered)
// @route   PUT /api/admin/orders/:id/deliver
// @access  Admin
// ============================================================
exports.deliverOrder = asyncHandler(async (req, res) => {
  const { note } = req.body;

  const { order, notificationMessage } = await transitionStatus(
    req,
    req.params.id,
    'delivered',
    { note }
  );

  // Kullanıcıya teslim bildirimi gönder
  const orderUser = await User.findById(order.user);
  notifyUserOrderDelivered(order, orderUser);
  notificationService.onOrderDelivered(order, orderUser);

  res.json({
    success: true,
    message: notificationMessage,
    data: order,
  });
});

// ============================================================
// @desc    Sipariş iptal et (delivered hariç herhangi bir durumdan)
// @route   PUT /api/admin/orders/:id/cancel
// @access  Admin
//
// İptal edilen siparişin stokları geri eklenir.
// ============================================================
exports.cancelOrder = asyncHandler(async (req, res) => {
  const { note } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  // Geçiş kontrolü
  const allowed = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowed.includes('cancelled')) {
    throw new ApiError(
      400,
      `"${order.status}" durumundaki sipariş iptal edilemez`
    );
  }

  // Stokları geri ekle
  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (product) {
      if (product.sizeStocks && product.sizeStocks[item.size] !== undefined) {
        product.sizeStocks[item.size] += item.quantity;
      } else {
        product.stock += item.quantity; // Fallback
      }
      await product.save();
    }
  }

  const oldStatus = order.status;
  order.status = 'cancelled';
  order.statusHistory.push({
    status: 'cancelled',
    note: note || 'Sipariş iptal edildi',
    changedAt: new Date(),
  });

  await order.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'ORDER_STATUS_CHANGED',
    entityType: 'Order',
    entityId: order._id,
    message: `Sipariş iptal edildi: ${order.orderNumber}`,
    meta: { oldStatus, newStatus: 'cancelled', note },
  });

  const notificationMessage = getStatusChangeMessage(
    order.orderNumber,
    oldStatus,
    'cancelled'
  );

  res.json({
    success: true,
    message: notificationMessage,
    data: order,
  });
});

// ============================================================
// @desc    Admin notu güncelle
// @route   PUT /api/admin/orders/:id/note
// @access  Admin
// ============================================================
exports.updateAdminNote = asyncHandler(async (req, res) => {
  const { adminNote } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  order.adminNote = adminNote;
  await order.save();

  res.json({
    success: true,
    message: 'Admin notu güncellendi',
    data: order,
  });
});

// ============================================================
// @desc    Ödeme durumunu güncelle
// @route   PUT /api/admin/orders/:id/payment
// @access  Admin
// ============================================================
exports.updatePaymentStatus = asyncHandler(async (req, res) => {
  const { paymentStatus } = req.body;

  if (!['unpaid', 'paid', 'refunded'].includes(paymentStatus)) {
    throw new ApiError(
      400,
      'Geçersiz ödeme durumu. unpaid, paid veya refunded olmalıdır'
    );
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Sipariş bulunamadı');
  }

  order.paymentStatus = paymentStatus;
  order.statusHistory.push({
    status: `payment:${paymentStatus}`,
    note: `Ödeme durumu ${paymentStatus} olarak güncellendi`,
    changedAt: new Date(),
  });

  await order.save();

  res.json({
    success: true,
    message: `Ödeme durumu "${paymentStatus}" olarak güncellendi`,
    data: order,
  });
});
