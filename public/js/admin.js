const API = '/api';

// Tab navigation
document.querySelectorAll('.nav-item[data-tab]').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = item.dataset.tab;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    item.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(tab + '-tab').classList.add('active');
    
    // Load data for specific tabs
    if (tab === 'orders') loadOrders();
    if (tab === 'statuses') loadStatuses();
    if (tab === 'settings') {
      loadSettings();
      loadAboutPhoto();
    }
  });
});

// Load products and categories on page load
loadProducts();
loadCategories();
loadProductSelects();

async function loadProducts() {
  try {
    const res = await fetch(`${API}/products`);
    const data = await res.json();
    const container = document.getElementById('products-list');
    
    if (!data.success || data.data.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>Товары не найдены</p></div>';
      return;
    }

    container.innerHTML = data.data.map(product => `
      <div class="product-card-admin">
        <h3>${product.name}</h3>
        <p>${product.description || ''}</p>
        <div class="product-meta">
          <span class="product-price">${product.price}</span>
          ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
        </div>
        <div class="product-photos-info">
          <span class="photo-count" onclick="openProductPhotoManager(${product.id})" title="Нажмите для управления фото">📷 ${(product.image_count || 0)} фото</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-secondary btn-sm" onclick='editProduct(${JSON.stringify(product)})'>✏️ Редактировать</button>
          <button class="btn btn-primary btn-sm" onclick="openProductPhotoManager(${product.id})">🖼️ Фото</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">🗑️ Удалить</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading products:', err);
  }
}

async function loadProductSelects() {
  try {
    const res = await fetch(`${API}/products`);
    const data = await res.json();
    const options = data.data.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    
    document.getElementById('image-product-select').innerHTML = '<option value="">-- Выберите товар --</option>' + options;
    document.getElementById('upload-product-select').innerHTML = options;
  } catch (err) {
    console.error('Error loading product selects:', err);
  }
}

async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories`);
    const data = await res.json();
    
    if (!data.success || data.data.length === 0) {
      return;
    }

    // Update product category select
    const categorySelect = document.getElementById('product-category');
    categorySelect.innerHTML = data.data.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');

    // Render categories list
    const container = document.getElementById('categories-list');
    container.innerHTML = data.data.map(category => `
      <div class="product-card-admin">
        <h3>${category.icon} ${category.name}</h3>
        <p>Адрес: <code>${category.slug}</code></p>
        <div class="product-actions">
          <button class="btn btn-secondary btn-sm" onclick='editCategory(${JSON.stringify(category)})'>✏️ Редактировать</button>
          <button class="btn btn-danger btn-sm" onclick="deleteCategory(${category.id})">🗑️ Удалить</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading categories:', err);
  }
}

// Product Modal
function openProductModal() {
  document.getElementById('product-modal').classList.add('active');
  document.getElementById('modal-title').textContent = 'Добавить товар';
  document.getElementById('product-form').reset();
  document.getElementById('product-id').value = '';
}

function closeProductModal() {
  document.getElementById('product-modal').classList.remove('active');
}

function editProduct(product) {
  openProductModal();
  document.getElementById('modal-title').textContent = 'Редактировать товар';
  document.getElementById('product-id').value = product.id;
  document.getElementById('product-name').value = product.name;
  document.getElementById('product-desc').value = product.description;
  document.getElementById('product-price').value = product.price;
  document.getElementById('product-category').value = product.category_id || 1;
  document.getElementById('product-badge').value = product.badge;
}

async function saveProduct(e) {
  e.preventDefault();
  const id = document.getElementById('product-id').value;
  const data = {
    name: document.getElementById('product-name').value,
    description: document.getElementById('product-desc').value,
    price: document.getElementById('product-price').value,
    category_id: parseInt(document.getElementById('product-category').value),
    badge: document.getElementById('product-badge').value
  };

  try {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API}/products/${id}` : `${API}/products`;
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    
    if (result.success) {
      closeProductModal();
      loadProducts();
      loadProductSelects();
    } else {
      alert('Ошибка: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка сохранения');
  }
}

async function deleteProduct(id) {
  if (!confirm('Вы уверены, что хотите удалить этот товар?')) return;
  
  try {
    const res = await fetch(`${API}/products/${id}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      loadProducts();
      loadProductSelects();
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

// Category Modal
function openCategoryModal() {
  document.getElementById('category-modal').classList.add('active');
  document.getElementById('category-modal-title').textContent = 'Добавить категорию';
  document.getElementById('category-form').reset();
  document.getElementById('category-id').value = '';
}

function closeCategoryModal() {
  document.getElementById('category-modal').classList.remove('active');
}

function editCategory(category) {
  openCategoryModal();
  document.getElementById('category-modal-title').textContent = 'Редактировать категорию';
  document.getElementById('category-id').value = category.id;
  document.getElementById('category-name').value = category.name;
  document.getElementById('category-slug').value = category.slug;
  document.getElementById('category-icon').value = category.icon;
}

async function saveCategory(e) {
  e.preventDefault();
  const id = document.getElementById('category-id').value;
  const data = {
    name: document.getElementById('category-name').value,
    slug: document.getElementById('category-slug').value,
    icon: document.getElementById('category-icon').value
  };

  try {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API}/categories/${id}` : `${API}/categories`;
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    
    if (result.success) {
      closeCategoryModal();
      loadCategories();
    } else {
      alert('Ошибка: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка сохранения');
  }
}

async function deleteCategory(id) {
  if (!confirm('Вы уверены, что хотите удалить эту категорию?')) return;
  
  try {
    const res = await fetch(`${API}/categories/${id}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      loadCategories();
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

// Image Management
async function loadProductImages() {
  const productId = document.getElementById('image-product-select').value;
  const container = document.getElementById('images-list');
  
  if (!productId) {
    container.innerHTML = '<div class="empty-state"><p>Выберите товар для просмотра фотографий</p></div>';
    return;
  }

  try {
    const res = await fetch(`${API}/images/product/${productId}`);
    const data = await res.json();
    
    if (!data.success || data.data.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>Фотографии не найдены</p></div>';
      return;
    }

    container.innerHTML = data.data.map(img => `
      <div class="image-item">
        <img src="/${img.image_path}" alt="Photo">
        ${img.is_main ? '<span class="main-badge">Главное</span>' : ''}
        <div class="image-info">
          <small>${img.image_path.split('/').pop()}</small>
          <div class="image-actions">
            ${!img.is_main ? `<button class="btn btn-primary btn-sm" onclick="setMainImage(${img.id}, ${productId})">⭐ Главное</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="deleteImage(${img.id})">🗑️</button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading images:', err);
  }
}

async function setMainImage(imageId, productId) {
  try {
    const res = await fetch(`${API}/images/${imageId}/set-main`, { method: 'POST' });
    const result = await res.json();
    
    if (result.success) {
      loadProductImages();
    }
  } catch (err) {
    alert('Ошибка');
  }
}

async function deleteImage(id) {
  if (!confirm('Удалить эту фотографию?')) return;
  
  try {
    const res = await fetch(`${API}/images/${id}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      loadProductImages();
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

// Image Upload Modal
function closeImageModal() {
  document.getElementById('image-modal').classList.remove('active');
}

function openUploadForProduct(productId) {
  document.getElementById('upload-product-select').value = productId;
  document.getElementById('image-modal').classList.add('active');
}

// Photo Manager Modal
let currentPhotoManagerProductId = null;
let currentPhotoManagerImages = [];

async function openProductPhotoManager(productId) {
  currentPhotoManagerProductId = productId;
  
  try {
    const res = await fetch(`${API}/images/product/${productId}`);
    const data = await res.json();
    
    if (!data.success || !data.data || data.data.length === 0) {
      currentPhotoManagerImages = [];
    } else {
      currentPhotoManagerImages = data.data;
    }
    
    // Get product name
    const productRes = await fetch(`${API}/products/${productId}`);
    const productData = await productRes.json();
    const productName = productData.success ? productData.data.name : 'Товар';
    
    document.getElementById('photo-manager-product-name').textContent = productName;
    renderPhotoManagerList();
    document.getElementById('photo-manager-modal').classList.add('active');
  } catch (err) {
    console.error('Error loading photos:', err);
    alert('Ошибка загрузки фотографий');
  }
}

function closePhotoManager() {
  document.getElementById('photo-manager-modal').classList.remove('active');
  currentPhotoManagerProductId = null;
  currentPhotoManagerImages = [];
}

function renderPhotoManagerList() {
  const container = document.getElementById('photo-manager-list');
  
  if (!currentPhotoManagerImages || currentPhotoManagerImages.length === 0) {
    container.innerHTML = `
      <div class="photo-manager-empty">
        <p>У этого товара пока нет фотографий</p>
        <button class="btn btn-primary" onclick="openUploadFromManager()">+ Добавить фото</button>
      </div>
    `;
    return;
  }
  
  container.innerHTML = currentPhotoManagerImages.map((img, index) => `
    <div class="photo-manager-item" onclick="openPhotoPreview(${index})">
      <img src="/${img.image_path}" alt="Photo">
      ${img.is_main ? '<span class="main-badge">Главное</span>' : ''}
      <div class="photo-actions">
        ${!img.is_main ? `<button onclick="event.stopPropagation(); setMainImageFromManager(${img.id})">⭐</button>` : ''}
        <button class="delete-btn" onclick="event.stopPropagation(); deleteImageFromManager(${img.id})">🗑️</button>
      </div>
    </div>
  `).join('');
}

function openUploadFromManager() {
  document.getElementById('upload-product-select').value = currentPhotoManagerProductId;
  closePhotoManager();
  setTimeout(() => {
    document.getElementById('image-modal').classList.add('active');
  }, 300);
}

async function setMainImageFromManager(imageId) {
  try {
    const res = await fetch(`${API}/images/${imageId}/set-main`, { method: 'POST' });
    const result = await res.json();
    
    if (result.success) {
      // Refresh the photo list
      const res2 = await fetch(`${API}/images/product/${currentPhotoManagerProductId}`);
      const data = await res2.json();
      currentPhotoManagerImages = data.success ? data.data : [];
      renderPhotoManagerList();
      loadProducts();
    }
  } catch (err) {
    alert('Ошибка');
  }
}

async function deleteImageFromManager(imageId) {
  if (!confirm('Удалить эту фотографию?')) return;
  
  try {
    const res = await fetch(`${API}/images/${imageId}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      // Remove from array
      currentPhotoManagerImages = currentPhotoManagerImages.filter(img => img.id !== imageId);
      renderPhotoManagerList();
      loadProducts();
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

// Photo Preview Modal
let currentPreviewIndex = 0;

function openPhotoPreview(index) {
  currentPreviewIndex = index;
  renderPhotoPreview();
  document.getElementById('photo-preview-modal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closePhotoPreview() {
  document.getElementById('photo-preview-modal').classList.remove('active');
  document.body.style.overflow = '';
}

function renderPhotoPreview() {
  const img = currentPhotoManagerImages[currentPreviewIndex];
  if (!img) return;
  
  document.getElementById('photo-preview-image').src = '/' + img.image_path;
  document.getElementById('photo-preview-counter').textContent = `${currentPreviewIndex + 1} / ${currentPhotoManagerImages.length}`;
}

function prevPhotoPreview() {
  currentPreviewIndex = (currentPreviewIndex - 1 + currentPhotoManagerImages.length) % currentPhotoManagerImages.length;
  renderPhotoPreview();
}

function nextPhotoPreview() {
  currentPreviewIndex = (currentPreviewIndex + 1) % currentPhotoManagerImages.length;
  renderPhotoPreview();
}

async function uploadImages(e) {
  e.preventDefault();
  const productId = document.getElementById('upload-product-select').value;
  const files = document.getElementById('image-files').files;
  
  if (!productId || files.length === 0) {
    alert('Выберите товар и фотографии');
    return;
  }

  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append('images', files[i]);
  }

  try {
    const res = await fetch(`${API}/products/${productId}/images`, {
      method: 'POST',
      body: formData
    });
    const result = await res.json();
    
    if (result.success) {
      closeImageModal();
      loadProductImages();
      loadProducts();
      alert(`Загружено ${result.data.length} фотографий`);
      
      // If photo manager is open, refresh it
      if (currentPhotoManagerProductId === productId) {
        openProductPhotoManager(productId);
      }
    } else {
      alert('Ошибка загрузки: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка загрузки');
  }
}

// Keyboard navigation for photo preview
document.addEventListener('keydown', (e) => {
  const previewModal = document.getElementById('photo-preview-modal');
  if (previewModal && previewModal.classList.contains('active')) {
    if (e.key === 'Escape') {
      closePhotoPreview();
    } else if (e.key === 'ArrowLeft') {
      prevPhotoPreview();
    } else if (e.key === 'ArrowRight') {
      nextPhotoPreview();
    }
  }
});

// Initialize
loadProducts();
loadCategories();
loadProductSelects();

// Orders
async function loadOrders(filter = 'all') {
  try {
    const res = await fetch(`${API}/orders`);
    const data = await res.json();
    
    if (!data.success || data.data.length === 0) {
      document.getElementById('orders-list').innerHTML = '<div class="empty-state"><p>Заказы не найдены</p></div>';
      return;
    }
    
    let orders = data.data;
    if (filter !== 'all') {
      const statusMap = { 'new': 1, 'discussion': 2, 'done': 3 };
      orders = orders.filter(o => o.status_id === statusMap[filter]);
    }
    
    document.getElementById('orders-list').innerHTML = orders.map(order => `
      <div class="order-card">
        <div class="order-header">
          <span class="order-id">Заказ #${order.id}</span>
          <span class="order-status" style="background: ${order.status_color}">${order.status_name}</span>
        </div>
        <div class="order-details">
          <div class="order-detail">
            <strong>Товар:</strong>
            <span>${order.product_name}</span>
          </div>
          <div class="order-detail">
            <strong>Имя:</strong>
            <span>${order.customer_name}</span>
          </div>
          <div class="order-detail">
            <strong>Телефон:</strong>
            <span><a href="tel:${order.customer_phone}">${order.customer_phone}</a></span>
          </div>
          ${order.customer_comment ? `
          <div class="order-detail">
            <strong>Комментарий:</strong>
            <span>${order.customer_comment}</span>
          </div>` : ''}
          <div class="order-detail">
            <strong>Дата:</strong>
            <span>${new Date(order.created_at).toLocaleString('ru-RU')}</span>
          </div>
        </div>
        <div class="order-actions">
          <label>Статус:</label>
          <select onchange="updateOrderStatus(${order.id}, this.value)">
            <option value="">-- Выберите --</option>
          </select>
          <button class="btn btn-danger btn-sm" onclick="deleteOrder(${order.id})">🗑️</button>
        </div>
      </div>
    `).join('');
    
    // Load statuses for dropdowns
    loadStatusesForOrders();
  } catch (err) {
    console.error('Error loading orders:', err);
  }
}

async function loadStatusesForOrders() {
  try {
    const res = await fetch(`${API}/order-statuses`);
    const data = await res.json();
    
    if (!data.success) return;
    
    document.querySelectorAll('.order-actions select').forEach(select => {
      select.innerHTML = '<option value="">-- Выберите --</option>' +
        data.data.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    });
  } catch (err) {
    console.error('Error loading statuses:', err);
  }
}

async function updateOrderStatus(orderId, statusId) {
  if (!statusId) return;
  
  try {
    const res = await fetch(`${API}/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_id: parseInt(statusId) })
    });
    const result = await res.json();
    
    if (result.success) {
      loadOrders();
    } else {
      alert('Ошибка обновления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка обновления');
  }
}

async function deleteOrder(id) {
  if (!confirm('Удалить этот заказ?')) return;
  
  try {
    const res = await fetch(`${API}/orders/${id}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      loadOrders();
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

function filterOrders(filter) {
  document.querySelectorAll('.orders-filters .filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  loadOrders(filter);
}

// Statuses
async function loadStatuses() {
  try {
    const res = await fetch(`${API}/order-statuses`);
    const data = await res.json();
    
    if (!data.success || data.data.length === 0) {
      document.getElementById('statuses-list').innerHTML = '<div class="empty-state"><p>Статусы не найдены</p></div>';
      return;
    }
    
    document.getElementById('statuses-list').innerHTML = data.data.map(status => `
      <div class="status-card">
        <div>
          <span class="status-color" style="background: ${status.color}"></span>
          <strong>${status.name}</strong>
        </div>
        <div class="status-actions">
          <button class="btn btn-secondary btn-sm" onclick='editStatus(${JSON.stringify(status)})'>✏️</button>
          <button class="btn btn-danger btn-sm" onclick="deleteStatus(${status.id})">🗑️</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading statuses:', err);
  }
}

function openStatusModal() {
  document.getElementById('status-modal').classList.add('active');
  document.getElementById('status-modal-title').textContent = 'Добавить статус';
  document.getElementById('status-form').reset();
  document.getElementById('status-id').value = '';
}

function closeStatusModal() {
  document.getElementById('status-modal').classList.remove('active');
}

function editStatus(status) {
  openStatusModal();
  document.getElementById('status-modal-title').textContent = 'Редактировать статус';
  document.getElementById('status-id').value = status.id;
  document.getElementById('status-name').value = status.name;
  document.getElementById('status-color').value = status.color;
}

async function saveStatus(e) {
  e.preventDefault();
  const id = document.getElementById('status-id').value;
  const data = {
    name: document.getElementById('status-name').value,
    color: document.getElementById('status-color').value
  };

  try {
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API}/order-statuses/${id}` : `${API}/order-statuses`;
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    
    if (result.success) {
      closeStatusModal();
      loadStatuses();
    } else {
      alert('Ошибка: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка сохранения');
  }
}

async function deleteStatus(id) {
  if (!confirm('Удалить этот статус?')) return;
  
  try {
    const res = await fetch(`${API}/order-statuses/${id}`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      loadStatuses();
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}

// Settings
async function loadSettings() {
  try {
    const res = await fetch(`${API}/site-settings`);
    const data = await res.json();
    
    if (!data.success) return;
    
    const settings = data.data;
    
    // About settings
    const aboutSettings = settings.filter(s => s.setting_key.startsWith('about_'));
    document.getElementById('about-settings').innerHTML = aboutSettings.map(s => `
      <div class="setting-item">
        <label>${s.setting_key.replace('_', ' ')}</label>
        <input type="text" id="setting-${s.setting_key}" value="${s.setting_value}">
      </div>
    `).join('') + '<button class="btn btn-primary save-settings-btn" onclick="saveSettings()">Сохранить</button>';
    
    // Contact settings
    const contactSettings = settings.filter(s => s.setting_key.startsWith('contact_'));
    document.getElementById('contact-settings').innerHTML = contactSettings.map(s => `
      <div class="setting-item">
        <label>${s.setting_key.replace('_', ' ')}</label>
        <input type="text" id="setting-${s.setting_key}" value="${s.setting_value}">
      </div>
    `).join('') + '<button class="btn btn-primary save-settings-btn" onclick="saveSettings()">Сохранить</button>';
    
    // Notification settings
    const notificationSettings = settings.filter(s => s.setting_key.includes('telegram') || s.setting_key.includes('email'));
    document.getElementById('notification-settings').innerHTML = notificationSettings.map(s => `
      <div class="setting-item">
        <label>${s.setting_key.replace(/_/g, ' ')}</label>
        <input type="${s.setting_type === 'secret' ? 'password' : 'text'}" id="setting-${s.setting_key}" value="${s.setting_value}">
        <small>${s.setting_type === 'secret' ? '⚠️ Секретные данные' : ''}</small>
      </div>
    `).join('') + '<button class="btn btn-primary save-settings-btn" onclick="saveSettings()">Сохранить</button>';
  } catch (err) {
    console.error('Error loading settings:', err);
  }
}

async function saveSettings() {
  const settings = document.querySelectorAll('#about-settings input, #contact-settings input, #notification-settings input');
  
  for (const input of settings) {
    const key = input.id.replace('setting-', '');
    const value = input.value;
    
    try {
      await fetch(`${API}/site-settings/${key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value })
      });
    } catch (err) {
      console.error('Error saving setting:', err);
    }
  }
  
  alert('Настройки сохранены');
}

// Initialize orders, statuses, settings
loadOrders();
loadStatuses();
loadSettings();
loadAboutPhoto();

// About photo
let currentAboutPhoto = '';

async function loadAboutPhoto() {
  try {
    const res = await fetch(`${API}/site-settings`);
    const data = await res.json();
    
    if (!data.success) return;
    
    const settings = data.data;
    const aboutPhoto = settings.find(s => s.setting_key === 'about_photo');
    currentAboutPhoto = aboutPhoto ? aboutPhoto.setting_value : '';
    
    const preview = document.getElementById('about-photo-preview');
    if (preview) {
      if (currentAboutPhoto) {
        preview.innerHTML = `
          <img src="/${currentAboutPhoto}" alt="Фото мастера" class="about-photo-image">
          <p class="photo-hint">Нажмите "Удалить" чтобы убрать фото</p>
        `;
      } else {
        preview.innerHTML = `
          <div class="about-photo-placeholder">
            <span>📷</span>
            <p>Фото мастера не загружено</p>
          </div>
        `;
      }
    }
  } catch (err) {
    console.error('Error loading about photo:', err);
  }
}

async function uploadAboutPhoto(e) {
  e.preventDefault();
  const fileInput = document.getElementById('about-photo-file');
  const file = fileInput.files[0];
  
  if (!file) {
    alert('Выберите фото');
    return;
  }

  const formData = new FormData();
  formData.append('photo', file);

  try {
    const res = await fetch(`${API}/site-settings/about-photo`, {
      method: 'POST',
      body: formData
    });
    const result = await res.json();
    
    if (result.success) {
      currentAboutPhoto = result.data;
      loadAboutPhoto();
      fileInput.value = '';
      alert('Фото загружено');
    } else {
      alert('Ошибка загрузки: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка загрузки');
  }
}

async function deleteAboutPhoto() {
  if (!confirm('Удалить фото мастера?')) return;
  
  try {
    const res = await fetch(`${API}/site-settings/about-photo`, { method: 'DELETE' });
    const result = await res.json();
    
    if (result.success) {
      currentAboutPhoto = '';
      loadAboutPhoto();
      alert('Фото удалено');
    } else {
      alert('Ошибка удаления: ' + result.error);
    }
  } catch (err) {
    alert('Ошибка удаления');
  }
}
