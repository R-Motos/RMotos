/* ==========================================================================
   cart.js — Estado del carrito, persistencia en LocalStorage y armado del
   mensaje de WhatsApp.
   ========================================================================== */

const CART_KEY = 'rmotos_cart_v1';
let WHATSAPP_NUMBER = '573007162353'; // valor por defecto; se sobrescribe desde la hoja Config

const cart = {
  items: storage.get(CART_KEY, []),

  save() {
    storage.set(CART_KEY, this.items);
    updateCartBadge();
  },

  add(product) {
    const existing = this.items.find((i) => i.id_producto === product.id_producto);
    if (existing) {
      existing.cantidad += 1;
    } else {
      this.items.push({
        id_producto: product.id_producto,
        codigo: product.codigo,
        nombre: product.nombre,
        precio_venta: product.precio_venta,
        imagen_url: product.imagen_url,
        cantidad: 1,
      });
    }
    this.save();
  },

  increase(id) {
    const item = this.items.find((i) => i.id_producto === id);
    if (item) item.cantidad += 1;
    this.save();
  },

  decrease(id) {
    const item = this.items.find((i) => i.id_producto === id);
    if (item) {
      item.cantidad -= 1;
      if (item.cantidad <= 0) this.remove(id);
    }
    this.save();
  },

  remove(id) {
    this.items = this.items.filter((i) => i.id_producto !== id);
    this.save();
  },

  clear() {
    this.items = [];
    this.save();
  },

  count() {
    return this.items.reduce((sum, i) => sum + i.cantidad, 0);
  },

  total() {
    return this.items.reduce((sum, i) => sum + i.precio_venta * i.cantidad, 0);
  },
};

function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  const count = cart.count();
  badge.textContent = count;
  badge.classList.toggle('is-hidden', count === 0);
}

/** Construye el texto del pedido para enviar por WhatsApp */
function buildWhatsAppMessage() {
  if (cart.items.length === 0) return '';

  const lines = cart.items.map((i, idx) => {
    const subtotal = formatPrice(i.precio_venta * i.cantidad);
    return `${idx + 1}. ${i.nombre} (Cód. ${i.codigo}) x${i.cantidad} — ${formatPrice(i.precio_venta)} c/u — Subtotal: ${subtotal}`;
  });

  const total = formatPrice(cart.total());

  const message = [
    '¡Hola R-MOTOS! Quiero hacer este pedido:',
    '',
    ...lines,
    '',
    `Total: ${total}`,
  ].join('\n');

  return message;
}

function sendCartToWhatsApp() {
  const message = buildWhatsAppMessage();
  if (!message) return;
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}
