const db = require('./init');

const Category = {
  getAll() {
    return db.prepare('SELECT * FROM categories ORDER BY name ASC').all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  },

  getBySlug(slug) {
    return db.prepare('SELECT * FROM categories WHERE slug = ?').get(slug);
  },

  create(name, slug, icon) {
    return db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run(name, slug, icon);
  },

  update(id, name, slug, icon) {
    return db.prepare('UPDATE categories SET name = ?, slug = ?, icon = ? WHERE id = ?').run(name, slug, icon, id);
  },

  delete(id) {
    return db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  }
};

const Product = {
  getAll() {
    return db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
        (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) as image_count,
        (SELECT image_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.created_at DESC
    `).all();
  },

  getById(id) {
    return db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
        (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) as image_count,
        (SELECT image_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `).get(id);
  },

  getByCategoryId(categoryId) {
    return db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug,
        (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) as image_count,
        (SELECT image_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = ?
      ORDER BY p.created_at DESC
    `).all(categoryId);
  },

  create(name, description, price, categoryId, badge) {
    return db.prepare(`
      INSERT INTO products (name, description, price, category_id, badge) VALUES (?, ?, ?, ?, ?)
    `).run(name, description, price, categoryId, badge);
  },

  update(id, name, description, price, categoryId, badge) {
    return db.prepare(`
      UPDATE products SET name = ?, description = ?, price = ?, category_id = ?, badge = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(name, description, price, categoryId, badge, id);
  },

  delete(id) {
    return db.prepare('DELETE FROM products WHERE id = ?').run(id);
  }
};

const Image = {
  getByProductId(productId) {
    return db.prepare(`
      SELECT * FROM product_images 
      WHERE product_id = ? 
      ORDER BY order_index ASC
    `).all(productId);
  },

  add(productId, imagePath, isMain = 0, orderIndex = 0) {
    return db.prepare(`
      INSERT INTO product_images (product_id, image_path, is_main, order_index) VALUES (?, ?, ?, ?)
    `).run(productId, imagePath, isMain, orderIndex);
  },

  update(id, imagePath, isMain, orderIndex) {
    return db.prepare(`
      UPDATE product_images SET image_path = ?, is_main = ?, order_index = ? WHERE id = ?
    `).run(imagePath, isMain, orderIndex, id);
  },

  delete(id) {
    return db.prepare('DELETE FROM product_images WHERE id = ?').run(id);
  },

  setMain(productId, imageId) {
    // Unset all main images for this product
    db.prepare('UPDATE product_images SET is_main = 0 WHERE product_id = ?').run(productId);
    // Set the new main image
    return db.prepare('UPDATE product_images SET is_main = 1 WHERE id = ?').run(imageId);
  }
};

module.exports = { Category, Product, Image };
