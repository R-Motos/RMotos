/* ==========================================================================
   filters.js — Estado y lógica de filtros combinables.
   ========================================================================== */

const filterState = {
  search: '',
  categoria: '',
  subcategoria: '',
  marca: '',
  tipo: '',
  disponible: false,
  orden: '',        // '' | 'precio_asc' | 'precio_desc'
  precioMin: null,
  precioMax: null,
  page: 1,
  pageSize: 20,
};

function resetFilters() {
  filterState.search = '';
  filterState.categoria = '';
  filterState.subcategoria = '';
  filterState.marca = '';
  filterState.tipo = '';
  filterState.disponible = false;
  filterState.orden = '';
  filterState.precioMin = null;
  filterState.precioMax = null;
  filterState.page = 1;
}

function setFilter(key, value) {
  filterState[key] = value;
  filterState.page = 1; // cualquier cambio de filtro reinicia la paginación
}

function toggleCategory(categoryId) {
  filterState.categoria = filterState.categoria === categoryId ? '' : categoryId;
  filterState.subcategoria = '';
  filterState.page = 1;
}

function hasActiveFilters() {
  return !!(filterState.categoria || filterState.subcategoria || filterState.marca || filterState.tipo || filterState.disponible);
}

function countActiveFilters() {
  return [filterState.categoria, filterState.subcategoria, filterState.marca, filterState.tipo, filterState.disponible ? 1 : ''].filter(Boolean).length;
}