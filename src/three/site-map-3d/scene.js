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
const FOG_NEAR_METERS = 220;

/** Distancia, en metros, a la que la neblina es total. */
const FOG_FAR_METERS = 620;

/** Ancho en píxeles del lienzo del cielo. */
const SKY_WIDTH = 1024;

/** Alto en píxeles del lienzo del cielo. */
const SKY_GRADIENT_HEIGHT = 512;

/** Cuántos cúmulos se dibujan sobre el degradado. */
const CLOUD_COUNT = 16;

/**
 * Cielo de los renders: azul franco en lo alto, que se abre hacia un horizonte
 * claro. No es el fondo de la página: la escena 3D reproduce el lugar.
 */
const SKY_TOP_COLOR = '#2f6fa8';

/** Color intermedio del cielo, a media altura. */
const SKY_MID_COLOR = '#8fb6d4';

/** Color del horizonte, el mismo de la neblina. */
export const HAZE_COLOR = 0xd9e3e4;

/**
 * Parte del alto en que el cielo ya llegó al color del horizonte (0 a 1). Alta
 * en la pantalla: el degradado se dibuja en pantalla, no en el mundo, así que
 * solo el techo del encuadre lleva color; de ahí para abajo el cielo es del
 * mismo tono que la neblina y el terreno lejano se funde con él sin corte,
 * mire la cámara donde mire.
 */
const SKY_HORIZON_STOP = 0.46;

/**
 * Dibuja los cúmulos del cielo: montones de manchas blandas, más pequeños y
 * más tenues según bajan hacia el horizonte, como se ven en los renders.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo del cielo.
 * @returns {void}
 */
function drawClouds(context) {
  for (let index = 0; index < CLOUD_COUNT; index += 1) {
    // Reparto fijo (sin azar) para que el cielo salga igual en cada carga.
    const across = ((index * 0.3819) % 1) * SKY_WIDTH;
    const depth = ((index * 0.2794 + 0.13) % 1) ** 1.6;
    const height = SKY_GRADIENT_HEIGHT * (0.03 + depth * 0.22);
    const scale = (1 - depth) * 46 + 10;
    const alpha = 0.46 - depth * 0.3;
    for (let puff = 0; puff < 5; puff += 1) {
      const offsetX = (puff - 2) * scale * 0.68;
      const offsetY = Math.sin(index + puff) * scale * 0.22;
      const radius = scale * (0.7 + Math.cos(index * 2 + puff) * 0.26);
      const blob = context.createRadialGradient(
        across + offsetX,
        height + offsetY,
        0,
        across + offsetX,
        height + offsetY,
        radius
      );
      blob.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      blob.addColorStop(1, 'rgba(255, 255, 255, 0)');
      context.fillStyle = blob;
      context.beginPath();
      context.arc(across + offsetX, height + offsetY, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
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
  drawClouds(context);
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
  renderer.toneMappingExposure = 0.82;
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

  // RoomEnvironment da reflejos realistas sin cargar un archivo HDR.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  pmrem.dispose();

  return scene;
}
