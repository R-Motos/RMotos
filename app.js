/* ==========================================================================
   app.js — Orquestación general: conecta api.js + filters.js + cart.js +
   components.js con el DOM. Punto de entrada de la aplicación.
   ========================================================================== */

const els = {
  grid: document.getElementById('product-grid'),
  searchInput: document.getElementById('search-input'),
  categoryBar: document.getElementById('category-bar'),
  cartBadge: document.getElementById('cart-badge'),
  cartButton: document.getElementById('cart-button'),
  cartPanel: document.getElementById('cart-panel'),
  cartOverlay: document.getElementById('cart-overlay'),
  cartClose: document.getElementById('cart-close'),
  cartItems: document.getElementById('cart-items'),
  cartTotal: document.getElementById('cart-total'),
  cartCheckout: document.getElementById('cart-checkout'),
  cartClear: document.getElementById('cart-clear'),
  filterAvailable: document.getElementById('filter-available'),
  filterType: document.getElementById('filter-type'),
  resultsCount: document.getElementById('results-count'),
  paginationInfo: document.getElementById('pagination-info'),
  paginationButtons: document.getElementById('pagination-buttons'),
  whatsappMsg: document.getElementById('whatsapp-message'),
};

let currentTotal = 0;

async function init() {
  updateCartBadge();
  renderCategoryBar(await api.getCategorias());
  await loadConfig();
  bindEvents();
  startWhatsAppRotator();
  await loadProducts({ append: false });
}

async function loadConfig() {
  try {
    const config = await api.getConfig();
    if (config.whatsapp_numero) WHATSAPP_NUMBER = config.whatsapp_numero;
    if (Array.isArray(config.whatsapp_mensajes) && config.whatsapp_mensajes.length) {
      WHATSAPP_MESSAGES.length = 0;
      WHATSAPP_MESSAGES.push(...config.whatsapp_mensajes);
    }
    document.querySelectorAll('.whatsapp-fab').forEach((a) => {
      a.setAttribute('onclick', `window.open('https://wa.me/${WHATSAPP_NUMBER}','_blank'); return false;`);
    });
  } catch (err) {
    console.warn('No se pudo cargar config desde Sheets, usando valores por defecto.', err);
  }
}

function bindEvents() {
  els.searchInput.addEventListener(
    'input',
    debounce((e) => {
      setFilter('search', e.target.value);
      loadProducts({ append: false });
    }, 300)
  );

  els.categoryBar.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-category]');
    if (!chip) return;
    toggleCategory(chip.dataset.category);
    renderCategoryBar.lastCats && renderCategoryBar(renderCategoryBar.lastCats);
    loadProducts({ append: false });
  });

  els.grid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add]');
    if (!addBtn) return;
    const product = findProductInLastResults(addBtn.dataset.add);
    if (product) {
      cart.add(product);
      pulseCartIcon();
    }
  });

  els.filterAvailable.addEventListener('change', (e) => {
    setFilter('disponible', e.target.checked);
    loadProducts({ append: false });
  });

  els.filterType.addEventListener('change', (e) => {
    setFilter('tipo', e.target.value);
    loadProducts({ append: false });
  });

  els.cartButton.addEventListener('click', openCart);
  els.cartClose.addEventListener('click', closeCart);
  els.cartOverlay.addEventListener('click', closeCart);

  els.cartItems.addEventListener('click', (e) => {
    const inc = e.target.closest('[data-increase]');
    const dec = e.target.closest('[data-decrease]');
    const rem = e.target.closest('[data-remove]');
    if (inc) cart.increase(inc.dataset.increase);
    if (dec) cart.decrease(dec.dataset.decrease);
    if (rem) cart.remove(rem.dataset.remove);
    renderCart();
  });

  els.cartClear.addEventListener('click', () => {
    if (confirm('¿Vaciar todo el carrito?')) {
      cart.clear();
      renderCart();
    }
  });

  els.cartCheckout.addEventListener('click', sendCartToWhatsApp);

  els.paginationButtons.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;
    const page = Number(btn.dataset.page);
    if (page === filterState.page) return;
    filterState.page = page;
    loadProducts({ append: false });
  });
}

let lastResults = [];

function findProductInLastResults(id) {
  return lastResults.find((p) => p.id_producto === id);
}

