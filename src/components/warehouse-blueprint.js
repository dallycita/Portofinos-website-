// @ts-check

/**
 * warehouse-blueprint.js — Distribución arquitectónica de las cuatro bodegas.
 *
 * Es un calco vectorial del plano axonométrico del cliente: la misma vista
 * diagonal, la misma nave continua de cuatro unidades sobre su plataforma, con
 * los portones, las puertas, las ventanas, los cajones de parqueo y los
 * camiones que se ven en el original. Lo único que cambia es el medio: líneas
 * doradas sobre verde en vez de un render.
 *
 * La geometría no está escrita a mano. Se construye proyectando un modelo de
 * tres dimensiones con `project()`, de modo que cada pieza se declara con sus
 * medidas reales del modelo y la perspectiva nunca se descuadra. Las medidas
 * del modelo se leyeron sobre la imagen de referencia (ver `MODEL`).
 *
 * El dibujo se traza solo: cada grupo lleva `pathLength="1"` y su propio
 * retardo, y el CSS lo descubre con `stroke-dashoffset`. Nada se mide ni se
 * crea durante la animación.
 *
 * @module components/warehouse-blueprint
 */

import { createElement } from '../utils/dom.js';
import { warehouses } from '../data/warehouses.js';
import { warehousePlan } from '../data/site-content.js';
import { formatSquareMeters } from '../utils/format.js';

/** Caja del dibujo. Es la misma proporción del plano de referencia. */
const VIEW_BOX = { width: 1400, height: 840 };

/**
 * Proyección axonométrica: los dos ejes horizontales bajan 30° a cada lado y
 * la vertical se mantiene vertical. Son las pendientes medidas en el original.
 */
const AXIS_SLOPE = 0.5774;

/** Escala de la altura: en isometría, una unidad de alto mide 2/√3 en pantalla. */
const VERTICAL_SCALE = 1.1547;

/** Punto de pantalla donde nace el modelo (esquina trasera izquierda, a ras de suelo). */
const ORIGIN = { x: 85, y: 666 };

/**
 * Medidas del modelo, en unidades de dibujo tomadas del plano de referencia.
 * `bayLength` es el largo de una bodega de 1,146.50 m²; el de la bodega 04 se
 * deduce de su área para que la proporción entre unidades sea la real.
 */
const MODEL = {
  bayLength: 222.33,
  depth: 183,
  wallHeight: 51.1,
  ridgeRise: 19.05,
  apronDepth: 56,
  slabEdge: 17,
};

/** Reparto de la fachada dentro de cada bodega (desplazamiento desde su división). */
const FACADE = {
  dockStart: 6,
  dockEnd: 38,
  dockTop: 0.72,
  windowStart: 62,
  windowEnd: 82,
  windowBottom: 0.53,
  windowTop: 0.78,
  entranceStart: 87,
  entranceEnd: 117,
  entranceTop: 0.95,
  entranceTransom: 0.55,
};

/** Reparto del parqueo frente a la nave. */
const APRON = {
  stallStart: 6,
  stallEnd: 32,
  stallPitch: 48,
  laneNear: 38,
  laneFar: 52,
  arrowPitch: 144,
};

/** Cuántas nervaduras lleva cada faldón de la cubierta. */
const ROOF_RIBS = 4;

/** Identificador de la máscara que descubre las líneas discontinuas. */
const DIVISION_MASK_ID = 'blueprint-division-reveal';

/** Parte visible que debe entrar en cuadro para disparar el trazado. */
const REVEAL_RATIO = 0.3;

/**
 * Proyecta un punto del modelo a coordenadas de pantalla.
 * @param {number} x - Avance a lo largo de la nave (0 en el extremo izquierdo).
 * @param {number} y - Fondo, de la fachada trasera (0) hacia el parqueo.
 * @param {number} z - Altura sobre la plataforma.
 * @returns {[number, number]} Punto en el sistema del `viewBox`.
 * @example
 * project(0, 0, 0); // [85, 666]
 */
