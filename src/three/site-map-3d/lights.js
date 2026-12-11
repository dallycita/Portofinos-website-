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
 *
 * El frustum de sombras no cubre todo el terreno (sería malgastar el mapa de
 * sombras en la autopista y los baldíos): se concentra alrededor de la nave,
 * que es donde el detalle se mira de cerca.
 * @param {THREE.Scene} scene - Escena a iluminar.
 * @param {import('./models/procedural-model.js').ModelLighting} lighting -
 *   Radio a cubrir con sombras y punto al que apunta el sol.
 * @returns {void}
 */
export function addLights(scene, lighting) {
  const { radius, focus } = lighting;

  const sun = new THREE.DirectionalLight(0xfff4e2, 1.85);
  // Sol de media tarde: rasante desde el suroeste, que marca el relieve del techo.
  sun.position.set(focus.x - radius * 0.9, radius * 1.1, focus.z + radius * 0.75);
  sun.target.position.copy(focus);
  sun.castShadow = true;

  sun.shadow.camera.left = -radius;
  sun.shadow.camera.right = radius;
  sun.shadow.camera.top = radius;
  sun.shadow.camera.bottom = -radius;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = radius * 4;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(sun.target);

  // Relleno frío del cielo, para que las sombras no se cierren en negro.
  const hemisphere = new THREE.HemisphereLight(0xbcd8f0, 0x7f8c6e, 0.55);
  scene.add(hemisphere);
}
