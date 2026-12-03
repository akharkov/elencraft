const express = require('express');
const router = express.Router();
const { Image } = require('../db/models');
const fs = require('fs');
const path = require('path');

// Get images for a product
router.get('/product/:productId', (req, res) => {
  try {
    const images = Image.getByProductId(req.params.productId);
    res.json({ success: true, data: images });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Set main image
router.post('/:imageId/set-main', (req, res) => {
  try {
    // First get the product_id for this image
    const db = require('../db/init');
    const img = db.prepare('SELECT product_id FROM product_images WHERE id = ?').get(req.params.imageId);
    if (!img) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }
    Image.setMain(img.product_id, req.params.imageId);
    res.json({ success: true, message: 'Main image set' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete image
router.delete('/:id', (req, res) => {
  try {
    // Get image path before deleting
    const db = require('../db/init');
    const img = db.prepare('SELECT image_path FROM product_images WHERE id = ?').get(req.params.id);
    
    if (img) {
      // Delete file from disk
      const filePath = path.join(__dirname, '..', '..', 'public', img.image_path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    Image.delete(req.params.id);
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
