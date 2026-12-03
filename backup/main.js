const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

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

// Filter
const filterBtns = document.querySelectorAll('.filter-btn');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    document.querySelectorAll('.product-card').forEach(card => {
      if (filter === 'all' || card.dataset.category === filter) {
        card.classList.remove('hidden');
      } else {
        card.classList.add('hidden');
      }
    });
  });
});

// Modal
const orderModal = document.getElementById('orderModal');
const modalClose = document.getElementById('modalClose');
const modalProduct = document.getElementById('modalProduct');

document.querySelectorAll('.order-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    modalProduct.textContent = btn.dataset.product;
    orderModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  });
});

modalClose.addEventListener('click', () => {
  orderModal.classList.remove('active');
  document.body.style.overflow = '';
});

orderModal.querySelector('.modal-overlay').addEventListener('click', () => {
  orderModal.classList.remove('active');
  document.body.style.overflow = '';
});

// Order form
document.getElementById('orderForm').addEventListener('submit', (e) => {
  e.preventDefault();
  alert('Спасибо! Ваш заказ принят.');
  e.target.reset();
  orderModal.classList.remove('active');
  document.body.style.overflow = '';
});

// Contact form
document.getElementById('contactForm').addEventListener('submit', (e) => {
  e.preventDefault();
  alert('Спасибо! Мы ответим вам в ближайшее время.');
  e.target.reset();
});

// Reveal on scroll
const revealElements = document.querySelectorAll('.gallery-item, .product-card, .about-grid, .contact-grid');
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
