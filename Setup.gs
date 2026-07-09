/**
 * Setup.gs
 * ----------------------------------------------------------------
 * Ejecuta UNA sola vez la función `crearHojasRMOTOS` (menú de arriba:
 * Ejecutar > crearHojasRMOTOS, o botón ▶ con esa función seleccionada)
 * para crear automáticamente todas las hojas con los encabezados
 * correctos. Es seguro volver a ejecutarla: si una hoja ya existe,
 * no la borra ni la duplica.
 * ----------------------------------------------------------------
 */

function crearHojasRMOTOS() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  crearHojaSiNoExiste_(ss, 'Productos', HEADERS_PRODUCTOS, [FILA_EJEMPLO_PRODUCTO]);
  crearHojaSiNoExiste_(ss, 'Categorias', HEADERS_CATEGORIAS, FILAS_EJEMPLO_CATEGORIAS);
  crearHojaSiNoExiste_(ss, 'Marcas', HEADERS_MARCAS, [['MARCA-001', 'Motul', '']]);
  crearHojaSiNoExiste_(ss, 'Config', HEADERS_CONFIG, FILAS_EJEMPLO_CONFIG);
  crearHojaSiNoExiste_(ss, 'Pedidos', HEADERS_PEDIDOS, []);

  SpreadsheetApp.getUi().alert('Listo. Hojas creadas/verificadas: Productos, Categorias, Marcas, Config, Pedidos.');
}

function crearHojaSiNoExiste_(ss, nombre, headers, filasEjemplo) {
  let hoja = ss.getSheetByName(nombre);
  if (hoja) return; // ya existe, no tocar datos existentes

  hoja = ss.insertSheet(nombre);
  hoja.appendRow(headers);
  hoja.setFrozenRows(1);
  hoja.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#D91E27').setFontColor('#FFFFFF');

  if (filasEjemplo && filasEjemplo.length) {
    hoja.getRange(2, 1, filasEjemplo.length, headers.length).setValues(filasEjemplo);
  }
  hoja.autoResizeColumns(1, headers.length);
}

/* ---------------------------------------------------------------
   Definición de encabezados (deben coincidir EXACTO con Code.gs)
   --------------------------------------------------------------- */

const HEADERS_PRODUCTOS = [
  'id_producto', 'codigo', 'nombre', 'marca', 'categoria', 'subcategoria',
  'imagen_url', 'imagenes_adicionales',
  'precio_compra', 'precio_venta', 'precio_anterior',
  'activo', 'validacion',
  'stock', 'tipo_producto',
  'destacado', 'nuevo', 'en_promocion', 'mas_vendido', 'orden',
  'unidad_medida', 'peso_gramos', 'fabricante', 'origen', 'garantia_dias',
  'compatibilidad', 'palabras_clave', 'etiquetas',
  'vistas_contador', 'ventas_contador', 'slug',
  'fecha_creacion', 'fecha_actualizacion',
];

const FILA_EJEMPLO_PRODUCTO = [
  'RM-0001', '7001', 'Aceite Motul 5100 20W50 1L', 'Motul', 'aceites', 'Sintético',
  '', '',
  30000, 46000, '',
  true, true,
  40, 'premium',
  true, false, false, false, 1,
  'litro', 900, 'Motul', 'Francia', 0,
  'Universal', 'aceite motor sintetico', 'destacado',
  0, 0, 'aceite-motul-5100-20w50-1l',
  new Date(), new Date(),
];

const HEADERS_CATEGORIAS = ['id', 'nombre', 'icono', 'orden', 'categoria_padre'];
const FILAS_EJEMPLO_CATEGORIAS = [
  ['repuestos', 'Repuestos', '⚙️', 1, ''],
  ['aceites', 'Aceites', '🛢️', 2, ''],
  ['lubricantes', 'Lubricantes', '💧', 3, ''],
  ['accesorios', 'Accesorios', '🎒', 4, ''],
  ['cascos', 'Cascos', '⛑️', 5, ''],
  ['candados', 'Candados', '🔒', 6, ''],
  ['guantes', 'Guantes', '🧤', 7, ''],
  ['herramientas', 'Herramientas', '🔧', 8, ''],
  ['llantas', 'Llantas', '🛞', 9, ''],
  ['baterias', 'Baterías', '🔋', 10, ''],
];

const HEADERS_MARCAS = ['id', 'nombre', 'logo_url'];

const HEADERS_CONFIG = ['clave', 'valor'];
const FILAS_EJEMPLO_CONFIG = [
  ['whatsapp_numero', '573000000000'],
  ['whatsapp_mensajes', '¿No encuentras un producto? Escríbenos.;Tenemos miles de referencias disponibles.;Podemos conseguir cualquier repuesto.;¿Necesitas ayuda? Contáctanos.;Pregunta por productos que aún no aparecen aquí.'],
];

const HEADERS_PEDIDOS = [
  'id_pedido', 'fecha', 'cliente_nombre', 'cliente_telefono',
  'productos_json', 'total', 'estado', 'notas',
];