function project(x, y, z) {
  return [ORIGIN.x + x + y, ORIGIN.y + (y - x) * AXIS_SLOPE - z * VERTICAL_SCALE];
}

/**
 * Escribe un punto proyectado con un decimal.
 * @param {[number, number]} point - Punto de pantalla.
 * @returns {string} Par "x y" listo para un comando de trazado.
 */
function write(point) {
  return `${point[0].toFixed(1)} ${point[1].toFixed(1)}`;
}

/**
 * Traza un segmento entre dos puntos del modelo.
 * @param {[number, number, number]} from - Punto inicial (x, y, z).
 * @param {[number, number, number]} to - Punto final (x, y, z).
 * @returns {string} Subtrazado "M…L…".
 */
function segment(from, to) {
  return `M${write(project(...from))}L${write(project(...to))}`;
}

/**
 * Traza una polilínea por varios puntos del modelo.
 * @param {Array<[number, number, number]>} points - Puntos en orden.
 * @param {boolean} [closed] - Si se cierra sobre el primero.
 * @returns {string} Subtrazado.
 */
function polyline(points, closed = false) {
  const body = points.map((point) => write(project(...point))).join('L');
  return `M${body}${closed ? 'Z' : ''}`;
}

/**
 * Traza un rectángulo apoyado en la fachada (plano del frente de la nave).
 * @param {number} fromX - Inicio a lo largo de la nave.
 * @param {number} toX - Final a lo largo de la nave.
 * @param {number} fromZ - Altura inferior.
 * @param {number} toZ - Altura superior.
 * @returns {string} Subtrazado cerrado.
 */
function facadeRect(fromX, toX, fromZ, toZ) {
  const depth = MODEL.depth;
  return polyline(
    [
      [fromX, depth, fromZ],
      [toX, depth, fromZ],
      [toX, depth, toZ],
      [fromX, depth, toZ],
    ],
    true
  );
}

/**
 * Traza un rectángulo apoyado en el suelo.
 * @param {number} fromX - Inicio a lo largo de la nave.
 * @param {number} toX - Final a lo largo de la nave.
 * @param {number} fromY - Inicio en fondo.
 * @param {number} toY - Final en fondo.
 * @returns {string} Subtrazado cerrado.
 */
function groundRect(fromX, toX, fromY, toY) {
  return polyline(
    [
      [fromX, fromY, 0],
      [toX, fromY, 0],
      [toX, toY, 0],
      [fromX, toY, 0],
    ],
    true
  );
}

/**
 * Traza las tres caras visibles de una caja (los camiones y sus cajas).
 * @param {{fromX: number, toX: number, fromY: number, toY: number, height: number}} box - Caja.
 * @returns {string} Subtrazado con las tres caras.
 */
function visibleBox({ fromX, toX, fromY, toY, height }) {
  return [
    polyline(
      [
        [fromX, fromY, height],
        [toX, fromY, height],
        [toX, toY, height],
        [fromX, toY, height],
      ],
      true
    ),
    polyline(
      [
        [fromX, toY, height],
        [toX, toY, height],
        [toX, toY, 0],
        [fromX, toY, 0],
      ],
      true
    ),
    polyline(
      [
        [fromX, fromY, height],
        [fromX, toY, height],
        [fromX, toY, 0],
        [fromX, fromY, 0],
      ],
      true
    ),
  ].join('');
}

/**
 * Calcula el largo de cada bodega a partir de su área, tomando como patrón la
 * bodega de referencia: así la 04 sale proporcionalmente más larga sin inventar
 * ninguna medida.
 * @returns {Array<{warehouse: import('../data/warehouses.js').Warehouse, from: number, to: number}>} Tramos.
 */
function measureBays() {
  const reference = warehouses[0].areaSquareMeters;
  let cursor = 0;
  return warehouses.map((warehouse) => {
    const length = (warehouse.areaSquareMeters / reference) * MODEL.bayLength;
    const bay = { warehouse, from: cursor, to: cursor + length };
    cursor += length;
    return bay;
  });
}

