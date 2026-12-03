const express = require('express');
const router = express.Router();
const { Product, Image } = require('../db/models');

// Get all products
router.get('/', (req, res) => {
  try {
    const products = Product.getAll();
    res.json({ success: true, data: products });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get products by category ID
router.get('/category/:categoryId', (req, res) => {
  try {
    const products = Product.getByCategoryId(req.params.categoryId);
    res.json({ success: true, data: products });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single product
router.get('/:id', (req, res) => {
  try {
    const product = Product.getById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create product
router.post('/', (req, res) => {
  try {
    const { name, description, price, category_id, badge } = req.body;
    const result = Product.create(name, description, price, category_id || 1, badge || '');
    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update product
router.put('/:id', (req, res) => {
  try {
    const { name, description, price, category_id, badge } = req.body;
    Product.update(req.params.id, name, description, price, category_id, badge);
    res.json({ success: true, message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete product
router.delete('/:id', (req, res) => {
  try {
    Product.delete(req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
