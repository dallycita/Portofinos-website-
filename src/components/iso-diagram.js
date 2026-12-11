// @ts-check

/**
 * iso-diagram.js — Diagrama isométrico de la nave, con marcadores.
 *
 * Dibuja en SVG, a línea fina, el conjunto que el visitante ya vio en el mapa
 * 3D: el terreno acotado con trazo discontinuo, la plataforma y la nave de
 * cuatro módulos con su cumbrera. Sobre el patio se colocan tantos marcadores
 * circulares como pasos tenga la lista que acompaña al diagrama; uno de ellos
 * va resaltado.
 *
 * El dibujo es decorativo (`aria-hidden`): la información y el manejo con
 * teclado viven en la lista de pasos. Los marcadores se pueden pulsar con el
 * ratón como atajo, nada más.
 *
 * @module components/iso-diagram
 */

/** Medio ancho de una unidad de la retícula isométrica, en unidades de SVG. */
const UNIT_X = 58;

/** Medio alto de una unidad de la retícula isométrica, en unidades de SVG. */
const UNIT_Y = 29;

/** Alto de una unidad vertical, en unidades de SVG. */
const UNIT_Z = 46;

/** Origen del dibujo dentro del lienzo. */
const ORIGIN = { x: 290, y: 250 };

/** Ancho y alto del lienzo del diagrama. */
const CANVAS = { width: 580, height: 460 };

/** Módulos de la nave: tantos como bodegas tiene la Fase 2. */
const MODULES = 4;

/** Fondo de la nave en la retícula (profundidad en unidades). */
const NAVE_DEPTH = 1.5;

/** Alto del muro y de la cumbrera, en unidades. */
const WALL = 0.95;

/** Alto de la cumbrera, en unidades. */
const RIDGE = 1.5;

/** Holgura del terreno acotado alrededor de la nave, en unidades. */
const PLOT_MARGIN = 1.05;

/**
 * Profundidad a la que se alinean los marcadores: sobre el patio, por delante
 * de la nave, que es el costado que mira al observador.
 */
const MARKER_DEPTH = NAVE_DEPTH + 0.95;

/** Espacio de nombres de SVG. */
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Proyecta un punto de la retícula isométrica al lienzo.
 * @param {number} x - Avance a lo largo de la nave, en unidades.
 * @param {number} z - Avance en profundidad, en unidades.
 * @param {number} [height=0] - Altura sobre el suelo, en unidades.
 * @returns {[number, number]} Coordenadas en el lienzo.
 */
function project(x, z, height = 0) {
  const centeredX = x - MODULES / 2;
  const centeredZ = z - NAVE_DEPTH / 2;
  return [
    ORIGIN.x + (centeredX - centeredZ) * UNIT_X,
    ORIGIN.y + (centeredX + centeredZ) * UNIT_Y - height * UNIT_Z,
  ];
}

/**
 * Convierte una lista de puntos de la retícula en el atributo `points`.
 * @param {Array<[number, number, number]>} points - Puntos (x, z, alto).
 * @returns {string} Atributo listo para `<polygon>` o `<polyline>`.
 */
function toPoints(points) {
  return points.map(([x, z, height]) => project(x, z, height).join(',')).join(' ');
}

/**
 * Crea un elemento SVG con sus atributos.
 * @param {string} tag - Nombre de la etiqueta.
 * @param {Record<string, string>} attrs - Atributos a poner.
 * @returns {SVGElement} Elemento creado.
 */
function svg(tag, attrs) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, value);
  }
  return element;
}

/**
 * Dibuja el terreno acotado, en trazo discontinuo.
 * @returns {SVGElement} Polígono del terreno.
 */
function createPlot() {
  return svg('polygon', {
    class: 'iso-diagram__plot',
    points: toPoints([
      [-PLOT_MARGIN, -PLOT_MARGIN, 0],
      [MODULES + PLOT_MARGIN, -PLOT_MARGIN, 0],
      [MODULES + PLOT_MARGIN, NAVE_DEPTH + PLOT_MARGIN, 0],
      [-PLOT_MARGIN, NAVE_DEPTH + PLOT_MARGIN, 0],
    ]),
  });
}