/**
 * Dibuja la estructura principal: contorno, cubierta, fachadas y plataforma.
 * @param {number} totalLength - Largo total de la nave.
 * @returns {string} Trazado de la primera etapa.
 */
function buildStructure(totalLength) {
  const { depth, wallHeight, ridgeRise, apronDepth, slabEdge } = MODEL;
  const ridgeHeight = wallHeight + ridgeRise;
  const middle = depth / 2;
  const slabFar = depth + apronDepth;

  return [
    // Cumbrera y aleros, de extremo a extremo.
    segment([0, 0, wallHeight], [totalLength, 0, wallHeight]),
    segment([0, middle, ridgeHeight], [totalLength, middle, ridgeHeight]),
    segment([0, depth, wallHeight], [totalLength, depth, wallHeight]),
    // Base de la fachada.
    segment([0, depth, 0], [totalLength, depth, 0]),
    // Hastial izquierdo, que es la cara que se ve de frente.
    polyline([
      [0, 0, 0],
      [0, 0, wallHeight],
      [0, middle, ridgeHeight],
      [0, depth, wallHeight],
      [0, depth, 0],
    ]),
    // Silueta del extremo derecho.
    polyline([
      [totalLength, 0, wallHeight],
      [totalLength, middle, ridgeHeight],
      [totalLength, depth, wallHeight],
      [totalLength, depth, 0],
    ]),
    // Plataforma: borde del parqueo y su canto.
    polyline([
      [0, depth, 0],
      [0, slabFar, 0],
      [totalLength, slabFar, 0],
      [totalLength, depth, 0],
    ]),
    segment([0, slabFar, -slabEdge], [totalLength, slabFar, -slabEdge]),
    // Canto izquierdo de la plataforma, que asoma bajo el hastial.
    polyline([
      [0, depth, 0],
      [0, depth, -slabEdge],
      [0, slabFar, -slabEdge],
      [0, slabFar, 0],
    ]),
    segment([totalLength, slabFar, 0], [totalLength, slabFar, -slabEdge]),
  ].join('');
}

/**
 * Dibuja la cubierta por dentro: las nervaduras de los dos faldones.
 * @param {number} totalLength - Largo total de la nave.
 * @returns {string} Trazado de las nervaduras.
 */
function buildRoofRibs(totalLength) {
  const { depth, wallHeight, ridgeRise } = MODEL;
  const middle = depth / 2;
  const ribs = [];

  // El faldón que da al parqueo se ve casi de frente y admite sus nervaduras;
  // el de atrás se ve de canto y con una sola basta, como en el original: más
  // líneas ahí comprimirían el dibujo y la cubierta parecería curva.
  for (let index = 1; index <= ROOF_RIBS; index += 1) {
    const ratio = index / (ROOF_RIBS + 1);
    const height = wallHeight + ridgeRise * ratio;
    ribs.push(
      segment(
        [0, depth - middle * ratio, height],
        [totalLength, depth - middle * ratio, height]
      )
    );
  }

  const backHeight = wallHeight + ridgeRise * 0.5;
  ribs.push(
    segment([0, middle * 0.5, backHeight], [totalLength, middle * 0.5, backHeight])
  );

  return ribs.join('');
}

/**
 * Dibuja la fachada de una bodega: portón de andén, ventana y acceso.
 * @param {number} from - Inicio de la bodega a lo largo de la nave.
 * @returns {string} Trazado de los huecos de esa fachada.
 */
