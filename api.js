/* ==========================================================================
   api.js — Única puerta de entrada a los datos.
   Hoy usa datos de ejemplo (MOCK_PRODUCTS). Cuando el backend de Apps Script
   esté listo, solo hay que cambiar API_BASE_URL y USE_MOCK a false: el resto
   de la app no necesita modificarse.
   ========================================================================== */

const API_BASE_URL = 'https://script.google.com/macros/s/AKfycbzBTVMjQF6kGZrQSidX323PEKKtNadPKnvqo8vW1bNLUUFjo8xNHE1nMicbLXJeTDuy/exec';
const USE_MOCK = false; // cambiar a false cuando el backend esté conectado

const CATEGORIAS = [
  { id: 'repuestos', nombre: 'Repuestos', icono: '⚙️' },
  { id: 'aceites', nombre: 'Aceites', icono: '🛢️' },
  { id: 'lubricantes', nombre: 'Lubricantes', icono: '💧' },
  { id: 'accesorios', nombre: 'Accesorios', icono: '🎒' },
  { id: 'cascos', nombre: 'Cascos', icono: '⛑️' },
  { id: 'candados', nombre: 'Candados', icono: '🔒' },
  { id: 'guantes', nombre: 'Guantes', icono: '🧤' },
  { id: 'herramientas', nombre: 'Herramientas', icono: '🔧' },
  { id: 'llantas', nombre: 'Llantas', icono: '🛞' },
  { id: 'baterias', nombre: 'Baterías', icono: '🔋' },
];

// ---- Datos de ejemplo (borrar cuando USE_MOCK = false) --------------------
const MOCK_PRODUCTS = [
  mk('RM-0001', '7001', 'Aceite Motul 5100 20W50 1L', 'Motul', 'aceites', 'Sintético', 46000, { destacado: true, tipo: 'premium', stock: 40, compat: ['Universal'], palabras: 'aceite motor sintetico' }),
  mk('RM-0002', '7002', 'Pastillas de freno delanteras', 'Galfer', 'repuestos', 'Frenos', 28000, { compat: ['AKT 125', 'Pulsar 200', 'Boxer'], palabras: 'pastillas balatas freno' }),
  mk('RM-0003', '7003', 'Casco integral certificado', 'LS2', 'cascos', 'Integral', 0, { destacado: true, palabras: 'casco proteccion cabeza' }),
  mk('RM-0004', '7004', 'Guantes de cuero reforzado', 'Joe Rocket', 'guantes', 'Racing', 65000, { nuevo: true, palabras: 'guantes proteccion manos' }),
  mk('RM-0005', '7005', 'Candado disco con alarma', 'Xena', 'candados', 'Disco', 89000, { promo: true, anterior: 110000, palabras: 'candado seguridad antirrobo' }),
  mk('RM-0006', '7006', 'Kit de arrastre (cadena+piñones)', 'DID', 'repuestos', 'Transmisión', 150000, { compat: ['Pulsar 200', 'FZ 16'], palabras: 'cadena piñon sprocket transmision' }),
  mk('RM-0007', '7007', 'Batería 12V sellada', 'Yuasa', 'baterias', 'Sellada', 180000, { masVendido: true, compat: ['Universal'], palabras: 'bateria acumulador arranque' }),
  mk('RM-0008', '7008', 'Llanta trasera 90/90-18', 'Pirelli', 'llantas', 'Ruta', 210000, { compat: ['AKT 125', 'Boxer'], palabras: 'llanta neumatico rueda' }),
  mk('RM-0009', '7009', 'Grasa multipropósito 400g', 'Mobil', 'lubricantes', 'Grasa', 15000, { palabras: 'grasa lubricante rodamiento' }),
  mk('RM-0010', '7010', 'Kit de herramientas básico 12pz', 'Bosch', 'herramientas', 'Kit', 95000, { nuevo: true, palabras: 'herramientas kit taller' }),
  mk('RM-0011', '7011', 'Espejos retrovisores universales', 'Genérico', 'accesorios', 'Espejos', 32000, { tipo: 'generico', palabras: 'espejos retrovisores' }),
  mk('RM-0012', '7012', 'Cable de acelerador', 'Genérico', 'repuestos', 'Cables', 12000, { compat: ['AKT 125'], tipo: 'generico', palabras: 'cable acelerador' }),
  mk('RM-0013', '7013', 'Bombillo H4 halógeno', 'Philips', 'repuestos', 'Iluminación', 18000, { palabras: 'bombillo bombilla farol luz' }),
  mk('RM-0014', '7014', 'Filtro de aceite', 'Hiflofiltro', 'repuestos', 'Motor', 22000, { masVendido: true, compat: ['Pulsar 200', 'Universal'], palabras: 'filtro aceite motor' }),
  mk('RM-0015', '7015', 'Aceite Mobil Super 20W50 1L', 'Mobil', 'aceites', 'Mineral', 32000, { promo: true, anterior: 38000, palabras: 'aceite motor mineral' }),
];

