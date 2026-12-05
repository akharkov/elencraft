const API = '/api';

// DOM Elements
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
const catalogGrid = document.getElementById('catalog-grid');
const galleryGrid = document.getElementById('gallery-grid');
const catalogFilters = document.getElementById('catalog-filters');
const catalogTitle = document.getElementById('catalog-title');

// Scroll effect
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// Mobile menu
navToggle.addEventListener('click', () => {
  navToggle.classList.toggle('active');
  navMenu.classList.toggle('active');
});

// Close menu on link click
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    navToggle.classList.remove('active');
    navMenu.classList.remove('active');
  });
});

// Mobile dropdown toggle
const navDropdown = document.querySelector('.nav-dropdown');
if (navDropdown && window.innerWidth <= 768) {
  const dropdownToggle = navDropdown.querySelector('.dropdown-toggle');
  if (dropdownToggle) {
    dropdownToggle.addEventListener('click', (e) => {
      e.preventDefault();
      navDropdown.classList.toggle('active');
    });
  }
}

// Particles
const particlesContainer = document.getElementById('particles');
function createParticles() {
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    p.style.left = Math.random() * 100 + '%';
    p.style.width = p.style.height = (Math.random() * 4 + 2) + 'px';
    p.style.animationDuration = (Math.random() * 10 + 8) + 's';
    p.style.animationDelay = (Math.random() * 10) + 's';
    particlesContainer.appendChild(p);
  }
}
createParticles();

