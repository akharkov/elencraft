const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { SiteSetting } = require('../db/orderModels');

// Configure multer for about photo upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '..', '..', 'public', 'images', 'about');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'about-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed (jpeg, jpg, png, webp)'));
  }
});

// Get all settings
router.get('/', (req, res) => {
  try {
    const settings = SiteSetting.getAll();
    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single setting
router.get('/:key', (req, res) => {
  try {
    const setting = SiteSetting.getByKey(req.params.key);
    if (!setting) {
      return res.status(404).json({ success: false, error: 'Setting not found' });
    }
    res.json({ success: true, data: setting });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update setting
router.put('/:key', (req, res) => {
  try {
    const { value } = req.body;
    SiteSetting.update(req.params.key, value);
    res.json({ success: true, message: 'Setting updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Upload about photo
router.post('/about-photo', upload.single('photo'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No photo uploaded' });
    }

    const imagePath = 'images/about/' + req.file.filename;
    SiteSetting.updatePhoto('about_photo', imagePath);
    
    res.json({ success: true, data: imagePath });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete about photo
router.delete('/about-photo', (req, res) => {
  try {
    const setting = SiteSetting.getByKey('about_photo');
    
    if (setting && setting.setting_value) {
      const photoPath = path.join(__dirname, '..', '..', 'public', setting.setting_value);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }
    
    SiteSetting.updatePhoto('about_photo', '');
    res.json({ success: true, message: 'Photo deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
