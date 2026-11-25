// @ts-check

/**
 * lights.js — Iluminación del mapa 3D.
 *
 * Una luz direccional con sombras suaves hace de sol, acompañada de una luz
 * hemisférica tenue para rellenar las sombras sin aplanar el volumen. El mapa de
 * entorno de la escena aporta los reflejos; aquí no hay efectos pesados.
 *
 * @module three/site-map-3d/lights
 */

import * as THREE from 'three';

/**
 * Agrega la iluminación a la escena y configura las sombras.
 * @param {THREE.Scene} scene - Escena a iluminar.
 * @param {number} groundSize - Tamaño aproximado del terreno, para dimensionar
 *   la cámara de sombras de la luz direccional.
 * @returns {void}
 */
export function addLights(scene, groundSize) {
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(groundSize * 0.6, groundSize * 0.9, groundSize * 0.4);
  sun.castShadow = true;

  // Frustum de sombras ajustado al terreno para sombras nítidas pero suaves.
  const half = groundSize * 0.7;
  sun.shadow.camera.left = -half;
  sun.shadow.camera.right = half;
  sun.shadow.camera.top = half;
  sun.shadow.camera.bottom = -half;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = groundSize * 3;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const hemisphere = new THREE.HemisphereLight(0xffffff, 0x8d9a94, 0.6);
  scene.add(hemisphere);
}
