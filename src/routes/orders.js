const express = require('express');
const router = express.Router();
const { Order, OrderStatus, SiteSetting } = require('../db/orderModels');
const { sendTelegramNotification, sendEmailNotification } = require('../utils/notifications');

// Get all orders
router.get('/', (req, res) => {
  try {
    const orders = Order.getAll();
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single order
router.get('/:id', (req, res) => {
  try {
    const order = Order.getById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create order (from frontend)
router.post('/', async (req, res) => {
  try {
    const { product_name, customer_name, customer_phone, customer_comment } = req.body;
    
    if (!product_name || !customer_name || !customer_phone) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    
    const result = Order.create(product_name, customer_name, customer_phone, customer_comment);
    
    // Send notifications
    try {
      await sendTelegramNotification(result.lastInsertRowid, product_name, customer_name, customer_phone, customer_comment || '');
    } catch (notifErr) {
      console.error('Telegram notification failed:', notifErr.message);
    }
    
    try {
      await sendEmailNotification(result.lastInsertRowid, product_name, customer_name, customer_phone, customer_comment || '');
    } catch (notifErr) {
      console.error('Email notification failed:', notifErr.message);
    }
    
    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update order status
router.put('/:id', (req, res) => {
  try {
    const { status_id } = req.body;
    Order.update(req.params.id, status_id);
    res.json({ success: true, message: 'Order updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete order
router.delete('/:id', (req, res) => {
  try {
    Order.delete(req.params.id);
    res.json({ success: true, message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