function buildFacadeOpenings(from) {
  const { depth, wallHeight } = MODEL;
  const dockTop = wallHeight * FACADE.dockTop;
  const dockFrom = from + FACADE.dockStart;
  const dockTo = from + FACADE.dockEnd;

  const parts = [
    // Portón de andén y el canto de su jamba, que da el fondo del hueco.
    facadeRect(dockFrom, dockTo, 0, dockTop),
    segment([dockFrom, depth, dockTop], [dockFrom, depth - 6, dockTop]),
    segment([dockTo, depth, dockTop], [dockTo, depth - 6, dockTop]),
    segment([dockFrom, depth - 6, dockTop], [dockTo, depth - 6, dockTop]),
    // Lamas del portón.
    segment([dockFrom, depth, dockTop * 0.78], [dockTo, depth, dockTop * 0.78]),
    segment([dockFrom, depth, dockTop * 0.6], [dockTo, depth, dockTop * 0.6]),
    // Ventana alta, con su partelúz.
    facadeRect(
      from + FACADE.windowStart,
      from + FACADE.windowEnd,
      wallHeight * FACADE.windowBottom,
      wallHeight * FACADE.windowTop
    ),
    segment(
      [
        from + (FACADE.windowStart + FACADE.windowEnd) / 2,
        depth,
        wallHeight * FACADE.windowBottom,
      ],
      [
        from + (FACADE.windowStart + FACADE.windowEnd) / 2,
        depth,
        wallHeight * FACADE.windowTop,
      ]
    ),
    // Acceso acristalado, con su dintel y dos montantes.
    facadeRect(
      from + FACADE.entranceStart,
      from + FACADE.entranceEnd,
      0,
      wallHeight * FACADE.entranceTop
    ),
    segment(
      [from + FACADE.entranceStart, depth, wallHeight * FACADE.entranceTransom],
      [from + FACADE.entranceEnd, depth, wallHeight * FACADE.entranceTransom]
    ),
  ];

  const entranceWidth = FACADE.entranceEnd - FACADE.entranceStart;
  for (let index = 1; index <= 2; index += 1) {
    const at = from + FACADE.entranceStart + (entranceWidth * index) / 3;
    parts.push(segment([at, depth, 0], [at, depth, wallHeight * FACADE.entranceTop]));
  }

  return parts.join('');
}

/**
 * Dibuja los cajones de parqueo y el carril de circulación.
 * @param {number} totalLength - Largo total de la nave.
 * @returns {string} Trazado del parqueo.
 */
function buildParking(totalLength) {
  const { depth } = MODEL;
  const near = depth + APRON.stallStart;
  const far = depth + APRON.stallEnd;
  const parts = [segment([0, far, 0], [totalLength, far, 0])];

  for (let at = 0; at <= totalLength + 0.5; at += APRON.stallPitch) {
    parts.push(
      segment([Math.min(at, totalLength), near, 0], [Math.min(at, totalLength), far, 0])
    );
  }

  return parts.join('');
}

/**
 * Dibuja una pareja de flechas de circulación sobre el carril.
 * @param {number} at - Centro de la pareja a lo largo de la nave.
 * @returns {string} Trazado de las dos flechas.
 */
function buildArrowPair(at) {
  const { depth } = MODEL;
  const outbound = depth + APRON.laneNear;
  const inbound = depth + APRON.laneFar;
  const half = 26;
  const head = 9;

  return [
    segment([at - half, outbound, 0], [at + half, outbound, 0]),
    polyline([
      [at + half - head, outbound - head * 0.6, 0],
      [at + half, outbound, 0],
      [at + half - head, outbound + head * 0.6, 0],
    ]),
    segment([at - half, inbound, 0], [at + half, inbound, 0]),
    polyline([
      [at - half + head, inbound - head * 0.6, 0],
      [at - half, inbound, 0],
      [at - half + head, inbound + head * 0.6, 0],
    ]),
  ].join('');
}

/**
 * Dibuja un paso de cebra que cruza el parqueo.
 * @param {number} at - Posición a lo largo de la nave.
 * @returns {string} Trazado del paso.
 */
function buildCrosswalk(at) {
  const { depth, apronDepth } = MODEL;
  const stripes = [];
  const count = 5;
  const span = apronDepth - 8;

  for (let index = 0; index < count; index += 1) {
    const offset = at + index * 6;
    stripes.push(groundRect(offset, offset + 3.4, depth + 4, depth + 4 + span));
  }

  return stripes.join('');
}

/**
 * Dibuja un camión con su caja, de perfil o encajado en un andén.
 * @param {{at: number, docked: boolean}} truck - Posición y si está en el andén.
 * @returns {string} Trazado del camión.
 */
