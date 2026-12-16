// @ts-check

/**
 * intro-scene.js — Escena WebGL de la intro: solo el lienzo y la cámara.
 *
 * La cámara es ortográfica y mide en píxeles CSS: una unidad del mundo es un
 * píxel de pantalla, con el origen en el centro. Eso permite que la nube de
 * partículas coincida al píxel con la imagen nítida del logo que vive en el
 * DOM, de modo que el relevo entre ambas sea invisible.
 *
 * @module three/intro/intro-scene
 */

import * as THREE from 'three';

/** Tope de densidad de píxeles: más allá no se nota y cuesta memoria. */
const MAX_PIXEL_RATIO = 2;

/** Distancia de la cámara al plano del logo, en píxeles. */
const CAMERA_DISTANCE = 1000;

/**
 * Escena de la intro.
 * @typedef {object} IntroScene
 * @property {THREE.WebGLRenderer} renderer - Dibujante.
 * @property {THREE.Scene} scene - Escena.
 * @property {THREE.OrthographicCamera} camera - Cámara en píxeles CSS.
 * @property {number} pixelRatio - Densidad de píxeles aplicada.
 * @property {() => void} resize - Reajusta el lienzo al tamaño de la ventana.
 * @property {() => void} render - Dibuja un fotograma.
 * @property {() => void} dispose - Libera el contexto WebGL.
 */

/**
 * Crea la escena de la intro sobre un lienzo dado.
 * @param {HTMLCanvasElement} canvas - Lienzo donde se dibuja.
 * @returns {IntroScene} Escena lista para animar.
 * @example
 * const introScene = createIntroScene(canvas);
 * introScene.render();
 */
export function createIntroScene(canvas) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, CAMERA_DISTANCE * 2);
  camera.position.z = CAMERA_DISTANCE;

  /**
   * Ajusta lienzo y cámara al tamaño actual de la ventana.
   * @returns {void}
   */
  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
  }

  resize();

  return {
    renderer,
    scene,
    camera,
    pixelRatio,
    resize,
    render: () => renderer.render(scene, camera),
    dispose: () => renderer.dispose(),
  };
}
