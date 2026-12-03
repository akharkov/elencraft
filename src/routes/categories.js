const express = require('express');
const router = express.Router();
const { Category } = require('../db/models');

// Get all categories
router.get('/', (req, res) => {
  try {
    const categories = Category.getAll();
    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single category
router.get('/:id', (req, res) => {
  try {
    const category = Category.getById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    res.json({ success: true, data: category });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create category
router.post('/', (req, res) => {
  try {
    const { name, slug, icon } = req.body;
    const result = Category.create(name, slug, icon || '');
    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update category
router.put('/:id', (req, res) => {
  try {
    const { name, slug, icon } = req.body;
    Category.update(req.params.id, name, slug, icon);
    res.json({ success: true, message: 'Category updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete category
router.delete('/:id', (req, res) => {
  try {
    Category.delete(req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