function mk(id, codigo, nombre, marca, categoria, subcategoria, precio, extra = {}) {
  return {
    id_producto: id,
    codigo,
    nombre,
    marca,
    categoria,
    subcategoria,
    imagen_url: '',
    precio_venta: precio,
    precio_anterior: extra.anterior || null,
    activo: true,
    validacion: true,
    stock: extra.stock ?? Math.floor(Math.random() * 20) + 1,
    tipo_producto: extra.tipo || 'original',
    destacado: !!extra.destacado,
    nuevo: !!extra.nuevo,
    en_promocion: !!extra.promo,
    mas_vendido: !!extra.masVendido,
    compatibilidad: extra.compat || [],
    palabras_clave: extra.palabras || '',
  };
}
// ---- fin de datos de ejemplo ----------------------------------------------

const api = {
  /**
   * Trae productos paginados desde el backend (o del mock).
   * params: { page, pageSize, search, categoria, subcategoria, marca, tipo, disponible }
   */
  async getProductos(params = {}) {
    if (USE_MOCK) return mockQuery(params);

    const query = new URLSearchParams({ action: 'productos', ...params }).toString();
    const res = await fetch(`${API_BASE_URL}?${query}`);
    if (!res.ok) throw new Error('Error al obtener productos');
    return res.json(); // { items, total, page, pageSize }
  },

  async getCategorias() {
    if (USE_MOCK) return CATEGORIAS;
    const res = await fetch(`${API_BASE_URL}?action=categorias`);
    if (!res.ok) throw new Error('Error al obtener categorías');
    return res.json();
  },

  async getConfig() {
    if (USE_MOCK) return { whatsapp_numero: '573000000000', whatsapp_mensajes: null };
    const res = await fetch(`${API_BASE_URL}?action=config`);
    if (!res.ok) throw new Error('Error al obtener configuración');
    return res.json();
  },
};

function mockQuery({ page = 1, pageSize = 20, search = '', categoria = '', subcategoria = '', marca = '', tipo = '', disponible = false, orden = '', precioMin = null, precioMax = null } = {}) {
  let items = MOCK_PRODUCTS.filter((p) => p.activo && p.validacion);

  if (search) {
    const q = normalize(search);
    items = items.filter((p) =>
      [p.nombre, p.codigo, p.marca, p.categoria, p.subcategoria, p.palabras_clave, ...(p.compatibilidad || [])]
        .some((field) => normalize(field).includes(q))
    );
  }
  if (categoria) items = items.filter((p) => p.categoria === categoria);
  if (subcategoria) items = items.filter((p) => p.subcategoria === subcategoria);
  if (marca) items = items.filter((p) => p.marca === marca);
  if (tipo) items = items.filter((p) => p.tipo_producto === tipo);
  if (disponible) items = items.filter((p) => p.stock > 0);
  if (precioMin != null && precioMin !== '') items = items.filter((p) => p.precio_venta >= Number(precioMin));
  if (precioMax != null && precioMax !== '') items = items.filter((p) => p.precio_venta <= Number(precioMax));

  if (orden === 'precio_asc') items = [...items].sort((a, b) => a.precio_venta - b.precio_venta);
  if (orden === 'precio_desc') items = [...items].sort((a, b) => b.precio_venta - a.precio_venta);

  const total = items.length;
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return Promise.resolve({ items: pageItems, total, page, pageSize });
}