function buildTruck({ at, docked }) {
  const { depth } = MODEL;

  if (!docked) {
    // El que espera en el carril, paralelo a la nave.
    return [
      visibleBox({
        fromX: at,
        toX: at + 30,
        fromY: depth + APRON.laneNear,
        toY: depth + APRON.laneNear + 15,
        height: 24,
      }),
      visibleBox({
        fromX: at + 30,
        toX: at + 44,
        fromY: depth + APRON.laneNear,
        toY: depth + APRON.laneNear + 15,
        height: 17,
      }),
    ].join('');
  }

  return [
    visibleBox({ fromX: at, toX: at + 15, fromY: depth, toY: depth + 32, height: 26 }),
    visibleBox({
      fromX: at,
      toX: at + 15,
      fromY: depth + 32,
      toY: depth + 50,
      height: 18,
    }),
  ].join('');
}

/**
 * Dibuja una división entre bodegas: recorre la parte trasera de la cubierta,
 * cruza los dos faldones, baja por la fachada y termina en la base.
 * @param {number} at - Posición de la división a lo largo de la nave.
 * @returns {string} Trazado de la división.
 */
function buildDivision(at) {
  const { depth, wallHeight, ridgeRise } = MODEL;
  return polyline([
    [at, 0, wallHeight],
    [at, depth / 2, wallHeight + ridgeRise],
    [at, depth, wallHeight],
    [at, depth, 0],
  ]);
}

/**
 * Dibuja las superficies de la bodega destacada: cubierta, fachada y hastial.
 * @param {{from: number, to: number}} bay - Tramo de la bodega destacada.
 * @param {number} totalLength - Largo total de la nave.
 * @returns {string} Grupos de relleno.
 */
function buildHighlight(bay, totalLength) {
  const { depth, wallHeight, ridgeRise } = MODEL;
  const middle = depth / 2;
  const ridgeHeight = wallHeight + ridgeRise;
  const isLast = bay.to >= totalLength - 0.5;

  const backSlope = polyline(
    [
      [bay.from, 0, wallHeight],
      [bay.to, 0, wallHeight],
      [bay.to, middle, ridgeHeight],
      [bay.from, middle, ridgeHeight],
    ],
    true
  );
  const frontSlope = polyline(
    [
      [bay.from, middle, ridgeHeight],
      [bay.to, middle, ridgeHeight],
      [bay.to, depth, wallHeight],
      [bay.from, depth, wallHeight],
    ],
    true
  );
  const facade = polyline(
    [
      [bay.from, depth, 0],
      [bay.to, depth, 0],
      [bay.to, depth, wallHeight],
      [bay.from, depth, wallHeight],
    ],
    true
  );
  const gable = isLast
    ? ''
    : polyline(
        [
          [bay.to, 0, wallHeight],
          [bay.to, middle, ridgeHeight],
          [bay.to, depth, wallHeight],
          [bay.to, depth, 0],
        ],
        true
      );

  return [
    `<path class="blueprint__surface blueprint__surface--roof-back" d="${backSlope}"/>`,
    `<path class="blueprint__surface blueprint__surface--roof-front" d="${frontSlope}"/>`,
    `<path class="blueprint__surface blueprint__surface--facade" d="${facade}"/>`,
    gable
      ? `<path class="blueprint__surface blueprint__surface--gable" d="${gable}"/>`
      : '',
  ].join('');
}

/**
 * Punto de la cubierta donde se engancha la línea indicadora de una bodega.
 * @param {{from: number, to: number}} bay - Tramo de la bodega.
 * @returns {[number, number]} Punto de pantalla.
 */
function anchorOf(bay) {
  const { depth, wallHeight, ridgeRise } = MODEL;
  const at = (bay.from + bay.to) / 2;
  const across = depth * 0.62;
  const height =
    wallHeight + ridgeRise * (1 - Math.abs(across - depth / 2) / (depth / 2));
  return project(at, across, height);
}

