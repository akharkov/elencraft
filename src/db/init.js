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

// Create orders tables
db.exec(`CREATE TABLE IF NOT EXISTS order_statuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#64748b',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

db.exec(`CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_comment TEXT DEFAULT '',
  status_id INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (status_id) REFERENCES order_statuses(id)
)`);

db.exec('CREATE INDEX IF NOT EXISTS idx_orders_status_id ON orders(status_id)');

// Create site settings table
db.exec(`CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_type TEXT DEFAULT 'text',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

db.exec('CREATE INDEX IF NOT EXISTS idx_settings_key ON site_settings(setting_key)');

// Seed order statuses
const statusCount = db.prepare('SELECT COUNT(*) as count FROM order_statuses').get();
if (statusCount.count === 0) {
  console.log('Seeding order statuses...');
  db.prepare('INSERT INTO order_statuses (name, color) VALUES (?, ?)').run('Не обработан', '#ef4444');
  db.prepare('INSERT INTO order_statuses (name, color) VALUES (?, ?)').run('В стадии обсуждения', '#f59e0b');
  db.prepare('INSERT INTO order_statuses (name, color) VALUES (?, ?)').run('Исполнен', '#22c55e');
  db.prepare('INSERT INTO order_statuses (name, color) VALUES (?, ?)').run('Отклонен', '#64748b');
}

// Seed site settings
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM site_settings').get();
if (settingsCount.count === 0) {
  console.log('Seeding site settings...');
  const settings = [
    { key: 'about_title', value: 'Привет, я Елена!', type: 'text' },
    { key: 'about_text_1', value: 'Я создаю уникальные изделия из эпоксидной смолы уже более 5 лет. Каждое моё изделие — это сочетание природы и искусства, где дерево встречается с прозрачностью стекла.', type: 'text' },
    { key: 'about_text_2', value: 'Использую только качественные материалы: натуральный массив дерева, профессиональную эпоксидную смолу без запаха и токсичных добавок.', type: 'text' },
    { key: 'about_stats', value: '5+|200+|150+', type: 'json' },
    { key: 'about_labels', value: 'Лет опыта|Изделий|Клиентов', type: 'json' },
    { key: 'about_photo', value: '', type: 'text' },
    { key: 'contact_phone', value: '+7 (900) 123-45-67', type: 'text' },
    { key: 'contact_email', value: 'hello@elencraft.ru', type: 'text' },
    { key: 'contact_address', value: 'г. Москва, ул. Творческая, 15', type: 'text' },
    { key: 'contact_social', value: 'Instagram, VK, Telegram', type: 'text' },
    { key: 'telegram_bot_token', value: '', type: 'secret' },
    { key: 'telegram_chat_id', value: '', type: 'secret' },
    { key: 'email_smtp_host', value: 'smtp.gmail.com', type: 'text' },
    { key: 'email_smtp_port', value: '587', type: 'text' },
    { key: 'email_smtp_user', value: '', type: 'secret' },
    { key: 'email_smtp_pass', value: '', type: 'secret' },
    { key: 'email_from', value: 'noreply@elencraft.ru', type: 'text' },
  ];
  
  settings.forEach(s => {
    db.prepare('INSERT INTO site_settings (setting_key, setting_value, setting_type) VALUES (?, ?, ?)').run(s.key, s.value, s.type);
  });
}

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
