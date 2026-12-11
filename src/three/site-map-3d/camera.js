// @ts-check

/**
 * camera.js — Cámara en perspectiva y controles orbitales con límites.
 *
 * Los `OrbitControls` tienen amortiguación y límites (distancia y ángulo) para
 * que la vista siga siendo sobria: no se gira por debajo del suelo ni se aleja
 * de más. La cámara se encuadra al modelo desde su caja envolvente.
 *
 * @module three/site-map-3d/camera
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAMERA_LIMITS } from './config.js';

/**
 * Crea la cámara en perspectiva.
 * @param {number} aspect - Relación de aspecto inicial (ancho / alto).
 * @returns {THREE.PerspectiveCamera} Cámara.
 */
export function createCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(45, aspect, 1, 2000);
  camera.position.set(140, 110, 160);
  return camera;
}

/**
 * Crea los controles orbitales con amortiguación y límites.
 * @param {THREE.PerspectiveCamera} camera - Cámara a controlar.
 * @param {HTMLElement} domElement - Elemento que captura los eventos de puntero.
 * @returns {OrbitControls} Controles configurados.
 */
export function createControls(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = CAMERA_LIMITS.minDistance;
  controls.maxDistance = CAMERA_LIMITS.maxDistance;
  controls.maxPolarAngle = CAMERA_LIMITS.maxPolarAngle;
  return controls;
}

/**
 * Encuadra la cámara sobre la zona de interés del parque.
 *
 * No se encuadra la caja completa del modelo: incluye la autopista y los
 * baldíos, y dejaría la nave diminuta en el centro. El modelo dice qué mirar.
 * @param {THREE.PerspectiveCamera} camera - Cámara a encuadrar.
 * @param {OrbitControls} controls - Controles cuyo objetivo se centra.
 * @param {import('./models/procedural-model.js').ModelFraming} framing - Zona a encuadrar.
 * @returns {void}
 */
export function frameSite(camera, controls, framing) {
  const { center, radius } = framing;
  const distance = radius * 1.5;

  camera.position.set(
    center.x + distance * 0.55,
    distance * 0.52,
    center.z + distance * 0.8
  );
  camera.near = 0.5;
  camera.far = distance * 14;
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.update();
}
