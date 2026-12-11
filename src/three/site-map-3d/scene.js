// @ts-check

/**
 * scene.js — Renderer, escena y entorno del mapa 3D.
 *
 * Crea un renderer WebGL con sombras suaves y gestión de color correcta, y una
 * escena con un mapa de entorno `RoomEnvironment` para reflejos sutiles en los
 * techos metálicos (sin postproceso pesado).
 *
 * @module three/site-map-3d/scene
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Proporción de píxeles máxima, para no sobrecargar pantallas de alta densidad. */
const MAX_PIXEL_RATIO = 2;

/**
 * Distancia, en metros, a la que la neblina empieza a actuar. Corta: el
 * recorrido pasa a ras de suelo y sin neblina cercana el borde del terreno y el
 * muro perimetral se recortan como una línea dura contra el cielo.
 */
const FOG_NEAR_METERS = 90;

/** Distancia, en metros, a la que la neblina es total. */
const FOG_FAR_METERS = 520;

/** Alto en píxeles del degradado del cielo. */
const SKY_GRADIENT_HEIGHT = 256;

/** Color del cielo en lo alto del degradado. */
const SKY_TOP_COLOR = '#cddfe9';

/**
 * Parte del alto en que el cielo ya llegó al color del horizonte (0 a 1). Alta
 * en la pantalla: el degradado se dibuja en pantalla, no en el mundo, así que
 * solo el techo del encuadre lleva color; de ahí para abajo el cielo es del
 * mismo tono que la neblina y el terreno lejano se funde con él sin corte,
 * mire la cámara donde mire.
 */
const SKY_HORIZON_STOP = 0.34;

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
  canvas.width = 1;
  canvas.height = SKY_GRADIENT_HEIGHT;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const gradient = context.createLinearGradient(0, 0, 0, SKY_GRADIENT_HEIGHT);
  const horizon = `#${new THREE.Color(horizonColor).getHexString()}`;
  gradient.addColorStop(0, SKY_TOP_COLOR);
  gradient.addColorStop(SKY_HORIZON_STOP, horizon);
  gradient.addColorStop(1, horizon);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1, SKY_GRADIENT_HEIGHT);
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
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
  const background = new THREE.Color(backgroundColor);
  scene.background = createSkyTexture(backgroundColor);
  // Neblina del color del horizonte: disuelve el borde del terreno en el cielo.
  scene.fog = new THREE.Fog(background, FOG_NEAR_METERS, FOG_FAR_METERS);

  // RoomEnvironment da reflejos realistas sin cargar un archivo HDR.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  pmrem.dispose();

  return scene;
}
