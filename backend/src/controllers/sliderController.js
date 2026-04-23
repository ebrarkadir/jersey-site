const { body, param } = require('express-validator');
const path = require('path');
const fs = require('fs');
const Slider = require('../models/Slider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../middleware/asyncHandler');
const { sanitize } = require('../utils/sanitize');
const { createAuditLog } = require('../services/auditService');

function deleteSliderImageFile(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return;
  if (!imagePath.startsWith('/uploads/sliders/')) return;
  const full = path.join(process.cwd(), imagePath.replace(/^\//, ''));
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch (e) {
      console.error('Slider görseli silinemedi:', e.message);
    }
  }
}

function parseOrder(value) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseIsActive(value, defaultWhenMissing = true) {
  if (value === undefined || value === '') return defaultWhenMissing;
  if (value === false || value === 'false' || value === '0') return false;
  return value === true || value === 'true' || value === '1';
}

function strField(body, key) {
  if (body[key] === undefined || body[key] === null) return '';
  return String(body[key]).trim();
}

/**
 * API yanıtı: yeni çok dilli alanlar + eski tek dil alanlarından geriye dönük birleştirme.
 */
function shapeSlider(doc) {
  const o = doc.toObject ? doc.toObject() : { ...doc };
  const legacyTitle = o.title || '';
  const legacyDesc = o.description || '';
  const legacyBtn = o.buttonText || '';

  const titleTr = o.titleTr !== undefined && o.titleTr !== null ? String(o.titleTr) : legacyTitle;
  const titleEn = o.titleEn !== undefined && o.titleEn !== null ? String(o.titleEn) : legacyTitle;
  const subtitleTr =
    o.subtitleTr !== undefined && o.subtitleTr !== null ? String(o.subtitleTr) : legacyDesc;
  const subtitleEn =
    o.subtitleEn !== undefined && o.subtitleEn !== null ? String(o.subtitleEn) : legacyDesc;
  const buttonTextTr =
    o.buttonTextTr !== undefined && o.buttonTextTr !== null ? String(o.buttonTextTr) : legacyBtn;
  const buttonTextEn =
    o.buttonTextEn !== undefined && o.buttonTextEn !== null ? String(o.buttonTextEn) : legacyBtn;

  return {
    _id: o._id,
    titleTr,
    titleEn,
    subtitleTr,
    subtitleEn,
    buttonTextTr,
    buttonTextEn,
    buttonLink: o.buttonLink != null ? String(o.buttonLink) : '',
    image: o.image,
    order: o.order,
    isActive: o.isActive,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

exports.sliderCreateValidation = [
  body('titleTr').trim().notEmpty().withMessage('Türkçe başlık zorunludur'),
  body('titleEn').trim().notEmpty().withMessage('English title is required'),
  body('subtitleTr').optional({ checkFalsy: true }).isString().customSanitizer(sanitize),
  body('subtitleEn').optional({ checkFalsy: true }).isString().customSanitizer(sanitize),
];

exports.sliderUpdateValidation = [
  param('id').isMongoId().withMessage('Geçersiz slider ID formatı'),
  body('titleTr').optional().trim().notEmpty().withMessage('Türkçe başlık boş olamaz'),
  body('titleEn').optional().trim().notEmpty().withMessage('English title cannot be empty'),
  body('subtitleTr').optional({ checkFalsy: true }).isString().customSanitizer(sanitize),
  body('subtitleEn').optional({ checkFalsy: true }).isString().customSanitizer(sanitize),
];

exports.getPublicSliders = asyncHandler(async (req, res) => {
  const sliders = await Slider.find({ isActive: true }).sort({ order: 1, createdAt: -1 });

  res.json({
    success: true,
    count: sliders.length,
    data: sliders.map(shapeSlider),
  });
});

exports.getAdminSliders = asyncHandler(async (req, res) => {
  const sliders = await Slider.find().sort({ order: 1, createdAt: -1 });

  res.json({
    success: true,
    count: sliders.length,
    data: sliders.map(shapeSlider),
  });
});

exports.createSlider = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Slider görseli yüklemelisiniz (jpg, jpeg veya png)');
  }

  const titleTr = strField(req.body, 'titleTr');
  const titleEn = strField(req.body, 'titleEn');
  if (!titleTr || !titleEn) {
    throw new ApiError(400, 'Türkçe ve İngilizce başlık zorunludur');
  }

  const subtitleTr = req.body.subtitleTr != null ? String(req.body.subtitleTr) : '';
  const subtitleEn = req.body.subtitleEn != null ? String(req.body.subtitleEn) : '';
  const buttonTextTr = strField(req.body, 'buttonTextTr');
  const buttonTextEn = strField(req.body, 'buttonTextEn');
  const buttonLink = strField(req.body, 'buttonLink');
  const image = `/uploads/sliders/${req.file.filename}`;
  const order = parseOrder(req.body.order);
  const isActive = parseIsActive(req.body.isActive, true);

  const slider = await Slider.create({
    titleTr,
    titleEn,
    subtitleTr,
    subtitleEn,
    buttonTextTr,
    buttonTextEn,
    buttonLink,
    image,
    order,
    isActive,
  });

  createAuditLog({
    req,
    actor: req.user,
    action: 'SLIDER_CREATED',
    entityType: 'Slider',
    entityId: slider._id,
    message: `Hero slider oluşturuldu: ${titleTr} / ${titleEn}`,
  });

  res.status(201).json({
    success: true,
    data: shapeSlider(slider),
  });
});

