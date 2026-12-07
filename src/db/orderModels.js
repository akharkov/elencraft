const db = require('./init');

const Order = {
  getAll() {
    return db.prepare(`
      SELECT o.*, s.name as status_name, s.color as status_color
      FROM orders o
      LEFT JOIN order_statuses s ON o.status_id = s.id
      ORDER BY o.created_at DESC
    `).all();
  },

  getById(id) {
    return db.prepare(`
      SELECT o.*, s.name as status_name, s.color as status_color
      FROM orders o
      LEFT JOIN order_statuses s ON o.status_id = s.id
      WHERE o.id = ?
    `).get(id);
  },

  create(productName, customerName, customerPhone, customerComment, statusId = 1) {
    return db.prepare(`
      INSERT INTO orders (product_name, customer_name, customer_phone, customer_comment, status_id) 
      VALUES (?, ?, ?, ?, ?)
    `).run(productName, customerName, customerPhone, customerComment || '', statusId);
  },

  update(id, statusId) {
    return db.prepare(`
      UPDATE orders SET status_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(statusId, id);
  },

  delete(id) {
    return db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  }
};

const OrderStatus = {
  getAll() {
    return db.prepare('SELECT * FROM order_statuses ORDER BY id ASC').all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM order_statuses WHERE id = ?').get(id);
  },

  create(name, color) {
    return db.prepare('INSERT INTO order_statuses (name, color) VALUES (?, ?)').run(name, color);
  },

  update(id, name, color) {
    return db.prepare('UPDATE order_statuses SET name = ?, color = ? WHERE id = ?').run(name, color, id);
  },

  delete(id) {
    return db.prepare('DELETE FROM order_statuses WHERE id = ?').run(id);
  }
};

const SiteSetting = {
  getAll() {
    return db.prepare('SELECT * FROM site_settings ORDER BY setting_key ASC').all();
  },

  getByKey(key) {
    return db.prepare('SELECT * FROM site_settings WHERE setting_key = ?').get(key);
  },

  update(key, value) {
    return db.prepare(`
      UPDATE site_settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?
    `).run(value, key);
  },

  updatePhoto(key, value) {
    return db.prepare(`
      UPDATE site_settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?
    `).run(value, key);
  }
};

module.exports = { Order, OrderStatus, SiteSetting };
