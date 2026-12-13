const express = require('express');
const path = require('path');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');

// Logging helper
function log(message, color = '') {
  const timestamp = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  console.log(`${timestamp} ${message}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// Global error handlers
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('SIGINT', () => {
  console.log('\nСервер остановлен');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nСервер остановлен');
  process.exit(0);
});

// Ensure data directory exists before initializing database
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
require('./db/init');

logSuccess('База данных инициализирована');

const app = express();
const PORT = process.env.PORT || 3001;

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const method = req.method;
  const url = req.url;
  
  // Capture the original end method
  const originalEnd = res.end;
  res.end = function(...args) {
    const duration = Date.now() - start;
    const statusColor = res.statusCode >= 500 ? '🔴' : res.statusCode >= 400 ? '🟡' : '🟢';
    log(`${statusColor} ${method} ${url} → ${res.statusCode} (${duration}ms)`);
    originalEnd.apply(res, args);
  };
  
  next();
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Serve admin panel BEFORE static files
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

// Static files - serve both public and root directories
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.static(path.join(__dirname, '..')));

// Ensure upload directories exist
const uploadDirs = ['public/images/products', 'uploads'];
uploadDirs.forEach(dir => {
  const fullPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    logInfo(`Создана директория: ${dir}`);
  } else {
    logInfo(`Директория существует: ${dir}`);
  }
});

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const productId = req.params.productId || 'temp';
    const uploadPath = path.join(__dirname, '..', 'uploads', `product_${productId}`);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed (jpeg, jpg, png, webp)'));
  }
});

// Routes
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/images', require('./routes/images'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/order-statuses', require('./routes/orderStatuses'));
app.use('/api/site-settings', require('./routes/siteSettings'));

// Upload images for a product
app.post('/api/products/:productId/images', upload.array('images', 10), (req, res) => {
  try {
    logInfo(`Загрузка изображений для товара #${req.params.productId}`);
    const { Image } = require('./db/models');
    const productId = req.params.productId;
    
    if (!req.files || req.files.length === 0) {
      logError('Не загружено ни одного файла');
      return res.status(400).json({ success: false, error: 'No images uploaded' });
    }

    // Ensure target directory exists
    const targetDir = path.join(__dirname, '..', 'public', 'images', 'products');
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const results = [];
    req.files.forEach((file, index) => {
      // Generate clean filename
      const ext = path.extname(file.originalname).toLowerCase();
      const cleanName = `product_${productId}_${index}${ext}`;
      const destPath = path.join(targetDir, cleanName);
      
      // Move file from temp to permanent location
      try {
        if (fs.existsSync(file.path)) {
          fs.renameSync(file.path, destPath);
          logInfo(`Файл сохранён: ${cleanName}`);
        } else {
          logError(`Файл не найден во временной папке: ${file.path}`);
        }
      } catch (moveErr) {
        logError(`Ошибка перемещения файла: ${moveErr.message}`);
        // Fallback: copy instead of rename
        try {
          fs.copyFileSync(file.path, destPath);
          fs.unlinkSync(file.path);
          logInfo(`Файл скопирован (fallback): ${cleanName}`);
        } catch (copyErr) {
          logError(`Ошибка копирования: ${copyErr.message}`);
        }
      }
      
      const isMain = index === 0 ? 1 : 0;
      const result = Image.add(productId, `images/products/${cleanName}`, isMain, index);
      results.push({ ...file, databaseId: result.lastInsertRowid, isMain, filename: cleanName });
    });

    logSuccess(`Загружено ${results.length} изображений`);
    res.json({ success: true, data: results });
  } catch (err) {
    logError(`Ошибка загрузки: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n${'='.repeat(50)}`);
  logSuccess('ElenCraft Server запущен');
  console.log(`${'='.repeat(50)}`);
  logInfo(`🌐 Сайт:      http://localhost:${PORT}`);
  logInfo(`🔧 Админка:   http://localhost:${PORT}/admin`);
  logInfo(`📡 API:       http://localhost:${PORT}/api/products`);
  logInfo(`💾 БД:        ${dataDir}/elen.db`);
  console.log(`${'='.repeat(50)}\n`);
  logInfo('Сервер работает. Остановите нажатием Ctrl+C');
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logError(`Порт ${PORT} уже занят!`);
    process.exit(1);
  }
  logError(`Ошибка сервера: ${err.message}`);
  process.exit(1);
});

module.exports = app;
