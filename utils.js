/* ==========================================================================
   utils.js — Funciones puras reutilizables, sin dependencias de otros módulos
   ========================================================================== */

/** Debounce: retrasa la ejecución hasta que el usuario deja de escribir */
function debounce(fn, delay = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Formatea un número como precio en pesos colombianos */
function formatPrice(value) {
  if (!value || value <= 0) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

/** Normaliza texto para comparación de búsqueda (sin tildes, minúsculas) */
function normalize(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Convierte "a;b;c" en ["a","b","c"] limpio */
function splitList(value) {
  if (!value) return [];
  return value
    .toString()
    .split(';')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** LocalStorage helpers con manejo de errores */
const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn('storage.get error', key, e);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('storage.set error', key, e);
    }
  },
};

/** Genera el placeholder de imagen (SVG inline, sin request de red) */
const PLACEHOLDER_IMG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">
      <rect width="300" height="300" fill="#e8e8e8"/>
      <rect x="90" y="90" width="120" height="120" rx="8" fill="#d0d0d0"/>
    </svg>`
  );

/** Escapa texto antes de insertarlo como HTML (previene inyección) */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}
