// @ts-check

/**
 * site-textures.js — Texturas dibujadas por código para el mapa 3D.
 *
 * El detalle del parque (señalización de la vía, bahías de parqueo, pasos de
 * cebra, nervaduras del techo metálico, número de cada bodega) se dibuja en un
 * `<canvas>` y se usa como textura. Así el mapa gana detalle sin descargar ni
 * una sola imagen, y la señalización queda exactamente donde están los portones.
 *
 * Todas las texturas se registran en un `TextureRegistry` para liberarlas junto
 * con el modelo.
 *
 * @module three/site-map-3d/models/site-textures
 */

import * as THREE from 'three';

/** Resolución de las texturas dibujadas, en píxeles por metro. */
const PIXELS_PER_METER = 22;

/** Lado máximo de un canvas, para no exceder el límite de textura del GPU. */
const MAX_CANVAS_SIDE = 4096;

/**
 * Registro de texturas creadas, para liberarlas al desmontar el modelo.
 * @typedef {object} TextureRegistry
 * @property {(texture: THREE.Texture) => THREE.Texture} track - Registra y devuelve la textura.
 * @property {() => void} disposeAll - Libera todas las texturas registradas.
 */

/**
 * Crea un registro de texturas.
 * @returns {TextureRegistry} Registro vacío.
 * @example
 * const registry = createTextureRegistry();
 * const asphalt = createApronTexture(registry, options);
 * registry.disposeAll();
 */
export function createTextureRegistry() {
  /** @type {THREE.Texture[]} */
  const textures = [];
  return {
    track(texture) {
      textures.push(texture);
      return texture;
    },
    disposeAll() {
      textures.forEach((texture) => texture.dispose());
      textures.length = 0;
    },
  };
}

/**
 * Crea un canvas dimensionado en metros y su contexto 2D.
 * @param {number} widthMeters - Ancho en metros.
 * @param {number} heightMeters - Alto en metros.
 * @returns {{ canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, scale: number }}
 *   Canvas, contexto y píxeles por metro realmente aplicados.
 */
function createMeteredCanvas(widthMeters, heightMeters) {
  const longestSide = Math.max(widthMeters, heightMeters);
  const scale = Math.min(PIXELS_PER_METER, MAX_CANVAS_SIDE / longestSide);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthMeters * scale);
  canvas.height = Math.round(heightMeters * scale);
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  context.scale(scale, scale);
  return { canvas, context, scale };
}

/**
 * Convierte un canvas en textura lista para usar.
 * @param {HTMLCanvasElement} canvas - Canvas de origen.
 * @param {TextureRegistry} registry - Registro donde anotarla.
 * @returns {THREE.CanvasTexture} Textura en espacio de color sRGB.
 */
function toTexture(canvas, registry) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Al máximo que permita el equipo: las marcas viales se difuminaban a lo
  // lejos y reaparecían de golpe al acercarse la cámara.
  texture.anisotropy = 16;
  registry.track(texture);
  return /** @type {THREE.CanvasTexture} */ (texture);
}

/**
 * Salpica puntos tenues para que una superficie plana no se vea sintética.
 * @param {CanvasRenderingContext2D} context - Contexto donde dibujar.
 * @param {number} widthMeters - Ancho de la zona.
 * @param {number} heightMeters - Alto de la zona.
 * @param {number} density - Puntos por metro cuadrado.
 * @returns {void}
 */
function speckle(context, widthMeters, heightMeters, density) {
  const total = Math.round(widthMeters * heightMeters * density);
  context.save();
  for (let index = 0; index < total; index += 1) {
    const tone = Math.random() > 0.5 ? 255 : 0;
    context.fillStyle = `rgba(${tone},${tone},${tone},0.05)`;
    context.beginPath();
    context.arc(
      Math.random() * widthMeters,
      Math.random() * heightMeters,
      0.06 + Math.random() * 0.14,
      0,
      Math.PI * 2
    );
    context.fill();
  }
  context.restore();
}

