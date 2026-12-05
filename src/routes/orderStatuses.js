const express = require('express');
const router = express.Router();
const { OrderStatus } = require('../db/orderModels');

// Get all order statuses
router.get('/', (req, res) => {
  try {
    const statuses = OrderStatus.getAll();
    res.json({ success: true, data: statuses });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single status
router.get('/:id', (req, res) => {
  try {
    const status = OrderStatus.getById(req.params.id);
    if (!status) {
      return res.status(404).json({ success: false, error: 'Status not found' });
    }
    res.json({ success: true, data: status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create status
router.post('/', (req, res) => {
  try {
    const { name, color } = req.body;
    const result = OrderStatus.create(name, color || '#64748b');
    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update status
router.put('/:id', (req, res) => {
  try {
    const { name, color } = req.body;
    OrderStatus.update(req.params.id, name, color);
    res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete status
router.delete('/:id', (req, res) => {
  try {
    OrderStatus.delete(req.params.id);
    res.json({ success: true, message: 'Status deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
