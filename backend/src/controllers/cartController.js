const { body, param } = require('express-validator');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { createAuditLog } = require('../services/auditService');

// ============================================================
// Validation kuralları
// ============================================================

exports.addItemValidation = [
  body('product')
    .notEmpty()
    .withMessage('Ürün ID zorunludur')
    .isMongoId()
    .withMessage('Geçersiz ürün ID formatı'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Adet en az 1 olmalıdır'),
  body('size')
    .notEmpty()
    .withMessage('Beden seçimi zorunludur')
    .isIn(['S', 'M', 'L', 'XL'])
    .withMessage('Geçerli bir beden seçin (S, M, L, XL)'),
];

exports.updateItemValidation = [
  param('productId').isMongoId().withMessage('Geçersiz ürün ID formatı'),
  param('size')
    .isIn(['S', 'M', 'L', 'XL'])
    .withMessage('Geçerli bir beden belirtilmelidir'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Adet en az 1 olmalıdır'),
];

exports.removeItemValidation = [
  param('productId').isMongoId().withMessage('Geçersiz ürün ID formatı'),
  param('size')
    .isIn(['S', 'M', 'L', 'XL'])
    .withMessage('Geçerli bir beden belirtilmelidir'),
];

// ============================================================
// Yardımcı: Sepet özetini hesapla
// populate edilmiş cart alır, itemCount ve subtotal döner.
// ============================================================
const calculateCartSummary = (cart) => {
  let itemCount = 0;
  let subtotal = 0;

  if (cart && cart.items) {
    for (const item of cart.items) {
      itemCount += item.quantity;
      // product populate edildiyse USD fiyatını kullan
      const price =
        item.product && typeof item.product === 'object'
          ? item.product.price
          : 0;
      subtotal += price * item.quantity;
    }
  }

  return {
    itemCount,
    subtotal: Math.round(subtotal * 100) / 100, // 2 ondalık
  };
};

// ============================================================
// Yardımcı: Kullanıcının sepetini getir veya oluştur, populate et
// ============================================================
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return cart;
};

// Populate edilmiş halini döndür
const getPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate(
    'items.product',
    'name price image stock sizeStocks isActive'
  );

  if (!cart) {
    return { items: [] };
  }

  return cart;
};

// ============================================================
// @desc    Kullanıcının sepetini getir
// @route   GET /api/cart
// @access  Private
// ============================================================
exports.getCart = asyncHandler(async (req, res) => {
  const cart = await getPopulatedCart(req.user._id);
  const summary = calculateCartSummary(cart);

  res.json({
    success: true,
    data: cart,
    summary,
  });
});

// ============================================================
// @desc    Sepete ürün ekle
// @route   POST /api/cart/items
// @access  Private
//
// Kurallar:
// - Ürün aktif olmalı
// - Stok 0'dan büyük olmalı
// - Aynı ürün zaten sepetteyse quantity artırılır
// - Toplam quantity stoğu aşamaz
// ============================================================
exports.addItem = asyncHandler(async (req, res) => {
  const { product: productId, quantity, size } = req.body;

  // Ürünü kontrol et
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  if (!product.isActive) {
    throw new ApiError(400, 'Bu ürün şu anda satışta değil');
  }

  const sizeStock = product.sizeStocks?.[size] || 0;

  if (sizeStock <= 0) {
    throw new ApiError(400, `Bu ürünün ${size} bedeni stokta yok`);
  }

  // Sepeti getir veya oluştur
  const cart = await getOrCreateCart(req.user._id);

  // Ürün zaten sepette var mı?
  const existingItemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId && item.size === size
  );

  if (existingItemIndex > -1) {
    // Varsa quantity artır
    const newQuantity = cart.items[existingItemIndex].quantity + quantity;

    if (newQuantity > sizeStock) {
      throw new ApiError(
        400,
        `Yetersiz stok: "${product.name}" ${size} bedeni için ${sizeStock} adet mevcut, sepette toplam ${newQuantity} adet istendi`
      );
    }

    cart.items[existingItemIndex].quantity = newQuantity;
  } else {
    // Yoksa yeni item ekle
    if (quantity > sizeStock) {
      throw new ApiError(
        400,
        `Yetersiz stok: "${product.name}" ${size} bedeni için ${sizeStock} adet mevcut, ${quantity} adet istendi`
      );
    }

    cart.items.push({
      product: productId,
      quantity,
      size,
      addedAt: new Date(),
    });
  }

  await cart.save();

  // Populate edilmiş haliyle döndür
  const populatedCart = await getPopulatedCart(req.user._id);
  const summary = calculateCartSummary(populatedCart);

  createAuditLog({
    req,
    actor: req.user,
    action: 'CART_ITEM_ADDED',
    entityType: 'Cart',
    entityId: cart._id,
    message: `Sepete ürün eklendi: ${product.name} (Beden: ${size}, Adet: ${quantity})`,
    meta: { productId, quantity, size },
  });

  res.status(200).json({
    success: true,
    message: `"${product.name}" sepete eklendi`,
    data: populatedCart,
    summary,
  });
});

