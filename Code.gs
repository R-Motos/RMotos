/**
 * Code.gs
 * ----------------------------------------------------------------
 * API REST para el catálogo R-MOTOS. Se publica como Web App
 * (Implementar > Nueva implementación > Aplicación web) y la URL
 * resultante se pega en `API_BASE_URL` dentro de api.js del frontend.
 *
 * Endpoints (todos por GET, vía query params):
 *   ?action=productos&page=1&pageSize=20&search=&categoria=&subcategoria=&marca=&tipo=&disponible=
 *   ?action=categorias
 *   ?action=marcas
 *   ?action=config
 *
 * IMPORTANTE: precio_compra NUNCA se incluye en la respuesta pública.
 * ----------------------------------------------------------------
 */

const SHEET_PRODUCTOS = 'Productos';
const SHEET_CATEGORIAS = 'Categorias';
const SHEET_MARCAS = 'Marcas';
const SHEET_CONFIG = 'Config';

function doGet(e) {
  const params = e.parameter || {};
  const action = params.action || 'productos';

  let data;
  try {
    switch (action) {
      case 'productos':
        data = getProductos_(params);
        break;
      case 'categorias':
        data = getCategorias_();
        break;
      case 'marcas':
        data = getMarcas_();
        break;
      case 'config':
        data = getConfig_();
        break;
      default:
        data = { error: 'Acción no reconocida: ' + action };
    }
  } catch (err) {
    data = { error: err.message };
  }

  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ */
/* Lectura genérica de hoja -> array de objetos, usando la fila 1
   como nombres de campo. Cachea la hoja completa por 5 minutos para
   que la paginación/búsqueda no relea Sheets en cada request repetido. */
/* ------------------------------------------------------------------ */

function leerHojaComoObjetos_(nombreHoja) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'sheet_' + nombreHoja;
  const cached = cache.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombreHoja);
  if (!hoja) return [];

  const values = hoja.getDataRange().getValues();
  const headers = values[0];
  const rows = values.slice(1);

  const objetos = rows
    .filter((row) => row.some((cell) => cell !== '' && cell !== null)) // ignora filas vacías
    .map((row) => {
      const obj = {};
      headers.forEach((h, i) => (obj[h] = row[i]));
      return obj;
    });

  try {
    cache.put(cacheKey, JSON.stringify(objetos), 300); // 5 minutos
  } catch (e) {
    // Si la hoja es muy grande puede exceder el límite de cache (100KB);
    // en ese caso simplemente no se cachea, sin romper la app.
  }

  return objetos;
}

/** Se puede llamar manualmente desde el editor para forzar refresco inmediato */
function limpiarCache() {
  CacheService.getScriptCache().removeAll(['sheet_Productos', 'sheet_Categorias', 'sheet_Marcas', 'sheet_Config']);
}

/* ------------------------------------------------------------------ */
/* Productos: filtro, búsqueda y paginación                            */
/* ------------------------------------------------------------------ */

function getProductos_(params) {
  const page = parseInt(params.page, 10) || 1;
  const pageSize = parseInt(params.pageSize, 10) || 20;
  const search = normalizarTexto_(params.search || '');
  const categoria = params.categoria || '';
  const subcategoria = params.subcategoria || '';
  const marca = params.marca || '';
  const tipo = params.tipo || '';
  const disponible = params.disponible === 'true';

  let productos = leerHojaComoObjetos_(SHEET_PRODUCTOS);

  // Regla de visibilidad obligatoria
  productos = productos.filter((p) => p.activo === true && p.validacion === true);

  if (search) {
    productos = productos.filter((p) => {
      const compat = (p.compatibilidad || '').toString();
      const campos = [p.nombre, p.codigo, p.marca, p.categoria, p.subcategoria, p.palabras_clave, p.etiquetas, compat];
      return campos.some((campo) => normalizarTexto_(campo).indexOf(search) !== -1);
    });
  }
  if (categoria) productos = productos.filter((p) => p.categoria === categoria);
  if (subcategoria) productos = productos.filter((p) => p.subcategoria === subcategoria);
  if (marca) productos = productos.filter((p) => p.marca === marca);
  if (tipo) productos = productos.filter((p) => p.tipo_producto === tipo);
  if (disponible) productos = productos.filter((p) => Number(p.stock) > 0);

  const total = productos.length;
  const start = (page - 1) * pageSize;
  const pageItems = productos.slice(start, start + pageSize).map(limpiarProductoPublico_);

  return { items: pageItems, total, page, pageSize };
}

