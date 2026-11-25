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
 * Encuadra la cámara y los controles alrededor de un objeto, centrando su caja.
 * @param {THREE.PerspectiveCamera} camera - Cámara a encuadrar.
 * @param {OrbitControls} controls - Controles cuyo objetivo se centra.
 * @param {THREE.Object3D} object - Objeto a encuadrar.
 * @returns {void}
 */
export function frameObject(camera, controls, object) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const maxSize = Math.max(size.x, size.z);
  const distance = maxSize * 1.4;

  camera.position.set(center.x + distance * 0.7, distance * 0.65, center.z + distance);
  camera.near = Math.max(distance / 100, 0.5);
  camera.far = distance * 10;
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.update();
}