// Load categories from API
async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories`);
    const data = await res.json();
    
    if (!data.success || !data.data || data.data.length === 0) {
      console.error('No categories found');
      return [];
    }

    // Render category filters in catalog section
    if (catalogFilters) {
      catalogFilters.innerHTML = '<button class="filter-btn active" data-category-id="all">Все</button>' +
        data.data.map(cat => `
          <button class="filter-btn" data-category-id="${cat.id}" data-category-name="${cat.name}">${cat.icon} ${cat.name}</button>
        `).join('');

      // Add click handlers for catalog filters
      catalogFilters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          handleCategorySelect(btn.dataset.categoryId, btn.dataset.categoryName);
        });
      });
    }

    // Render categories in navigation dropdown
    const navCategories = document.getElementById('nav-categories');
    if (navCategories) {
      navCategories.innerHTML = '<li><a href="#catalog" class="dropdown-link" data-category-id="all" data-category-name="Все товары">Все товары</a></li>' +
        data.data.map(cat => `
          <li><a href="#catalog" class="dropdown-link" data-category-id="${cat.id}" data-category-name="${cat.name}">${cat.icon} ${cat.name}</a></li>
        `).join('');

      // Add click handlers for dropdown links
      navCategories.querySelectorAll('.dropdown-link').forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const categoryId = link.dataset.categoryId;
          const categoryName = link.dataset.categoryName;
          
          // Scroll to catalog section
          const catalogSection = document.getElementById('catalog');
          if (catalogSection) {
            catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          
          // Handle category selection
          handleCategorySelect(categoryId, categoryName);
          
          // Close mobile menu if open
          navToggle.classList.remove('active');
          navMenu.classList.remove('active');
        });
      });
    }

    return data.data;
  } catch (err) {
    console.error('Error loading categories:', err);
    return [];
  }
}

// Handle category selection
function handleCategorySelect(categoryId, categoryName) {
  // Update catalog title
  if (catalogTitle) {
    catalogTitle.textContent = categoryId === 'all' ? 'Наши изделия' : categoryName;
  }
  
  // Update active state in catalog filters
  if (catalogFilters) {
    catalogFilters.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.categoryId === categoryId);
    });
  }
  
  // Update active state in dropdown
  const navCategories = document.getElementById('nav-categories');
  if (navCategories) {
    navCategories.querySelectorAll('.dropdown-link').forEach(link => {
      link.classList.toggle('active', link.dataset.categoryId === categoryId);
    });
  }
  
  // Load filtered products
  loadProducts(categoryId);
}

// Load products from API
async function loadProducts(categoryId = 'all') {
  try {
    const url = categoryId === 'all' ? `${API}/products` : `${API}/products/category/${categoryId}`;
    const res = await fetch(url);
    const data = await res.json();

    if (!data.success || !data.data || data.data.length === 0) {
      catalogGrid.innerHTML = '<div class="empty-state"><p>Товары не найдены</p></div>';
      return;
    }

    catalogGrid.innerHTML = data.data.map(product => {
      const hasImage = product.main_image && product.main_image !== 'null' && product.main_image !== 'undefined';
      const imgSrc = hasImage ? `/${product.main_image}` : '';
      const showPlaceholder = !hasImage;
      
      return `
      <div class="product-card reveal" data-category-id="${product.category_id}" data-product-id="${product.id}" data-name="${product.name}">
        <div class="product-image" onclick="openProductGallery(${product.id})">
          ${hasImage ? `<img src="${imgSrc}" alt="${product.name}" class="product-img">` : ''}
          <div class="product-placeholder" style="display: ${showPlaceholder ? 'flex' : 'none'};">📷</div>
          ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
          <span class="image-count">${product.image_count || 0}</span>
        </div>
        <div class="product-info">
          <h3 class="product-name">${product.name}</h3>
          <p class="product-desc">${product.description}</p>
          <div class="product-footer">
            <span class="product-price">${product.price}</span>
            <button class="btn btn-primary btn-sm order-btn" data-product="${product.name}">Заказать</button>
          </div>
        </div>
      </div>`;
    }).join('');

    // Re-observe new elements
    initRevealObserver();
    initOrderButtons();
  } catch (err) {
    console.error('Error loading products:', err);
    catalogGrid.innerHTML = '<div class="empty-state"><p>Ошибка загрузки товаров</p></div>';
  }
}

// Load gallery (featured products)
async function loadGallery() {
  try {
    const res = await fetch(`${API}/products/featured`);
    const data = await res.json();

    if (!data.success || !data.data || data.data.length === 0) {
      galleryGrid.innerHTML = '<div class="empty-state"><p>Работы не найдены</p></div>';
      return;
    }

    galleryGrid.innerHTML = data.data.map((product, index) => {
      const hasImage = product.main_image && product.main_image !== 'null' && product.main_image !== 'undefined';
      const imgSrc = hasImage ? `/${product.main_image}` : '';
      const isLarge = index % 3 === 0; // Every 3rd item is large
      
      return `
      <div class="gallery-item ${isLarge ? 'gallery-item-lg' : ''} reveal" onclick="openProductGallery(${product.id})">
        ${hasImage ? `<img src="${imgSrc}" alt="${product.name}" class="gallery-img">` : ''}
        <div class="gallery-placeholder" style="display: ${hasImage ? 'none' : 'flex'};">
          <span class="placeholder-icon">📷</span>
          <span>${product.name}</span>
        </div>
        <div class="gallery-overlay">
          <h4>${product.name}</h4>
          <p>${product.category_name || 'Эпоксидная смола'}</p>
        </div>
      </div>`;
    }).join('');

    // Re-observe new elements
    initRevealObserver();
  } catch (err) {
    console.error('Error loading gallery:', err);
    galleryGrid.innerHTML = '<div class="empty-state"><p>Ошибка загрузки галереи</p></div>';
  }
}

// Gallery Modal
let currentGalleryImages = [];
let currentGalleryIndex = 0;

async function openProductGallery(productId) {
  try {
    const res = await fetch(`${API}/images/product/${productId}`);
    const data = await res.json();
    
    if (!data.success || !data.data || data.data.length === 0) {
      alert('Фотографии не найдены');
      return;
    }
    
    currentGalleryImages = data.data;
    currentGalleryIndex = 0;
    
    const productCard = document.querySelector(`[data-product-id="${productId}"]`);
    document.getElementById('gallery-product-name').textContent = productCard ? productCard.dataset.name : 'Галерея';
    
    renderGalleryImage();
    document.getElementById('galleryModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  } catch (err) {
    console.error('Error loading gallery:', err);
  }
}

function renderGalleryImage() {
  const img = currentGalleryImages[currentGalleryIndex];
  const container = document.getElementById('gallery-modal-images');
  container.innerHTML = `<img src="/${img.image_path}" alt="Product photo">`;
  document.getElementById('gallery-counter').textContent = `${currentGalleryIndex + 1} / ${currentGalleryImages.length}`;
}

function closeGalleryModal() {
  document.getElementById('galleryModal').classList.remove('active');
  document.body.style.overflow = '';
}

function nextGalleryImage() {
  currentGalleryIndex = (currentGalleryIndex + 1) % currentGalleryImages.length;
  renderGalleryImage();
}

function prevGalleryImage() {
  currentGalleryIndex = (currentGalleryIndex - 1 + currentGalleryImages.length) % currentGalleryImages.length;
  renderGalleryImage();
}

// Reveal on scroll
function initRevealObserver() {
  const revealElements = document.querySelectorAll('.gallery-item, .product-card, .about-image, .about-content, .contact-info, .contact-form, .catalog-filters, .catalog-grid');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  revealElements.forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });
}

// Order buttons
function initOrderButtons() {
  document.querySelectorAll('.order-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openOrderModal(btn.dataset.product);
    });
  });
}

// Smooth scroll
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Order Modal
const orderModal = document.getElementById('orderModal');
const modalClose = document.getElementById('modalClose');
const modalProduct = document.getElementById('modalProduct');

function openOrderModal(productName) {
  if (modalProduct) modalProduct.textContent = productName;
  orderModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

window.openOrderModal = openOrderModal;

function closeModal() {
  orderModal.classList.remove('active');
  document.body.style.overflow = '';
}

if (modalClose) modalClose.addEventListener('click', closeModal);
if (orderModal) orderModal.querySelector('.modal-overlay').addEventListener('click', closeModal);

// Order form
const orderForm = document.getElementById('orderForm');
if (orderForm) {
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(orderForm);
    const orderData = {
      product_name: modalProduct.textContent,
      customer_name: formData.get('0'),
      customer_phone: formData.get('1'),
      customer_comment: formData.get('2')
    };
    
    try {
      const res = await fetch(`${API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      const result = await res.json();
      
      if (result.success) {
        alert('Спасибо! Ваш заказ принят. Мы свяжемся с вами в ближайшее время.');
        orderForm.reset();
        closeModal();
      } else {
        alert('Ошибка отправки заказа: ' + result.error);
      }
    } catch (err) {
      alert('Ошибка отправки заказа');
      console.error('Order error:', err);
    }
  });
}