/**
 * Sitio de cada rótulo en la composición ancha: el punto donde el filete se
 * encuentra con su línea indicadora. El texto crece hacia arriba y hacia la
 * izquierda, siempre por encima del alero, para no pisar la arquitectura.
 * @type {Array<{x: number, y: number, rule: number}>}
 */
const WIDE_LABEL_SPOTS = [
  { x: 270, y: 490, rule: 150 },
  { x: 470, y: 356, rule: 150 },
  { x: 680, y: 232, rule: 150 },
  { x: 900, y: 126, rule: 196 },
];

/**
 * Sitio de cada rótulo en la composición estrecha (teléfono). Los textos se
 * agrandan y se apilan en el hueco libre sobre la nave; los puntos de enganche
 * en la cubierta no cambian, solo la ubicación del texto y el largo de su línea.
 * @type {Array<{x: number, y: number}>}
 */
const NARROW_LABEL_SPOTS = [
  { x: 545, y: 338 },
  { x: 665, y: 270 },
  { x: 785, y: 200 },
  { x: 895, y: 132 },
];

/** Momento en que empieza a trazarse la primera línea indicadora, en segundos. */
const LEADER_START = 2.1;

/** Separación entre una línea indicadora y la siguiente, en segundos. */
const LEADER_STEP = 0.275;

/**
 * Compone una línea indicadora, su punto de enganche y su rótulo.
 * @param {object} label - Datos de la etiqueta.
 * @param {string} label.title - Nombre de la bodega, en mayúsculas.
 * @param {string} label.area - Área formateada.
 * @param {string} label.availability - Rótulo de disponibilidad, vacío si no la tiene.
 * @param {[number, number]} label.anchor - Punto de la cubierta donde engancha.
 * @param {number} label.index - Orden de entrada, para escalonar el trazado.
 * @param {boolean} label.narrow - Si se compone para pantalla estrecha.
 * @param {{x: number, y: number, rule?: number}} label.spot - Sitio del rótulo.
 * @returns {string} Marcado de la etiqueta.
 */
function buildLabel({ title, area, availability, anchor, index, narrow, spot }) {
  const traceAt = (LEADER_START + index * LEADER_STEP).toFixed(3);
  const fadeAt = (LEADER_START + 0.2 + index * LEADER_STEP).toFixed(3);
  const leader = narrow
    ? `M${spot.x + 10} ${spot.y - 12}L${write(anchor)}`
    : `M${spot.x - (spot.rule ?? 0)} ${spot.y}L${spot.x} ${spot.y}L${write(anchor)}`;

  // En estrecho cada rótulo cabe en una línea: el nombre y, en otro tono, su
  // metraje. Solo la bodega destacada necesita dos, por el rótulo de estado.
  const text = narrow
    ? [
        availability
          ? `<text class="blueprint__label-title" x="${spot.x}" y="${spot.y - 48}">${title}<tspan class="blueprint__label-state"> · ${availability}</tspan></text>`
          : '',
        `<text class="blueprint__label-title" x="${spot.x}" y="${spot.y}">${availability ? '' : `${title}<tspan class="blueprint__label-figure"> · </tspan>`}<tspan class="blueprint__label-figure">${area}</tspan></text>`,
      ]
    : [
        `<text class="blueprint__label-title" x="${spot.x - (spot.rule ?? 0)}" y="${spot.y - (availability ? 92 : 56)}">${title}</text>`,
        availability
          ? `<g class="blueprint__badge"><rect x="${spot.x - (spot.rule ?? 0)}" y="${spot.y - 80}" width="118" height="26" rx="13"/><text x="${spot.x - (spot.rule ?? 0) + 59}" y="${spot.y - 61}">${availability}</text></g>`
          : '',
        `<text class="blueprint__label-area" x="${spot.x - (spot.rule ?? 0)}" y="${spot.y - 22}">${area}</text>`,
      ];

  return [
    `<path class="blueprint__leader" d="${leader}" pathLength="1" style="--trace-at:${traceAt}s"/>`,
    `<circle class="blueprint__anchor" cx="${anchor[0].toFixed(1)}" cy="${anchor[1].toFixed(1)}" r="5" style="--fade-at:${fadeAt}s"/>`,
    `<g class="blueprint__label" style="--fade-at:${fadeAt}s">${text.join('')}</g>`,
  ].join('');
}

