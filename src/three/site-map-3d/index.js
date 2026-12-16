// @ts-check

/**
 * index.js — Orquestador del mapa 3D.
 *
 * Arma el renderer, la escena, la cámara con controles, las luces y el modelo
 * del parque; encuadra la vista y conecta las interacciones. Expone un bucle de
 * render que se puede pausar (para no gastar recursos cuando la sección no está
 * visible o la pestaña está oculta) y una limpieza completa.
 *
 * @module three/site-map-3d
 */

import * as THREE from 'three';
import { createRenderer, createScene } from './scene.js';
import { createCamera, createControls, frameSite } from './camera.js';
import { addLights } from './lights.js';
import { loadParkModel } from './models/index.js';
import { setupInteractions } from './interactions.js';
import { getPalette } from './config.js';

/** Eje vertical del mundo, para girar la cámara alrededor del parque. */
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Controlador del mapa 3D.
 * @typedef {object} SiteMap3dController
 * @property {() => void} start - Arranca (o reanuda) el bucle de render.
 * @property {() => void} stop - Pausa el bucle de render.
 * @property {() => void} dispose - Libera todos los recursos y quita el lienzo.
 * @property {(factor: number) => void} zoomBy - Acerca (<1) o aleja (>1) la vista.
 * @property {(radians: number) => void} orbitBy - Gira la vista alrededor del parque.
 * @property {() => void} resetView - Vuelve al encuadre general del parque.
 */

/**
 * Crea y monta el mapa 3D dentro de un host.
 * @param {HTMLElement} host - Contenedor con dimensiones propias para el lienzo.
 * @returns {Promise<SiteMap3dController>} Controlador del mapa.
 * @example
 * const map = await createSiteMap3d(host);
 * map.start();
 */
export async function createSiteMap3d(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'map-3d__canvas-el';
  host.append(canvas);

  const width = host.clientWidth || 800;
  const height = host.clientHeight || 480;
  const palette = getPalette();

  const renderer = createRenderer(canvas, width, height);
  const scene = createScene(renderer, palette.surface);
  const camera = createCamera(width / height);
  const controls = createControls(camera, canvas);

  const model = await loadParkModel();
  scene.add(model.object);
  addLights(scene, model.lighting);
  frameSite(camera, controls, model.framing);

  let running = false;
  let frameId = 0;
  let needsRender = true;

  /**
   * Marca que la escena cambió y debe volver a dibujarse.
   * @returns {void}
   */
  function requestRender() {
    needsRender = true;
  }

  const interactions = setupInteractions({
    camera,
    domElement: canvas,
    model,
    onChange: requestRender,
  });

  /**
   * Un fotograma: amortiguación de controles y render.
   *
   * Solo se dibuja cuando algo cambió (la cámara se mueve, el puntero resalta
   * una bodega o el lienzo cambia de tamaño). Una vista quieta no gasta GPU.
   * @returns {void}
   */
  function renderFrame() {
    if (!running) {
      return;
    }
    const cameraMoved = controls.update();
    if (cameraMoved || needsRender) {
      renderer.render(scene, camera);
      needsRender = false;
    }
    frameId = requestAnimationFrame(renderFrame);
  }

  /**
   * Ajusta el tamaño del renderer y la cámara al host.
   * @returns {void}
   */
  function resize() {
    const nextWidth = host.clientWidth;
    const nextHeight = host.clientHeight;
    if (nextWidth === 0 || nextHeight === 0) {
      return;
    }
    renderer.setSize(nextWidth, nextHeight, false);
    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
    requestRender();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  // Pausa el render cuando la pestaña queda oculta (ahorra batería).
  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  /**
   * Arranca o reanuda el bucle de render.
   * @returns {void}
   */
  function start() {
    if (running) {
      return;
    }
    running = true;
    requestRender();
    frameId = requestAnimationFrame(renderFrame);
  }

  /**
   * Pausa el bucle de render.
   * @returns {void}
   */
  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
  }

  /**
   * Libera todos los recursos y desmonta el lienzo.
   * @returns {void}
   */
  function dispose() {
    stop();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    resizeObserver.disconnect();
    interactions.dispose();
    controls.dispose();
    model.dispose();
    const environment = scene.environment;
    if (environment instanceof THREE.Texture) {
      environment.dispose();
    }
    renderer.dispose();
    canvas.remove();
  }

  /**
   * Acerca o aleja la vista sin salirse de los límites de la cámara.
   * @param {number} factor - Menor que 1 acerca; mayor que 1 aleja.
   * @returns {void}
   */
  function zoomBy(factor) {
    const offset = camera.position.clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(
      offset.length() * factor,
      controls.minDistance,
      controls.maxDistance
    );
    camera.position.copy(controls.target).add(offset.setLength(distance));
    requestRender();
  }

  /**
   * Gira la vista alrededor del parque manteniendo la altura.
   * @param {number} radians - Ángulo a girar; positivo gira a la derecha.
   * @returns {void}
   */
  function orbitBy(radians) {
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(UP_AXIS, radians);
    camera.position.copy(controls.target).add(offset);
    requestRender();
  }

  /**
   * Vuelve al encuadre general del parque.
   * @returns {void}
   */
  function resetView() {
    frameSite(camera, controls, model.framing);
    requestRender();
  }

  return { start, stop, dispose, zoomBy, orbitBy, resetView };
}