// Contact form
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Спасибо! Мы ответим вам в ближайшее время.');
    e.target.reset();
  });
}

// Initialize: load categories first, then products
async function init() {
  try {
    await loadCategories();
  } catch (err) {
    console.error('Error loading categories:', err);
  }
  
  try {
    loadProducts('all');
  } catch (err) {
    console.error('Error loading products:', err);
  }
  
  try {
    loadGallery();
  } catch (err) {
    console.error('Error loading gallery:', err);
  }
  
  // Show catalog section immediately (don't wait for scroll)
  const catalogFilters = document.getElementById('catalog-filters');
  const catalogGrid = document.getElementById('catalog-grid');
  if (catalogFilters) catalogFilters.classList.add('visible');
  if (catalogGrid) catalogGrid.classList.add('visible');
  
  // Show gallery section immediately
  const galleryGrid = document.getElementById('gallery-grid');
  if (galleryGrid) galleryGrid.classList.add('visible');
  
  // Show about and contact sections immediately (add visible class to reveal elements)
  document.querySelectorAll('.about-image, .about-content, .contact-info, .contact-form').forEach(el => {
    if (el) el.classList.add('visible');
  });
  
  // Set initial active state in dropdown
  const navCategories = document.getElementById('nav-categories');
  if (navCategories) {
    navCategories.querySelectorAll('.dropdown-link').forEach(link => {
      link.classList.toggle('active', link.dataset.categoryId === 'all');
    });
  }
  
  initRevealObserver();
}

init();