/** Quita campos internos (precio_compra) y normaliza tipos antes de exponer al frontend */
function limpiarProductoPublico_(p) {
  return {
    id_producto: p.id_producto,
    codigo: p.codigo,
    nombre: p.nombre,
    marca: p.marca,
    categoria: p.categoria,
    subcategoria: p.subcategoria,
    imagen_url: p.imagen_url || '',
    imagenes_adicionales: splitLista_(p.imagenes_adicionales),
    precio_venta: Number(p.precio_venta) || 0,
    precio_anterior: p.precio_anterior ? Number(p.precio_anterior) : null,
    stock: Number(p.stock) || 0,
    tipo_producto: p.tipo_producto || 'original',
    destacado: !!p.destacado,
    nuevo: !!p.nuevo,
    en_promocion: !!p.en_promocion,
    mas_vendido: !!p.mas_vendido,
    unidad_medida: p.unidad_medida || 'unidad',
    fabricante: p.fabricante || '',
    origen: p.origen || '',
    garantia_dias: Number(p.garantia_dias) || 0,
    compatibilidad: splitLista_(p.compatibilidad),
    etiquetas: splitLista_(p.etiquetas),
    slug: p.slug || '',
    // precio_compra deliberadamente omitido: es información interna del negocio
  };
}

function splitLista_(valor) {
  if (!valor) return [];
  return valor.toString().split(';').map((v) => v.trim()).filter(Boolean);
}

function normalizarTexto_(texto) {
  return (texto || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/* ------------------------------------------------------------------ */
/* Categorías, marcas y config                                         */
/* ------------------------------------------------------------------ */

function getCategorias_() {
  const cats = leerHojaComoObjetos_(SHEET_CATEGORIAS);
  return cats
    .sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0))
    .map((c) => ({ id: c.id, nombre: c.nombre, icono: c.icono, categoria_padre: c.categoria_padre || '' }));
}

function getMarcas_() {
  const marcas = leerHojaComoObjetos_(SHEET_MARCAS);
  return marcas.map((m) => ({ id: m.id, nombre: m.nombre, logo_url: m.logo_url || '' }));
}

function getConfig_() {
  const filas = leerHojaComoObjetos_(SHEET_CONFIG);
  const config = {};
  filas.forEach((f) => {
    config[f.clave] = f.valor;
  });
  if (config.whatsapp_mensajes) {
    config.whatsapp_mensajes = splitLista_(config.whatsapp_mensajes);
  }
  return config;
}

/* ------------------------------------------------------------------ */
/* Incrementar contador de vistas (llamar desde el frontend si se quiere
   medir "más vistos" — opcional, requiere doPost o un action extra)     */
/* ------------------------------------------------------------------ */

function incrementarVista_(idProducto) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PRODUCTOS);
  const values = hoja.getDataRange().getValues();
  const headers = values[0];
  const colId = headers.indexOf('id_producto');
  const colVistas = headers.indexOf('vistas_contador');
  if (colId === -1 || colVistas === -1) return;

  for (let i = 1; i < values.length; i++) {
    if (values[i][colId] === idProducto) {
      const row = i + 1;
      const actual = Number(values[i][colVistas]) || 0;
      hoja.getRange(row, colVistas + 1).setValue(actual + 1);
      limpiarCache();
      break;
    }
  }
}
