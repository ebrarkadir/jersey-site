const express = require('express');
const router = express.Router();
const sliderController = require('../controllers/sliderController');
const protect = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');
const upload = require('../middleware/sliderUpload');

router.use(protect, admin);

router.get('/', sliderController.getAdminSliders);

router.post(
  '/',
  upload.single('image'),
  sliderController.sliderCreateValidation,
  validate,
  sliderController.createSlider
);

router.put(
  '/:id',
  upload.single('image'),
  sliderController.sliderUpdateValidation,
  validate,
  sliderController.updateSlider
);

router.delete('/:id', sliderController.deleteSlider);

module.exports = router;