/**
 * Dibuja una pareja de flechas opuestas (señal de doble sentido).
 * @param {CanvasRenderingContext2D} context - Contexto donde dibujar.
 * @param {number} centerX - Centro de la pareja, en metros.
 * @param {number} centerY - Centro de la pareja, en metros.
 * @returns {void}
 */
function drawTwoWayArrows(context, centerX, centerY) {
  const LENGTH = 2.6;
  const HEAD = 0.9;
  const SEPARATION = 1.1;
  context.save();
  context.strokeStyle = '#ffffff';
  context.fillStyle = '#ffffff';
  context.lineWidth = 0.22;
  context.lineCap = 'round';
  [-1, 1].forEach((direction) => {
    const offsetY = centerY + (direction * SEPARATION) / 2;
    const tipX = centerX + (direction * LENGTH) / 2;
    const tailX = centerX - (direction * LENGTH) / 2;
    context.beginPath();
    context.moveTo(tailX, offsetY);
    context.lineTo(tipX, offsetY);
    context.stroke();
    context.beginPath();
    context.moveTo(tipX, offsetY);
    context.lineTo(tipX - direction * HEAD, offsetY - HEAD / 2.4);
    context.lineTo(tipX - direction * HEAD, offsetY + HEAD / 2.4);
    context.closePath();
    context.fill();
  });
  context.restore();
}

/**
 * Dibuja un paso de cebra perpendicular a la fachada.
 * @param {CanvasRenderingContext2D} context - Contexto donde dibujar.
 * @param {number} centerX - Centro del paso, en metros.
 * @param {number} fromY - Borde inicial, en metros.
 * @param {number} toY - Borde final, en metros.
 * @returns {void}
 */
function drawCrosswalk(context, centerX, fromY, toY) {
  const STRIPE = 0.5;
  const GAP = 0.45;
  const WIDTH = 3.4;
  context.save();
  context.fillStyle = 'rgba(255,255,255,0.9)';
  for (let x = centerX - WIDTH / 2; x < centerX + WIDTH / 2; x += STRIPE + GAP) {
    context.fillRect(x, fromY, STRIPE, toY - fromY);
  }
  context.restore();
}

/**
 * Medidas, en metros, de las tres franjas pavimentadas frente a las bodegas.
 * @typedef {object} ApronBands
 * @property {number} walkway - Fondo del andén de concreto pegado a la fachada.
 * @property {number} parking - Fondo de la franja de bahías de parqueo.
 * @property {number} road - Fondo de la vía interna de doble sentido.
 */

/**
 * Crea la textura del pavimento frente a las bodegas: andén con línea amarilla,
 * bahías de parqueo marcadas, pasos de cebra en cada portón y flechas de doble
 * sentido en la vía.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @param {object} options - Configuración del dibujo.
 * @param {number} options.lengthMeters - Largo total del pavimento (eje de la nave).
 * @param {ApronBands} options.bands - Fondo de cada franja.
 * @param {number[]} options.doorOffsets - Centro de cada portón, medido desde el
 *   extremo del pavimento, en metros.
 * @param {number[]} options.moduleEdges - Límites entre bodegas, medidos desde el
 *   extremo del pavimento, en metros.
 * @returns {THREE.CanvasTexture} Textura del pavimento.
 */