/**
 * Compone la capa de etiquetas completa en una de las dos disposiciones.
 * @param {Array<{warehouse: import('../data/warehouses.js').Warehouse, from: number, to: number}>} bays - Tramos.
 * @param {boolean} narrow - Si se compone para pantalla estrecha.
 * @returns {string} Grupo de anotaciones.
 */
function buildAnnotations(bays, narrow) {
  const spots = narrow ? NARROW_LABEL_SPOTS : WIDE_LABEL_SPOTS;
  const labels = bays.map((bay, index) =>
    buildLabel({
      title: bay.warehouse.name.toUpperCase(),
      area: formatSquareMeters(bay.warehouse.areaSquareMeters),
      availability:
        bay.warehouse.id === warehousePlan.highlightedWarehouseId
          ? warehousePlan.availabilityLabel.toUpperCase()
          : '',
      anchor: anchorOf(bay),
      index,
      narrow,
      spot: spots[index],
    })
  );

  return `<g class="blueprint__annotations blueprint__annotations--${narrow ? 'narrow' : 'wide'}">${labels.join('')}</g>`;
}

/**
 * Compone el bloque informativo de la esquina inferior derecha con su leyenda.
 * @param {number} totalArea - Superficie total de las cuatro bodegas.
 * @param {number} count - Cuántas bodegas son.
 * @param {boolean} narrow - Si se compone para pantalla estrecha.
 * @returns {string} Grupo del bloque informativo.
 */
function buildSummary(totalArea, count, narrow) {
  const at = narrow
    ? {
        x: 740,
        title: 622,
        area: 672,
        count: 710,
        dash: 748,
        swatch: 776,
        step: 78,
      }
    : {
        x: 1118,
        title: 638,
        area: 676,
        count: 702,
        dash: 740,
        swatch: 762,
        step: 52,
      };

  return [
    `<g class="blueprint__summary blueprint__summary--${narrow ? 'narrow' : 'wide'}" style="--fade-at:3.1s">`,
    `<text class="blueprint__summary-title" x="${at.x}" y="${at.title}">${warehousePlan.phaseLabel}</text>`,
    `<text class="blueprint__summary-area" x="${at.x}" y="${at.area}">${formatSquareMeters(totalArea)}</text>`,
    `<text class="blueprint__summary-count" x="${at.x}" y="${at.count}">${count} ${warehousePlan.countLabel}</text>`,
    `<path class="blueprint__legend-dash" d="M${at.x} ${at.dash}h${narrow ? 60 : 44}"/>`,
    `<text class="blueprint__legend-text" x="${at.x + at.step}" y="${at.dash + 6}">${warehousePlan.legendDivision}</text>`,
    `<rect class="blueprint__legend-swatch" x="${at.x}" y="${at.swatch}" width="${narrow ? 60 : 44}" height="${narrow ? 22 : 16}"/>`,
    `<text class="blueprint__legend-text" x="${at.x + at.step}" y="${at.swatch + (narrow ? 18 : 13)}">${warehousePlan.legendAvailable}</text>`,
    '</g>',
  ].join('');
}

/**
 * Construye el marcado interior del SVG.
 *
 * Es una función pura: no toca el DOM, para poder comprobarla fuera del
 * navegador superponiéndola sobre la imagen original.
 * @returns {string} Contenido del `<svg>`.
 * @example
 * const svg = `<svg viewBox="0 0 1400 840">${buildBlueprintMarkup()}</svg>`;
 */
