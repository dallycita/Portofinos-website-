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
 * Qué parte del radio del parque abarca el encuadre de sombra.
 *
 * Lo justo para cubrir la nave, su plataforma y la arboleda cercana: cuanto
 * más ceñido, más resolución recibe cada metro construido.
 */
const SHADOW_FRUSTUM_RATIO = 0.62;

/** Lado del mapa de sombra en pantallas pequeñas, en píxeles. */
const SHADOW_MAP_MOBILE = 1024;

/** Lado del mapa de sombra en escritorio, en píxeles. */
const SHADOW_MAP_DESKTOP = 4096;

/** Ancho a partir del cual se considera escritorio, en píxeles CSS. */
const DESKTOP_BREAKPOINT = 1024;

/**
 * Decide el tamaño del mapa de sombra según la pantalla.
 *
 * En un teléfono un mapa de 4096 cuesta memoria y relleno sin que se note la
 * diferencia, porque la escena se ve mucho más pequeña.
 * @returns {number} Lado del mapa de sombra, en píxeles.
 */
function shadowMapSize() {
  return window.innerWidth >= DESKTOP_BREAKPOINT ? SHADOW_MAP_DESKTOP : SHADOW_MAP_MOBILE;
}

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

  // El encuadre de sombra se ciñe a lo construido. Antes cubría todo el
  // horizonte, así que cada texel del mapa medía más de un metro y las sombras
  // salían blandas y escalonadas: la nave no se apoyaba en el suelo.
  const shadowReach = radius * SHADOW_FRUSTUM_RATIO;
  sun.shadow.camera.left = -shadowReach;
  sun.shadow.camera.right = shadowReach;
  sun.shadow.camera.top = shadowReach;
  sun.shadow.camera.bottom = -shadowReach;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = radius * 4;
  sun.shadow.mapSize.set(shadowMapSize(), shadowMapSize());
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(sun.target);

  // Relleno frío del cielo, para que las sombras no se cierren en negro.
  const hemisphere = new THREE.HemisphereLight(0xbcd8f0, 0x7f8c6e, 0.55);
  scene.add(hemisphere);
}