export function createApronTexture(registry, options) {
  const { lengthMeters, bands, doorOffsets, moduleEdges } = options;
  const depth = bands.walkway + bands.parking + bands.road;
  const { canvas, context } = createMeteredCanvas(lengthMeters, depth);

  // Andén de concreto claro pegado a la fachada.
  context.fillStyle = '#b9bcbb';
  context.fillRect(0, 0, lengthMeters, bands.walkway);

  // Bahías y vía: asfalto.
  context.fillStyle = '#4b4f52';
  context.fillRect(0, bands.walkway, lengthMeters, depth - bands.walkway);
  speckle(context, lengthMeters, depth, 6);

  // Línea amarilla continua al pie de la fachada.
  context.fillStyle = '#d8a93c';
  context.fillRect(0, bands.walkway - 0.5, lengthMeters, 0.22);

  // Rayado de las bahías de parqueo, cada 3.5 m.
  const parkingTop = bands.walkway;
  const parkingBottom = bands.walkway + bands.parking;
  context.fillStyle = 'rgba(255,255,255,0.78)';
  for (let x = 1.75; x < lengthMeters; x += 3.5) {
    context.fillRect(x, parkingTop + 0.4, 0.16, bands.parking - 0.8);
  }
  context.fillRect(0, parkingBottom - 0.16, lengthMeters, 0.16);

  // Un paso de cebra por portón, del andén al borde de la vía.
  doorOffsets.forEach((offset) => {
    drawCrosswalk(context, offset, parkingTop + 0.3, parkingBottom - 0.3);
  });

  // Límite pintado entre bodegas, sobre el andén.
  context.fillStyle = 'rgba(255,255,255,0.5)';
  moduleEdges.forEach((edge) => {
    context.fillRect(edge - 0.08, 0, 0.16, bands.walkway);
  });

  // Flechas de doble sentido a lo largo de la vía.
  const roadCenter = parkingBottom + bands.road / 2;
  for (let x = 14; x < lengthMeters - 8; x += 26) {
    drawTwoWayArrows(context, x, roadCenter);
  }

  return toTexture(canvas, registry);
}

/**
 * Crea la textura de la autopista: asfalto con raya discontinua central.
 * Se repite a lo largo del eje de la vía.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @param {number} widthMeters - Ancho de la calzada.
 * @returns {THREE.CanvasTexture} Textura repetible.
 */