export function buildBlueprintMarkup() {
  const bays = measureBays();
  const totalLength = bays[bays.length - 1].to;
  const highlighted = bays.find(
    (bay) => bay.warehouse.id === warehousePlan.highlightedWarehouseId
  );

  const details = [
    ...bays.map((bay) => buildFacadeOpenings(bay.from)),
    buildParking(totalLength),
    buildCrosswalk(bays[1].from + 44),
    buildCrosswalk(bays[3].from + 44),
  ];
  for (let at = APRON.arrowPitch / 2; at < totalLength; at += APRON.arrowPitch) {
    details.push(buildArrowPair(at));
  }
  const vehicles = [
    buildTruck({ at: bays[0].from + 10, docked: false }),
    buildTruck({ at: bays[1].from + FACADE.dockStart + 8, docked: true }),
    buildTruck({ at: bays[3].from + FACADE.dockStart + 8, docked: true }),
  ];

  const divisions = bays.slice(1).map((bay) => buildDivision(bay.from));
  const totalArea = bays.reduce((sum, bay) => sum + bay.warehouse.areaSquareMeters, 0);

  return [
    `<defs><mask id="${DIVISION_MASK_ID}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VIEW_BOX.width}" height="${VIEW_BOX.height}">`,
    `<path class="blueprint__division-reveal" d="${divisions.join('')}" pathLength="1"/>`,
    '</mask></defs>',

    highlighted
      ? `<g class="blueprint__highlight">${buildHighlight(highlighted, totalLength)}</g>`
      : '',

    '<g class="blueprint__trace blueprint__trace--structure" style="--trace-at:0s;--trace-for:1.5s">',
    `<path d="${buildStructure(totalLength)}" pathLength="1"/>`,
    '</g>',

    '<g class="blueprint__trace blueprint__trace--details" style="--trace-at:.55s;--trace-for:1.45s">',
    `<path class="blueprint__hairline" d="${buildRoofRibs(totalLength)}" pathLength="1"/>`,
    `<path class="blueprint__thin" d="${details.join('')}" pathLength="1"/>`,
    `<path d="${vehicles.join('')}" pathLength="1"/>`,
    '</g>',

    `<g class="blueprint__divisions" mask="url(#${DIVISION_MASK_ID})">`,
    `<path d="${divisions.join('')}"/>`,
    '</g>',

    buildAnnotations(bays, false),
    buildAnnotations(bays, true),
    buildSummary(totalArea, bays.length, false),
    buildSummary(totalArea, bays.length, true),
  ].join('');
}

/**
 * Crea la lámina del dibujo arquitectónico, lista para insertar en la página.
 * @returns {HTMLElement} Bloque con el dibujo y su descripción accesible.
 * @example
 * section.append(createWarehouseBlueprint());
 */
export function createWarehouseBlueprint() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'blueprint__drawing');
  svg.setAttribute('viewBox', `0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-labelledby', 'blueprint-title');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<title id="blueprint-title">${warehousePlan.description}</title>${buildBlueprintMarkup()}`;

  const detail = createElement('ul', {
    className: 'visually-hidden',
    children: warehouses.map((warehouse) =>
      createElement('li', {
        text:
          warehouse.id === warehousePlan.highlightedWarehouseId
            ? `${warehouse.name}: ${formatSquareMeters(warehouse.areaSquareMeters)}. ${warehousePlan.availabilityLabel}.`
            : `${warehouse.name}: ${formatSquareMeters(warehouse.areaSquareMeters)}.`,
      })
    ),
  });

  return createElement('div', {
    className: 'blueprint',
    children: [svg, detail],
  });
}

/**
 * Enciende el trazado del dibujo cuando entra en pantalla.
 *
 * Se dibuja una sola vez por visita: al terminar, la lámina se queda fija. Con
 * movimiento reducido nace dibujada y quieta, sin preparar nada.
 * @returns {void}
 * @example
 * setupWarehouseBlueprint();
 */
export function setupWarehouseBlueprint() {
  const plate = document.querySelector('.blueprint');
  if (!(plate instanceof HTMLElement) || typeof IntersectionObserver === 'undefined') {
    return;
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  plate.classList.add('blueprint--prepared');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < REVEAL_RATIO) continue;
        plate.classList.add('blueprint--drawn');
        observer.disconnect();
      }
    },
    { threshold: REVEAL_RATIO }
  );
  observer.observe(plate);
}