exports.updateSlider = asyncHandler(async (req, res) => {
  const slider = await Slider.findById(req.params.id);

  if (!slider) {
    throw new ApiError(404, 'Slider bulunamadı');
  }

  if (req.body.titleTr !== undefined) {
    const v = strField(req.body, 'titleTr');
    if (!v) throw new ApiError(400, 'Türkçe başlık boş olamaz');
    slider.titleTr = v;
  }
  if (req.body.titleEn !== undefined) {
    const v = strField(req.body, 'titleEn');
    if (!v) throw new ApiError(400, 'English title cannot be empty');
    slider.titleEn = v;
  }
  if (req.body.subtitleTr !== undefined) {
    slider.subtitleTr = req.body.subtitleTr != null ? String(req.body.subtitleTr) : '';
  }
  if (req.body.subtitleEn !== undefined) {
    slider.subtitleEn = req.body.subtitleEn != null ? String(req.body.subtitleEn) : '';
  }
  if (req.body.buttonTextTr !== undefined) {
    slider.buttonTextTr = strField(req.body, 'buttonTextTr');
  }
  if (req.body.buttonTextEn !== undefined) {
    slider.buttonTextEn = strField(req.body, 'buttonTextEn');
  }
  if (req.body.buttonLink !== undefined) {
    slider.buttonLink = strField(req.body, 'buttonLink');
  }
  if (req.body.order !== undefined && req.body.order !== '') {
    slider.order = parseOrder(req.body.order);
  }
  if (req.body.isActive !== undefined && req.body.isActive !== '') {
    slider.isActive = parseIsActive(req.body.isActive, true);
  }

  if (req.file) {
    const oldImage = slider.image;
    slider.image = `/uploads/sliders/${req.file.filename}`;
    deleteSliderImageFile(oldImage);
  }

  await slider.save();

  createAuditLog({
    req,
    actor: req.user,
    action: 'SLIDER_UPDATED',
    entityType: 'Slider',
    entityId: slider._id,
    message: `Hero slider güncellendi: ${slider.titleTr || slider.titleEn || ''}`,
  });

  res.json({
    success: true,
    message: 'Slider güncellendi',
    data: shapeSlider(slider),
  });
});

exports.deleteSlider = asyncHandler(async (req, res) => {
  const slider = await Slider.findById(req.params.id);

  if (!slider) {
    throw new ApiError(404, 'Slider bulunamadı');
  }

  const label = slider.titleTr || slider.titleEn || slider.title || '';

  deleteSliderImageFile(slider.image);
  await slider.deleteOne();

  createAuditLog({
    req,
    actor: req.user,
    action: 'SLIDER_DELETED',
    entityType: 'Slider',
    entityId: slider._id,
    message: `Hero slider silindi: ${label}`,
  });

  res.json({
    success: true,
    message: 'Slider silindi',
  });
});
