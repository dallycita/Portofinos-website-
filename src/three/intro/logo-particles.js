// @ts-check

/**
 * logo-particles.js — Nube de partículas doradas que construye el logo.
 *
 * Muestrea la silueta del logo (un WebP con transparencia) y siembra una
 * partícula por cada punto opaco. Cada una nace dispersa en el espacio y viaja
 * hasta su sitio dentro del logo, con un retardo propio para que la figura se
 * arme de forma orgánica y no de golpe.
 *
 * Todo el movimiento ocurre en la GPU: el módulo solo mueve tres uniformes
 * (`uProgress`, `uShine`, `uDisperse`), así que la secuencia completa cuesta una
 * sola llamada de dibujo y se mantiene fluida también en teléfonos.
 *
 * La cámara es ortográfica y trabaja en píxeles CSS: una unidad del mundo es un
 * píxel de la pantalla. Así el logo de partículas cae exactamente sobre el
 * mismo rectángulo que ocupa la imagen nítida del logo en el DOM, y el relevo
 * entre una y otra no se nota.
 *
 * @module three/intro/logo-particles
 */

import * as THREE from 'three';

/** Ruta de la silueta del logo que se muestrea. */
const LOGO_SOURCE = '/images/logo-portofino.webp';

/** Lado del lienzo de muestreo, en píxeles. Más alto = silueta más fiel. */
const SAMPLE_WIDTH = 900;

/** Opacidad mínima para considerar que un píxel es parte del logo. */
const ALPHA_THRESHOLD = 0.35;

/** Dorado metálico de la identidad. */
const GOLD = new THREE.Color('#c6a66a');

/** Dorado champán, para las partículas más claras. */
const CHAMPAGNE = new THREE.Color('#e5d0a3');

/** Radio de la nube inicial, como múltiplo del ancho del logo. */
const SCATTER_RADIUS = 0.52;

/** Profundidad de la nube inicial, en píxeles. */
const SCATTER_DEPTH = 300;

/** Amplitud del flotar orgánico antes de asentarse, en píxeles. */
const DRIFT_AMPLITUDE = 26;

