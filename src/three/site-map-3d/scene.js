// @ts-check

/**
 * scene.js — Renderer, escena y entorno del mapa 3D.
 *
 * Crea un renderer WebGL con sombras suaves y gestión de color correcta, y una
 * escena cuyo mapa de entorno es **el propio cielo** de la escena, no un
 * estudio: el techo refleja azul arriba y tierra abajo, que es lo que hace que
 * una superficie metálica se vea al aire libre y no en un plató.
 *
 * @module three/site-map-3d/scene
 */

import * as THREE from 'three';

/** Cuánta luz aporta el cielo como entorno. */
const ENVIRONMENT_INTENSITY = 0.85;

/** Proporción de píxeles máxima en escritorio. */
const MAX_PIXEL_RATIO_DESKTOP = 2;

/**
 * Proporción de píxeles máxima en pantallas pequeñas.
 *
 * Un teléfono con densidad 3 pinta nueve veces los píxeles de la pantalla sin
 * que la diferencia se note a ese tamaño: lo que sí se nota es el calor y la
 * batería. Se corta antes y el mapa se mueve con soltura.
 */
const MAX_PIXEL_RATIO_MOBILE = 1.5;

/** Ancho a partir del cual se considera escritorio, en píxeles CSS. */
const DESKTOP_BREAKPOINT = 1024;

/**
 * Decide hasta qué densidad de píxeles conviene dibujar.
 * @returns {number} Proporción de píxeles a usar.
 */
function adaptivePixelRatio() {
  const cap =
    window.innerWidth >= DESKTOP_BREAKPOINT
      ? MAX_PIXEL_RATIO_DESKTOP
      : MAX_PIXEL_RATIO_MOBILE;
  return Math.min(window.devicePixelRatio, cap);
}

/**
 * Distancia, en metros, a la que la neblina empieza a actuar. Corta: el
 * recorrido pasa a ras de suelo y sin neblina cercana el borde del terreno y el
 * muro perimetral se recortan como una línea dura contra el cielo.
 */
const FOG_NEAR_METERS = 420;

/**
 * Distancia, en metros, a la que la neblina es total. Muy lejos a propósito:
 * en un mediodía despejado como el de los renders el aire es transparente y los
 * cerros se ven nítidos. Una neblina corta lavaba el horizonte de blanco y era
 * lo que más delataba que la escena no era una fotografía.
 */
const FOG_FAR_METERS = 1900;

/** Ancho en píxeles del lienzo del cielo. */
const SKY_WIDTH = 2048;

/** Alto en píxeles del lienzo del cielo. */
const SKY_GRADIENT_HEIGHT = 1024;

/** Cuántos cúmulos se dibujan sobre el degradado. */
const CLOUD_COUNT = 30;

/**
 * Cielo de los renders: azul franco en lo alto, que se abre hacia un horizonte
 * claro. No es el fondo de la página: la escena 3D reproduce el lugar.
 */
const SKY_TOP_COLOR = '#1b5c9e';

/** Color intermedio del cielo, a media altura. */
const SKY_MID_COLOR = '#79add9';

/** Color del horizonte, el mismo de la neblina. */
export const HAZE_COLOR = 0xb9cfdd;

/**
 * Parte del alto en que el cielo ya llegó al color del horizonte (0 a 1). Alta
 * en la pantalla: el degradado se dibuja en pantalla, no en el mundo, así que
 * solo el techo del encuadre lleva color; de ahí para abajo el cielo es del
 * mismo tono que la neblina y el terreno lejano se funde con él sin corte,
 * mire la cámara donde mire.
 */
const SKY_HORIZON_STOP = 0.62;

/**
 * Dibuja un cúmulo: varias bolas blandas apoyadas en una base plana, que es lo
 * que distingue una nube de una mancha de niebla.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo.
 * @param {number} centerX - Centro de la nube, en píxeles.
 * @param {number} baseY - Altura de la base plana, en píxeles.
 * @param {number} scale - Tamaño de la nube, en píxeles.
 * @param {number} alpha - Opacidad del núcleo (0 a 1).
 * @returns {void}
 */