// ============================================================
// @desc    Sepetteki ürünün adetini güncelle
// @route   PUT /api/cart/items/:productId
// @access  Private
// ============================================================
exports.updateItem = asyncHandler(async (req, res) => {
  const { productId, size } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    throw new ApiError(404, 'Sepetiniz boş');
  }

  // Ürünü sepette bul
  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId && item.size === size
  );

  if (itemIndex === -1) {
    throw new ApiError(404, 'Bu ürün sepetinizde yok');
  }

  // Stok kontrolü
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, 'Ürün bulunamadı');
  }

  const sizeStock = product.sizeStocks?.[size] || 0;

  if (quantity > sizeStock) {
    throw new ApiError(
      400,
      `Yetersiz stok: "${product.name}" ${size} bedeni için ${sizeStock} adet mevcut`
    );
  }

  cart.items[itemIndex].quantity = quantity;
  await cart.save();

  const populatedCart = await getPopulatedCart(req.user._id);
  const summary = calculateCartSummary(populatedCart);

  createAuditLog({
    req,
    actor: req.user,
    action: 'CART_ITEM_UPDATED',
    entityType: 'Cart',
    entityId: cart._id,
    message: `Sepetteki ürün güncellendi: ${product.name} (Beden: ${size}, Yeni Adet: ${quantity})`,
    meta: { productId, quantity, size },
  });

  res.json({
    success: true,
    message: `"${product.name}" adedi ${quantity} olarak güncellendi`,
    data: populatedCart,
    summary,
  });
});

// ============================================================
// @desc    Ürünü sepetten çıkar
// @route   DELETE /api/cart/items/:productId
// @access  Private
// ============================================================
exports.removeItem = asyncHandler(async (req, res) => {
  const { productId, size } = req.params;

  const cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    throw new ApiError(404, 'Sepetiniz boş');
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId && item.size === size
  );

  if (itemIndex === -1) {
    throw new ApiError(404, 'Bu ürün sepetinizde yok');
  }

  cart.items.splice(itemIndex, 1);
  await cart.save();

  const populatedCart = await getPopulatedCart(req.user._id);
  const summary = calculateCartSummary(populatedCart);

  res.json({
    success: true,
    message: 'Ürün sepetten çıkarıldı',
    data: populatedCart,
    summary,
  });
});

// ============================================================
// @desc    Tüm sepeti temizle
// @route   DELETE /api/cart
// @access  Private
// ============================================================
exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });

  if (cart) {
    cart.items = [];
    await cart.save();

    createAuditLog({
      req,
      actor: req.user,
      action: 'CART_CLEARED',
      entityType: 'Cart',
      entityId: cart._id,
      message: 'Sepet temizlendi',
    });
  }

  res.json({
    success: true,
    message: 'Sepet temizlendi',
    data: { items: [] },
    summary: { itemCount: 0, subtotal: 0 },
  });
});