async function loadProducts({ append }) {
  els.grid.innerHTML = renderSkeletonCards();

  try {
    const { items, total } = await api.getProductos({ ...filterState });
    lastResults = items;

    els.grid.innerHTML = lastResults.length ? lastResults.map(renderProductCard).join('') : renderEmptyState('No encontramos productos con esos filtros. Escríbenos por WhatsApp, seguro lo conseguimos.');

    els.resultsCount.textContent = `${total} producto${total === 1 ? '' : 's'} encontrado${total === 1 ? '' : 's'}`;
    renderPagination(total);
  } catch (err) {
    console.error(err);
    els.grid.innerHTML = renderEmptyState('Hubo un problema cargando los productos. Intenta de nuevo.');
    els.paginationButtons.innerHTML = '';
    els.paginationInfo.textContent = '';
  }
}

function renderPagination(total) {
  const totalPages = Math.max(1, Math.ceil(total / filterState.pageSize));
  const current = filterState.page;

  els.paginationInfo.textContent = `Página ${current} de ${totalPages}`;

  if (totalPages <= 1) {
    els.paginationButtons.innerHTML = '';
    return;
  }

  const pages = paginationRange(current, totalPages);

  const numberButtons = pages
    .map((p) =>
      p === '...'
        ? `<span class="page-dots">…</span>`
        : `<button class="page-btn ${p === current ? 'active' : ''}" data-page="${p}">${p}</button>`
    )
    .join('');

  els.paginationButtons.innerHTML = `
    <button class="page-btn page-nav" data-page="${current - 1}" ${current === 1 ? 'disabled' : ''} aria-label="Página anterior">←</button>
    ${numberButtons}
    <button class="page-btn page-nav" data-page="${current + 1}" ${current === totalPages ? 'disabled' : ''} aria-label="Página siguiente">→</button>
  `;
}

/** Genera algo como [1, 2, 3, '...', 18] según la página actual */
function paginationRange(current, totalPages) {
  const delta = 1;
  const range = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= current - delta && i <= current + delta)) {
      range.push(i);
    }
  }
  const withDots = [];
  let prev = 0;
  for (const p of range) {
    if (prev && p - prev > 1) withDots.push('...');
    withDots.push(p);
    prev = p;
  }
  return withDots;
}

let catsCache = [];
function renderCategoryBar(cats) {
  catsCache = cats;
  renderCategoryBar.lastCats = cats;
  els.categoryBar.innerHTML = cats.map((c) => renderCategoryChip(c, filterState.categoria === c.id)).join('');
}

function renderCart() {
  els.cartItems.innerHTML = cart.items.length ? cart.items.map(renderCartItem).join('') : renderCartEmptyState();
  els.cartTotal.textContent = formatPrice(cart.total());
  els.cartCheckout.disabled = cart.items.length === 0;
}

function openCart() {
  renderCart();
  els.cartPanel.classList.add('is-open');
  els.cartOverlay.classList.add('is-open');
}

function closeCart() {
  els.cartPanel.classList.remove('is-open');
  els.cartOverlay.classList.remove('is-open');
}

function pulseCartIcon() {
  els.cartButton.classList.remove('pulse');
  void els.cartButton.offsetWidth; // reinicia animación
  els.cartButton.classList.add('pulse');
}

/* Mensajes rotativos junto al botón de WhatsApp */
const WHATSAPP_MESSAGES = [
  '¿No encuentras un producto? Escríbenos.',
  'Tenemos miles de referencias disponibles.',
  'Podemos conseguir cualquier repuesto.',
  '¿Necesitas ayuda? Contáctanos.',
  'Pregunta por productos que aún no aparecen aquí.',
];

function startWhatsAppRotator() {
  let idx = 0;
  els.whatsappMsg.textContent = WHATSAPP_MESSAGES[0];

  setInterval(() => {
    idx = (idx + 1) % WHATSAPP_MESSAGES.length;
    els.whatsappMsg.classList.add('fade-out');
    setTimeout(() => {
      els.whatsappMsg.textContent = WHATSAPP_MESSAGES[idx];
      els.whatsappMsg.classList.remove('fade-out');
    }, 3050);
  }, 8000); 
}

document.addEventListener('DOMContentLoaded', init);