function drawCloud(context, centerX, baseY, scale, alpha) {
  context.save();
  // Recorte por la base: las bolas se cortan en plano, como un cúmulo real.
  context.beginPath();
  context.rect(centerX - scale * 3, baseY - scale * 2.4, scale * 6, scale * 2.4);
  context.clip();
  for (let puff = 0; puff < 7; puff += 1) {
    const spread = (puff / 6 - 0.5) * 2;
    const offsetX = spread * scale * 1.7;
    const lift = (1 - Math.abs(spread) ** 1.4) * scale * 0.82;
    const radius = scale * (0.48 + (1 - Math.abs(spread)) * 0.5);
    const blob = context.createRadialGradient(
      centerX + offsetX,
      baseY - lift,
      radius * 0.2,
      centerX + offsetX,
      baseY - lift,
      radius
    );
    blob.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    blob.addColorStop(0.62, `rgba(246, 249, 252, ${(alpha * 0.72).toFixed(3)})`);
    blob.addColorStop(1, 'rgba(226, 235, 243, 0)');
    context.fillStyle = blob;
    context.beginPath();
    context.arc(centerX + offsetX, baseY - lift, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/**
 * Crea la cúpula del cielo: una esfera vista por dentro.
 *
 * Las nubes iban pintadas sobre el fondo de la pantalla y se arrastraban con la
 * cámara como manchas blancas. En una cúpula están en el mundo: se quedan donde
 * están, se acercan al horizonte en perspectiva y se ven como nubes.
 * @param {number} radius - Radio de la cúpula, en metros.
 * @returns {THREE.Mesh} Cúpula lista para añadir a la escena.
 */
export function createSkyDome(radius) {
  const texture = buildSkyDomeTexture();
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 24),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
}

/**
 * Dibuja la textura del cielo: degradado del cenit al horizonte con cúmulos.
 * @returns {THREE.CanvasTexture} Textura del cielo, envolvente.
 */
function buildSkyDomeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = SKY_WIDTH;
  canvas.height = SKY_GRADIENT_HEIGHT;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));

  // El lienzo envuelve la esfera: arriba el cenit, abajo el horizonte.
  const gradient = context.createLinearGradient(0, 0, 0, SKY_GRADIENT_HEIGHT);
  gradient.addColorStop(0, SKY_TOP_COLOR);
  gradient.addColorStop(0.46, SKY_MID_COLOR);
  gradient.addColorStop(0.82, `#${new THREE.Color(HAZE_COLOR).getHexString()}`);
  gradient.addColorStop(1, `#${new THREE.Color(HAZE_COLOR).getHexString()}`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, SKY_WIDTH, SKY_GRADIENT_HEIGHT);

  for (let index = 0; index < CLOUD_COUNT; index += 1) {
    // Reparto fijo (sin azar) para que el cielo salga igual en cada carga.
    const centerX = ((index * 0.3819) % 1) * SKY_WIDTH;
    const depth = ((index * 0.2794 + 0.13) % 1) ** 1.3;
    const baseY = SKY_GRADIENT_HEIGHT * (0.14 + depth * 0.5);
    const scale = (1 - depth) * 34 + 11;
    drawCloud(context, centerX, baseY, scale, 0.95 - depth * 0.45);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Crea el degradado vertical que hace de cielo.
 *
 * El fondo plano dejaba el horizonte como un corte seco: el terreno terminaba
 * en una línea recta sobre un vacío del mismo tono. Con un degradado que baja
 * hasta el color de la neblina, lo lejano se disuelve en el cielo.
 * @param {number} horizonColor - Color del horizonte, igual al de la neblina (hex).
 * @returns {THREE.CanvasTexture} Textura del cielo.
 */
function createSkyTexture(horizonColor) {
  const canvas = document.createElement('canvas');
  canvas.width = SKY_WIDTH;
  canvas.height = SKY_GRADIENT_HEIGHT;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const gradient = context.createLinearGradient(0, 0, 0, SKY_GRADIENT_HEIGHT);
  const horizon = `#${new THREE.Color(horizonColor).getHexString()}`;
  gradient.addColorStop(0, SKY_TOP_COLOR);
  gradient.addColorStop(SKY_HORIZON_STOP * 0.55, SKY_MID_COLOR);
  gradient.addColorStop(SKY_HORIZON_STOP, horizon);
  gradient.addColorStop(1, horizon);
  context.fillStyle = gradient;
  context.fillRect(0, 0, SKY_WIDTH, SKY_GRADIENT_HEIGHT);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Crea el renderer WebGL configurado para el mapa.
 * @param {HTMLCanvasElement} canvas - Canvas donde se dibuja.
 * @param {number} width - Ancho inicial en píxeles CSS.
 * @param {number} height - Alto inicial en píxeles CSS.
 * @returns {THREE.WebGLRenderer} Renderer listo para usar.
 */
export function createRenderer(canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(adaptivePixelRatio());
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  return renderer;
}

/**
 * Crea la escena con color de fondo y mapa de entorno para reflejos sutiles.
 * @param {THREE.WebGLRenderer} renderer - Renderer (necesario para generar el entorno).
 * @param {number} backgroundColor - Color de fondo de la escena (hex).
 * @returns {THREE.Scene} Escena configurada.
 */
export function createScene(renderer, backgroundColor) {
  const scene = new THREE.Scene();
  // El color que entra es el de la página; el horizonte de la escena es el de
  // la neblina del lugar, que es lo que debe casar con el cielo.
  void backgroundColor;
  const background = new THREE.Color(HAZE_COLOR);
  scene.background = createSkyTexture(HAZE_COLOR);
  // Neblina del color del horizonte: disuelve el borde del terreno en el cielo.
  scene.fog = new THREE.Fog(background, FOG_NEAR_METERS, FOG_FAR_METERS);

  // El entorno sale del mismo cielo que se ve: la luz indirecta y los reflejos
  // vienen de arriba en azul y del horizonte en claro, como a la intemperie.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyTexture = buildSkyDomeTexture();
  skyTexture.mapping = THREE.EquirectangularReflectionMapping;
  const environment = pmrem.fromEquirectangular(skyTexture);
  scene.environment = environment.texture;
  scene.environmentIntensity = ENVIRONMENT_INTENSITY;
  pmrem.dispose();
  skyTexture.dispose();

  return scene;
}