/**
 * Dibuja la plataforma sobre la que se asienta la nave.
 * @returns {SVGElement} Polígono de la plataforma.
 */
function createApron() {
  return svg('polygon', {
    class: 'iso-diagram__apron',
    points: toPoints([
      [-0.35, -0.3, 0],
      [MODULES + 0.35, -0.3, 0],
      [MODULES + 0.35, MARKER_DEPTH + 0.5, 0],
      [-0.35, MARKER_DEPTH + 0.5, 0],
    ]),
  });
}

/**
 * Dibuja el volumen de la nave: frente, testero, faldones y cumbrera.
 * @returns {SVGElement[]} Piezas del volumen, en orden de dibujo.
 */
function createNave() {
  const front = svg('polygon', {
    class: 'iso-diagram__face',
    points: toPoints([
      [0, 0, 0],
      [MODULES, 0, 0],
      [MODULES, 0, WALL],
      [0, 0, WALL],
    ]),
  });

  const gable = svg('polygon', {
    class: 'iso-diagram__face',
    points: toPoints([
      [MODULES, 0, 0],
      [MODULES, NAVE_DEPTH, 0],
      [MODULES, NAVE_DEPTH, WALL],
      [MODULES, NAVE_DEPTH / 2, RIDGE],
      [MODULES, 0, WALL],
    ]),
  });

  const backSlope = svg('polygon', {
    class: 'iso-diagram__roof iso-diagram__roof--back',
    points: toPoints([
      [0, NAVE_DEPTH, WALL],
      [MODULES, NAVE_DEPTH, WALL],
      [MODULES, NAVE_DEPTH / 2, RIDGE],
      [0, NAVE_DEPTH / 2, RIDGE],
    ]),
  });

  const roof = svg('polygon', {
    class: 'iso-diagram__roof',
    points: toPoints([
      [0, 0, WALL],
      [MODULES, 0, WALL],
      [MODULES, NAVE_DEPTH / 2, RIDGE],
      [0, NAVE_DEPTH / 2, RIDGE],
    ]),
  });

  const ridge = svg('polyline', {
    class: 'iso-diagram__edge',
    points: toPoints([
      [0, NAVE_DEPTH / 2, RIDGE],
      [MODULES, NAVE_DEPTH / 2, RIDGE],
    ]),
  });

  /** @type {SVGElement[]} */
  const divisions = [];
  for (let index = 1; index < MODULES; index += 1) {
    divisions.push(
      svg('polyline', {
        class: 'iso-diagram__edge iso-diagram__edge--soft',
        points: toPoints([
          [index, 0, 0],
          [index, 0, WALL],
        ]),
      })
    );
  }

  return [backSlope, front, gable, roof, ridge, ...divisions];
}

/**
 * Dibuja un marcador circular sobre el patio.
 * @param {number} index - Posición del paso (0..n-1).
 * @param {number} total - Cuántos pasos hay.
 * @returns {SVGElement} Grupo del marcador.
 */
function createMarker(index, total) {
  const step = MODULES / (total + 1);
  const [x, y] = project(step * (index + 1), MARKER_DEPTH);
  const group = svg('g', {
    class: 'iso-diagram__marker',
    'data-step-marker': String(index),
    transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})`,
  });
  group.append(
    svg('circle', { class: 'iso-diagram__marker-ring', r: '15' }),
    svg('circle', { class: 'iso-diagram__marker-dot', r: '4.5' })
  );
  return group;
}

/**
 * Crea el diagrama isométrico con un marcador por paso.
 * @param {number} stepCount - Cuántos pasos acompañan al diagrama.
 * @returns {SVGElement} Lienzo del diagrama.
 * @example
 * const diagrama = createIsoDiagram(idealProfiles.length);
 */
export function createIsoDiagram(stepCount) {
  const canvas = svg('svg', {
    class: 'iso-diagram',
    viewBox: `0 0 ${CANVAS.width} ${CANVAS.height}`,
    role: 'presentation',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  canvas.append(createPlot(), createApron(), ...createNave());
  for (let index = 0; index < stepCount; index += 1) {
    canvas.append(createMarker(index, stepCount));
  }
  return canvas;
}
