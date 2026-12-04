// @ts-check

/**
 * warehouses.js — Datos de las bodegas del Parque Industrial Portofino.
 *
 * ÚNICA fuente de verdad para metrajes, estados y especificaciones de bodega.
 * Las tarjetas, el panel de ficha, el comparador y el mapa 3D leen de aquí, de
 * modo que un cambio de metraje o de estado se hace en un solo lugar.
 *
 * NUNCA se inventan datos. Todo dato que el cliente aún no ha confirmado se
 * marca con la constante `TBD` (`[POR CONFIRMAR]`), nunca con un valor supuesto.
 * La capa de presentación debe detectar `TBD` y mostrar el marcador en vez del
 * dato, para que nada ficticio llegue al HTML.
 *
 * @module data/warehouses
 */

/**
 * Marcador para datos pendientes de confirmación del cliente.
 * @type {'[POR CONFIRMAR]'}
 */
export const TBD = '[POR CONFIRMAR]';

/**
 * Estado comercial de una bodega.
 * @typedef {'available' | 'occupied' | 'unconfirmed'} WarehouseStatus
 */

/**
 * Una especificación técnica de bodega (etiqueta + valor).
 * El valor puede ser `TBD` mientras el cliente no lo confirme.
 * @typedef {object} WarehouseSpec
 * @property {string} label - Nombre legible de la especificación (p. ej. "Altura libre").
 * @property {string} value - Valor confirmado, o `TBD` si está pendiente.
 */

/**
 * Representa una bodega del parque.
 * @typedef {object} Warehouse
 * @property {string} id - Identificador estable (p. ej. "bodega-03").
 * @property {string} number - Número de bodega para mostrar ("01".."04").
 * @property {string} name - Nombre legible ("Bodega 03").
 * @property {number} areaSquareMeters - Área en metros cuadrados (dato confirmado).
 * @property {WarehouseStatus} status - Estado comercial actual.
 * @property {string[]} features - Características físicas confirmadas (visibles en los renders).
 * @property {WarehouseSpec[]} specs - Especificaciones técnicas (varias pueden ser `TBD`).
 */

/**
 * Características físicas confirmadas, comunes a las bodegas de la Fase 2.
 * Provienen de la memoria de visualización y de los renders (portón con alero,
 * acceso peatonal, estacionamiento al frente, calle de servicio). Son datos
 * confirmados, a diferencia de las especificaciones técnicas (altura, piso,
 * energía…), que siguen pendientes.
 * @returns {string[]} Lista de características confirmadas.
 */
function createConfirmedFeatures() {
  return [
    'Portón de carga con alero',
    'Acceso peatonal independiente',
    'Estacionamiento frente a la bodega',
    'Calle de servicio de doble sentido',
  ];
}

/**
 * Especificaciones técnicas comunes, todas pendientes de confirmación.
 * Se define una sola vez porque hoy aplican por igual a las 4 bodegas; cuando el
 * cliente confirme valores por bodega, se moverán al objeto de cada una.
 * @returns {WarehouseSpec[]} Lista de especificaciones con valores `TBD`.
 */
function createPendingSpecs() {
  return [
    { label: 'Altura libre', value: TBD },
    { label: 'Andenes de carga', value: TBD },
    { label: 'Rampa de acceso', value: TBD },
    { label: 'Resistencia del piso', value: TBD },
    { label: 'Suministro eléctrico', value: TBD },
  ];
}

/**
 * Listado de bodegas de la Fase 2.
 * Metrajes y el estado "Disponible" de la Bodega 03 son datos confirmados
 * (ver docs/BRIEF.md §3). El estado de las bodegas 01, 02 y 04 está sin
 * confirmar, por lo que se marca como 'unconfirmed'.
 * @type {Warehouse[]}
 */
export const warehouses = [
  {
    id: 'bodega-01',
    number: '01',
    name: 'Bodega 01',
    areaSquareMeters: 1146.5,
    status: 'unconfirmed',
    features: createConfirmedFeatures(),
    specs: createPendingSpecs(),
  },
  {
    id: 'bodega-02',
    number: '02',
    name: 'Bodega 02',
    areaSquareMeters: 1146.5,
    status: 'unconfirmed',
    features: createConfirmedFeatures(),
    specs: createPendingSpecs(),
  },
  {
    id: 'bodega-03',
    number: '03',
    name: 'Bodega 03',
    areaSquareMeters: 1146.5,
    status: 'available',
    features: createConfirmedFeatures(),
    specs: createPendingSpecs(),
  },
  {
    id: 'bodega-04',
    number: '04',
    name: 'Bodega 04',
    areaSquareMeters: 1521.0,
    status: 'unconfirmed',
    features: createConfirmedFeatures(),
    specs: createPendingSpecs(),
  },
];

/**
 * Resumen confirmado de la Fase 2.
 * @type {{ phaseLabel: string, warehouseCount: number, totalAreaSquareMeters: number }}
 */
export const phaseTwoSummary = {
  phaseLabel: 'Fase 2',
  warehouseCount: 4,
  totalAreaSquareMeters: 4960.5,
};

/**
 * Busca una bodega por su identificador.
 * @param {string} id - Identificador de la bodega (p. ej. "bodega-03").
 * @returns {Warehouse | undefined} La bodega, o `undefined` si no existe.
 * @example
 * const available = findWarehouseById('bodega-03');
 */
export function findWarehouseById(id) {
  return warehouses.find((warehouse) => warehouse.id === id);
}

/**
 * Indica si un valor de especificación está pendiente de confirmación.
 * @param {string} value - Valor a evaluar.
 * @returns {boolean} `true` si el valor es el marcador `TBD`.
 */
export function isPending(value) {
  return value === TBD;
}
