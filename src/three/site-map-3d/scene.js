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
  renderer.toneMappingExposure = 1;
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
  scene.background = new THREE.Color(backgroundColor);

  // RoomEnvironment da reflejos realistas sin cargar un archivo HDR.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  pmrem.dispose();

  return scene;
}
