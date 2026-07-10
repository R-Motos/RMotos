/* ==========================================================================
   components.js — Funciones que devuelven HTML (strings) para insertar en el DOM.
   Mantener aquí toda la "plantilla visual" separada de la lógica de negocio.
   ========================================================================== */

function renderProductCard(p) {
  const price = formatPrice(p.precio_venta);
  const hasDiscount = p.precio_anterior && p.precio_anterior > p.precio_venta;
  const badge = p.en_promocion
    ? '<span class="badge badge--promo">Oferta</span>'
    : p.nuevo
    ? '<span class="badge badge--new">Nuevo</span>'
    : p.mas_vendido
    ? '<span class="badge badge--best">Más vendido</span>'
    : '';

  const compat = renderCompatTag(p.compatibilidad);

  return `
    <article class="product-card" data-id="${escapeHTML(p.id_producto)}">
      <div class="product-card__media">
        ${badge}
        <img class="product-card__img" loading="lazy"
             src="${p.imagen_url || PLACEHOLDER_IMG}"
             onerror="this.src='${PLACEHOLDER_IMG}'"
             alt="${escapeHTML(p.nombre)}">
      </div>
      <div class="product-card__body">
        <p class="product-card__brand">${escapeHTML(p.marca)}</p>
        <h3 class="product-card__name">${escapeHTML(p.nombre)}</h3>
        <p class="product-card__code">Cód. ${escapeHTML(p.codigo)}</p>
        ${compat}
        <div class="product-card__price-row">
          ${hasDiscount ? `<span class="product-card__price-old">${formatPrice(p.precio_anterior)}</span>` : ''}
          <span class="product-card__price">${price}</span>
        </div>
        <button class="btn btn--add" data-add="${escapeHTML(p.id_producto)}" aria-label="Agregar ${escapeHTML(p.nombre)} al carrito">
          Agregar
        </button>
      </div>
    </article>
  `;
}

/** Chip discreto "Compatible con: X, Y +N" — solo se muestra si hay datos */
function renderCompatTag(compat) {
  if (!Array.isArray(compat) || compat.length === 0 || (compat.length === 1 && normalize(compat[0]) === 'universal')) {
    return '';
  }
  const shown = compat.slice(0, 2).join(' · ');
  const extra = compat.length > 2 ? ` +${compat.length - 2}` : '';
  return `
    <p class="product-card__compat" title="${escapeHTML(compat.join(', '))}">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M9 17h6l2-7h-4l-1-3H8l3 6"/></svg>
      <span>${escapeHTML(shown)}${extra}</span>
    </p>
  `;
}

function renderCategoryChip(cat, isActive) {
  return `
    <button class="category-chip ${isActive ? 'is-active' : ''}" data-category="${escapeHTML(cat.id)}">
      <span class="category-chip__icon">${cat.icono}</span>
      <span class="category-chip__label">${escapeHTML(cat.nombre)}</span>
    </button>
  `;
}

function renderCartItem(item) {
  const subtotal = formatPrice(item.precio_venta * item.cantidad);
  return `
    <div class="cart-item" data-id="${escapeHTML(item.id_producto)}">
      <img class="cart-item__img" src="${item.imagen_url || PLACEHOLDER_IMG}" alt="${escapeHTML(item.nombre)}">
      <div class="cart-item__info">
        <p class="cart-item__name">${escapeHTML(item.nombre)}</p>
        <p class="cart-item__code">Cód. ${escapeHTML(item.codigo)}</p>
        <div class="cart-item__qty">
          <button class="qty-btn" data-decrease="${escapeHTML(item.id_producto)}" aria-label="Disminuir cantidad">−</button>
          <span class="qty-value">${item.cantidad}</span>
          <button class="qty-btn" data-increase="${escapeHTML(item.id_producto)}" aria-label="Aumentar cantidad">+</button>
        </div>
      </div>
      <div class="cart-item__right">
        <span class="cart-item__subtotal">${subtotal}</span>
        <button class="cart-item__remove" data-remove="${escapeHTML(item.id_producto)}" aria-label="Eliminar producto">🗑</button>
      </div>
    </div>
  `;
}

function renderEmptyState(message) {
  return `<div class="empty-state"><p>${escapeHTML(message)}</p></div>`;
}

function renderCartEmptyState() {
  return `
    <div class="cart-empty">
      <div class="cart-empty__icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
      </div>
      <p class="cart-empty__title">Tu carrito está vacío</p>
      <p class="cart-empty__subtitle">Agrega productos para continuar.</p>
    </div>
  `;
}

function renderSkeletonCards(count = 8) {
  return Array.from({ length: count })
    .map(
      () => `
      <div class="product-card product-card--skeleton">
        <div class="skeleton skeleton--img"></div>
        <div class="skeleton skeleton--line" style="width:60%"></div>
        <div class="skeleton skeleton--line" style="width:90%"></div>
        <div class="skeleton skeleton--line" style="width:40%"></div>
      </div>`
    )
    .join('');
}

/** Lista desplegable de sugerencias mientras el usuario escribe en el buscador */
function renderSearchSuggestions(items) {
  if (!items.length) return '';
  return items
    .map(
      (p) => `
      <button class="search-suggestion" data-suggestion="${escapeHTML(p.nombre)}">
        <img src="${p.imagen_url || PLACEHOLDER_IMG}" alt="" loading="lazy">
        <span class="search-suggestion__text">
          <span class="search-suggestion__name">${escapeHTML(p.nombre)}</span>
          <span class="search-suggestion__meta">${escapeHTML(p.marca)} · Cód. ${escapeHTML(p.codigo)}</span>
        </span>
        <span class="search-suggestion__price">${formatPrice(p.precio_venta)}</span>
      </button>`
    )
    .join('');
}

/* La notificación de "agregado al carrito" usa un único elemento fijo en el
   HTML (#toast) que se muestra/oculta desde app.js — más simple y sin
   condiciones de carrera si el usuario agrega varios productos seguidos. */