/** Cuánto se separan las partículas al dispersarse al final, en píxeles. */
const DISPERSE_SPREAD = 520;

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aDrift;
  attribute float aDelay;
  attribute float aSize;
  attribute float aTone;

  uniform float uProgress;
  uniform float uDisperse;
  uniform float uAppear;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHalfWidth;

  varying float vTone;
  varying float vAlpha;
  varying float vX;

  void main() {
    // Cada partícula arranca en su propio momento: la figura se arma por zonas.
    float span = max(1.0 - aDelay, 0.0001);
    float t = clamp((uProgress - aDelay) / span, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - t, 3.0);

    vec3 settled = mix(aStart, position, eased);

    // Flotar orgánico: fuerte mientras viaja, nulo cuando ya llegó a su sitio.
    float floatAmount = (1.0 - eased) * ${DRIFT_AMPLITUDE.toFixed(1)};
    settled += aDrift * sin(uTime * 1.4 + aDelay * 28.0) * floatAmount;

    // Dispersión final: cada partícula se va por donde vino.
    settled += normalize(aStart) * uDisperse * ${DISPERSE_SPREAD.toFixed(1)};

    vec4 viewPosition = modelViewMatrix * vec4(settled, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.15 * eased);

    vTone = aTone;
    // La partícula se ve desde que nace: primero como polvo en suspensión y,
    // a medida que llega a su sitio, con todo su brillo.
    float presence = mix(0.42, 1.0, smoothstep(0.0, 0.4, t));
    vAlpha = presence * uAppear * (1.0 - uDisperse);
    vX = position.x / uHalfWidth;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform vec3 uGold;
  uniform vec3 uChampagne;
  uniform float uShine;
  uniform float uOpacity;

  varying float vTone;
  varying float vAlpha;
  varying float vX;

  void main() {
    // Punto redondo de borde suave: nada de cuadrados duros.
    vec2 offset = gl_PointCoord - vec2(0.5);
    float distance = length(offset);
    float mask = 1.0 - smoothstep(0.35, 0.5, distance);
    if (mask <= 0.0) {
      discard;
    }

    vec3 color = mix(uGold, uChampagne, vTone);

    // Reflejo que recorre el logo de izquierda a derecha.
    float shine = 1.0 - smoothstep(0.0, 0.28, abs(vX - uShine));
    color = mix(color, vec3(1.0), shine * 0.55);

    gl_FragColor = vec4(color, mask * vAlpha * uOpacity);
  }
`;

/**
 * Controlador de la nube de partículas del logo.
 * @typedef {object} LogoParticles
 * @property {THREE.Points} object - Malla de puntos, lista para añadir a la escena.
 * @property {Record<string, THREE.IUniform>} uniforms - Uniformes que mueve la secuencia.
 * @property {number} logoWidth - Ancho del logo en píxeles, tal como se dibuja.
 * @property {number} logoHeight - Alto del logo en píxeles.
 * @property {() => void} dispose - Libera geometría y material.
 */

/**
 * Sortea un número con reparto de campana, aproximadamente entre -1 y 1.
 *
 * Sumar varios azares uniformes concentra el resultado cerca del centro, que es
 * justo lo que hace que la nube de partículas se vea natural y no como un aro.
 * @returns {number} Valor centrado en 0.
 */
function bellCurve() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

/**
 * Carga la silueta del logo y devuelve sus píxeles.
 * @param {number} sampleWidth - Ancho del lienzo de muestreo, en píxeles.
 * @returns {Promise<{ data: Uint8ClampedArray, width: number, height: number, aspect: number }>}
 *   Píxeles del logo y su proporción original.
 */
async function loadLogoPixels(sampleWidth) {
  const image = new Image();
  image.src = LOGO_SOURCE;
  image.decoding = 'async';
  await image.decode();

  const aspect = image.naturalWidth / image.naturalHeight;
  const width = sampleWidth;
  const height = Math.round(sampleWidth / aspect);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('No se pudo leer la silueta del logo.');
  }
  context.drawImage(image, 0, 0, width, height);

  return { data: context.getImageData(0, 0, width, height).data, width, height, aspect };
}

/**
 * Recoge los puntos opaco del logo, repartidos de forma pareja.
 *
 * Recorre los píxeles con un paso calculado para acercarse al número de
 * partículas pedido, en vez de sortearlos al azar: así ninguna zona del logo
 * queda rala y los trazos finos (la carretera de la P, la cubierta) sobreviven.
 * @param {{ data: Uint8ClampedArray, width: number, height: number }} pixels - Píxeles muestreados.
 * @param {number} wanted - Cuántas partículas se quieren, aproximadamente.
 * @returns {Array<{ x: number, y: number, tone: number }>} Puntos en coordenadas de lienzo.
 */
function collectLogoPoints(pixels, wanted) {
  /** @type {Array<{ x: number, y: number, tone: number }>} */
  const opaque = [];
  const threshold = ALPHA_THRESHOLD * 255;

  for (let y = 0; y < pixels.height; y += 1) {
    for (let x = 0; x < pixels.width; x += 1) {
      const index = (y * pixels.width + x) * 4;
      if (pixels.data[index + 3] < threshold) {
        continue;
      }
      // El brillo del píxel decide si la partícula es oro o champán.
      const tone = pixels.data[index] / 255;
      opaque.push({ x, y, tone });
    }
  }

  if (opaque.length <= wanted) {
    return opaque;
  }

  const step = opaque.length / wanted;
  /** @type {Array<{ x: number, y: number, tone: number }>} */
  const picked = [];
  for (let index = 0; index < wanted; index += 1) {
    const point = opaque[Math.floor(index * step)];
    if (point) {
      picked.push(point);
    }
  }
  return picked;
}

/**
 * Construye la nube de partículas que arma el logo.
 * @param {object} params - Parámetros de la nube.
 * @param {number} params.logoWidth - Ancho con que se dibuja el logo, en píxeles CSS.
 * @param {number} params.particleCount - Cuántas partículas sembrar.
 * @param {number} params.pixelRatio - Densidad de píxeles del lienzo.
 * @returns {Promise<LogoParticles>} Nube lista para añadir a la escena.
 * @example
 * const particles = await createLogoParticles({
 *   logoWidth: 720,
 *   particleCount: 14000,
 *   pixelRatio: window.devicePixelRatio,
 * });
 */
export async function createLogoParticles({ logoWidth, particleCount, pixelRatio }) {
  const pixels = await loadLogoPixels(SAMPLE_WIDTH);
  const points = collectLogoPoints(pixels, particleCount);
  const count = points.length;

  const logoHeight = logoWidth / pixels.aspect;
  const scale = logoWidth / pixels.width;
  const halfWidth = logoWidth / 2;
  const halfHeight = logoHeight / 2;

  const targets = new Float32Array(count * 3);
  const starts = new Float32Array(count * 3);
  const drifts = new Float32Array(count * 3);
  const delays = new Float32Array(count);
  const sizes = new Float32Array(count);
  const tones = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const point = points[index];
    // El lienzo crece hacia abajo y el mundo 3D hacia arriba: se invierte la Y.
    const targetX = point.x * scale - halfWidth;
    const targetY = halfHeight - point.y * scale;

    targets[index * 3] = targetX;
    targets[index * 3 + 1] = targetY;
    targets[index * 3 + 2] = 0;

    // Nube inicial: difusa y densa al centro, no un anillo. Una campana da ese
    // reparto natural; un radio sorteado al azar deja siempre un hueco central.
    const spread = logoWidth * SCATTER_RADIUS;
    starts[index * 3] = bellCurve() * spread;
    starts[index * 3 + 1] = bellCurve() * spread * 0.42;
    starts[index * 3 + 2] = bellCurve() * SCATTER_DEPTH;

    const driftAngle = Math.random() * Math.PI * 2;
    drifts[index * 3] = Math.cos(driftAngle);
    drifts[index * 3 + 1] = Math.sin(driftAngle);
    drifts[index * 3 + 2] = Math.random() - 0.5;

    // El logo se arma de izquierda a derecha, con algo de azar para que respire.
    const horizontal = (targetX + halfWidth) / logoWidth;
    delays[index] = Math.min(0.72, horizontal * 0.45 + Math.random() * 0.3);

    sizes[index] = 2.1 + Math.random() * 1.9;
    tones[index] = point.tone;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(targets, 3));
  geometry.setAttribute('aStart', new THREE.BufferAttribute(starts, 3));
  geometry.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 3));
  geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));

  /** @type {Record<string, THREE.IUniform>} */
  const uniforms = {
    uProgress: { value: 0 },
    uDisperse: { value: 0 },
    uAppear: { value: 0 },
    uTime: { value: 0 },
    uOpacity: { value: 1 },
    uShine: { value: -1.4 },
    uPixelRatio: { value: pixelRatio },
    uHalfWidth: { value: halfWidth },
    uGold: { value: GOLD.clone() },
    uChampagne: { value: CHAMPAGNE.clone() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  });

  const object = new THREE.Points(geometry, material);
  object.frustumCulled = false;

  return {
    object,
    uniforms,
    logoWidth,
    logoHeight,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
