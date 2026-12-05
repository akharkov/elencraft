const express = require('express');
const router = express.Router();
const { SiteSetting } = require('../db/orderModels');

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

module.exports = router;
