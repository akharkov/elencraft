const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'elen.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Check if we need to migrate
let needsMigration = false;
try {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='products'").get();
  if (tables) {
    const cols = db.prepare('PRAGMA table_info(products)').all();
    const hasCategoryId = cols.some(c => c.name === 'category_id');
    if (!hasCategoryId) {
      needsMigration = true;
    }
  }
} catch (e) {
  // Table doesn't exist, fresh install
}

if (needsMigration) {
  console.log('Migrating schema...');
  
  // Create categories
  db.exec(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (catCount.count === 0) {
    db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Столы', 'tables', '🪵');
    db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Декор', 'decor', '🕯️');
    db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Украшения', 'jewelry', '💍');
  }
  
  // Create new products table
  db.exec(`CREATE TABLE IF NOT EXISTS products_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price TEXT NOT NULL,
    category_id INTEGER NOT NULL DEFAULT 1,
    badge TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  // Copy data
  const oldProducts = db.prepare('SELECT * FROM products').all();
  const map = { 'table': 1, 'decor': 2, 'jewelry': 3, 'all': 1 };
  oldProducts.forEach(p => {
    db.prepare('INSERT INTO products_new (name, description, price, category_id, badge, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      p.name, p.description, p.price, map[p.category] || 1, p.badge || '', p.created_at || new Date().toISOString()
    );
  });
  
  db.exec('DROP TABLE products');
  db.exec('ALTER TABLE products_new RENAME TO products');
  db.exec('CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id)');
  console.log('Migration done!');
}

// Create tables (only if they don't exist)
db.exec(`CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

db.exec(`CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price TEXT NOT NULL,
  category_id INTEGER NOT NULL DEFAULT 1,
  badge TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
)`);

db.exec(`CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  image_path TEXT NOT NULL,
  is_main INTEGER DEFAULT 0,
  order_index INTEGER DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
)`);

db.exec('CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id)');
db.exec('CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id)');

// Seed categories
const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
if (catCount.count === 0) {
  console.log('Seeding categories...');
  db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Столы', 'tables', '🪵');
  db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Декор', 'decor', '🕯️');
  db.prepare('INSERT INTO categories (name, slug, icon) VALUES (?, ?, ?)').run('Украшения', 'jewelry', '💍');
}

// Seed products
const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (prodCount.count === 0) {
  console.log('Seeding products...');
  const map = { 'table': 1, 'decor': 2, 'jewelry': 3 };
  const products = [
    { name: 'Стол "Бирюзовая река"', description: 'Стол из массива дуба с вливём бирюзового цвета', price: 'от 45 000 ₽', category: 'table', badge: 'Хит' },
    { name: 'Журнальный столик "Океан"', description: 'Элегантный столик с эффектом морских волн', price: 'от 25 000 ₽', category: 'table', badge: '' },
    { name: 'Подсвечник "Северное сияние"', description: 'Авторский подсвечник с переливами цвета', price: '3 500 ₽', category: 'decor', badge: '' },
    { name: 'Картина "Глубина"', description: 'Настенное панно с эффектом глубины океана', price: '12 000 ₽', category: 'decor', badge: '' },
    { name: 'Колье "Вечность"', description: 'Авторское колье с натуральными камнями', price: '8 000 ₽', category: 'jewelry', badge: 'Новинка' },
    { name: 'Серьги "Капля"', description: 'Лёгкие серьги с эффектом капли воды', price: '4 500 ₽', category: 'jewelry', badge: '' },
  ];
  
  products.forEach(p => {
    const catId = map[p.category] || 1;
    const result = db.prepare('INSERT INTO products (name, description, price, category_id, badge) VALUES (?, ?, ?, ?, ?)').run(p.name, p.description, p.price, catId, p.badge);
    db.prepare('INSERT INTO product_images (product_id, image_path, is_main, order_index) VALUES (?, ?, ?, ?)').run(result.lastInsertRowid, `images/products/${result.lastInsertRowid}-main.jpg`, 1, 0);
  });
  console.log('Products seeded!');
}

module.exports = db;
