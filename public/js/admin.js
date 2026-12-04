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