export function createHighwayTexture(registry, widthMeters) {
  const TILE_LENGTH = 12;
  const { canvas, context } = createMeteredCanvas(widthMeters, TILE_LENGTH);
  context.fillStyle = '#54585b';
  context.fillRect(0, 0, widthMeters, TILE_LENGTH);
  speckle(context, widthMeters, TILE_LENGTH, 8);

  // Bordes continuos y raya discontinua al centro.
  context.fillStyle = 'rgba(255,255,255,0.75)';
  context.fillRect(0.7, 0, 0.18, TILE_LENGTH);
  context.fillRect(widthMeters - 0.88, 0, 0.18, TILE_LENGTH);
  context.fillRect(widthMeters / 2 - 0.09, 1.5, 0.18, TILE_LENGTH - 6);

  const texture = toTexture(canvas, registry);
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Crea la textura del techo metálico: nervaduras finas perpendiculares a la
 * cumbrera, como en los renders del parque.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @returns {THREE.CanvasTexture} Textura repetible en ambos ejes.
 */
export function createRoofRibTexture(registry) {
  const TILE_METERS = 2;
  const { canvas, context } = createMeteredCanvas(TILE_METERS, TILE_METERS);
  context.fillStyle = '#9aa4ae';
  context.fillRect(0, 0, TILE_METERS, TILE_METERS);
  for (let x = 0; x < TILE_METERS; x += 0.5) {
    context.fillStyle = 'rgba(255,255,255,0.28)';
    context.fillRect(x, 0, 0.1, TILE_METERS);
    context.fillStyle = 'rgba(0,0,0,0.16)';
    context.fillRect(x + 0.12, 0, 0.07, TILE_METERS);
  }
  const texture = toTexture(canvas, registry);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Crea la textura de un portón seccional: lamas horizontales.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @returns {THREE.CanvasTexture} Textura del portón.
 */
export function createRollUpDoorTexture(registry) {
  const WIDTH = 4.5;
  const HEIGHT = 4.5;
  const { canvas, context } = createMeteredCanvas(WIDTH, HEIGHT);
  context.fillStyle = '#c9ced2';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y += 0.5) {
    context.fillStyle = 'rgba(0,0,0,0.22)';
    context.fillRect(0, y, WIDTH, 0.07);
    context.fillStyle = 'rgba(255,255,255,0.35)';
    context.fillRect(0, y + 0.1, WIDTH, 0.06);
  }
  return toTexture(canvas, registry);
}

/**
 * Crea la placa con el número de bodega que va pintado en la fachada.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @param {string} numberLabel - Número a mostrar (p. ej. "01").
 * @param {boolean} isAvailable - Si la bodega está disponible (acento ámbar).
 * @returns {THREE.CanvasTexture} Textura de la placa, con fondo transparente.
 */
export function createNumberPlateTexture(registry, numberLabel, isAvailable) {
  const WIDTH = 2.4;
  const HEIGHT = 1.6;
  const { canvas, context } = createMeteredCanvas(WIDTH, HEIGHT);
  context.fillStyle = isAvailable ? '#c8922f' : '#8d9a94';
  context.fillRect(0, HEIGHT - 0.16, WIDTH, 0.14);
  context.fillStyle = '#2f3a36';
  context.font = '1.05px sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillText(numberLabel, 0.08, HEIGHT - 0.42);
  context.fillStyle = 'rgba(47,58,54,0.55)';
  context.font = '0.3px sans-serif';
  context.fillText('BODEGA', 0.1, HEIGHT - 1.26);
  return toTexture(canvas, registry);
}

/** Lado del lienzo de las texturas de suelo, en píxeles. */
const GROUND_CANVAS_SIDE = 2048;

/**
 * Mancha un lienzo con manchas suaves de varios tonos.
 *
 * Un color plano delata al instante que el suelo es un polígono. Las manchas
 * irregulares, al repetirse sobre decenas de metros, leen como césped o como
 * losa envejecida según el tono que se les dé.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo.
 * @param {string[]} tones - Tonos de las manchas, del más extenso al menos.
 * @param {number} blots - Cuántas manchas se pintan por tono.
 * @param {number} maxRadius - Radio máximo de una mancha, en píxeles.
 * @returns {void}
 */
function blotch(context, tones, blots, maxRadius) {
  tones.forEach((tone, toneIndex) => {
    context.fillStyle = tone;
    for (let index = 0; index < blots; index += 1) {
      // Reparto fijo: la textura sale igual en cada carga.
      const seed = index * (toneIndex + 1.37);
      const x = ((Math.sin(seed * 12.9898) + 1) / 2) * GROUND_CANVAS_SIDE;
      const y = ((Math.sin(seed * 78.233) + 1) / 2) * GROUND_CANVAS_SIDE;
      const radius = (0.25 + ((Math.sin(seed * 43.11) + 1) / 2) * 0.75) * maxRadius;
      context.globalAlpha = 0.1 + ((Math.sin(seed * 7.77) + 1) / 2) * 0.22;
      context.beginPath();
      context.ellipse(x, y, radius, radius * 0.7, seed, 0, Math.PI * 2);
      context.fill();
    }
  });
  context.globalAlpha = 1;
}

/**
 * Crea una textura de suelo moteada y repetible.
 * @param {TextureRegistry} registry - Registro de texturas.
 * @param {string} base - Color de fondo.
 * @param {string[]} tones - Tonos de las manchas.
 * @param {number} repeat - Cuántas veces se repite sobre la superficie.
 * @returns {THREE.CanvasTexture} Textura repetible en ambos ejes.
 * @example
 * material.map = createGroundTexture(registry, '#7f9865', ['#6c8653'], 60);
 */
export function createGroundTexture(registry, base, tones, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = GROUND_CANVAS_SIDE;
  canvas.height = GROUND_CANVAS_SIDE;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  context.fillStyle = base;
  context.fillRect(0, 0, GROUND_CANVAS_SIDE, GROUND_CANVAS_SIDE);
  // Tres escalas de mancha. Con solo dos, de cerca el suelo era una papilla de
  // manchones blandos: faltaba el grano fino que el ojo espera a un metro.
  blotch(context, tones, 180, GROUND_CANVAS_SIDE * 0.055);
  blotch(context, tones, 1400, GROUND_CANVAS_SIDE * 0.012);
  blotch(context, tones, 9000, GROUND_CANVAS_SIDE * 0.0022);

  const texture = toTexture(canvas, registry);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}
