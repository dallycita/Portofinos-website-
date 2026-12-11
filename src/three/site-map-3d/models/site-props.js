// @ts-check

/**
 * site-props.js — Elementos del entorno del parque.
 *
 * Todo lo que acompaña a la nave de Fase 2 en la planta de conjunto oficial: la
 * garita de control, la nave de la fase existente, la Autopista Los Altos, el
 * muro perimetral, los postes de iluminación y los cabezales con contenedor que
 * aparecen estacionados en los renders. Son volúmenes sencillos: su trabajo es
 * dar escala y contexto, no competir con la nave.
 *
 * @module three/site-map-3d/models/site-props
 */

import * as THREE from 'three';
import { createHighwayTexture } from './site-textures.js';

/**
 * Crea un material estándar opaco.
 * @param {number | string} color - Color base.
 * @param {{ roughness?: number, metalness?: number }} [options] - Ajustes.
 * @returns {THREE.MeshStandardMaterial} Material listo.
 */
function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0,
  });
}

/**
 * Crea una caja con sombras activadas.
 * @param {[number, number, number]} size - Ancho, alto y fondo.
 * @param {THREE.Material} material - Material.
 * @param {[number, number, number]} position - Centro de la caja.
 * @returns {THREE.Mesh} Malla posicionada.
 */
function box(size, material, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Crea un plano horizontal pavimentado.
 * @param {number} width - Ancho (X).
 * @param {number} depth - Fondo (Z).
 * @param {THREE.Material} material - Material del pavimento.
 * @param {[number, number, number]} position - Centro del plano.
 * @returns {THREE.Mesh} Plano que recibe sombras.
 */
export function createPavement(width, depth, material, position) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(...position);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Crea la garita de control de acceso: caseta con ventanal y voladizo.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @returns {THREE.Group} Garita, con su base en y = 0.
 */
export function createGuardHouse(palette) {
  const group = new THREE.Group();
  const HEIGHT = 3.2;
  group.add(
    box([4.4, HEIGHT, 4], standard(palette.surface, { roughness: 0.9 }), [
      0,
      HEIGHT / 2,
      0,
    ])
  );
  group.add(
    box([4.6, 0.6, 4.2], standard(palette.green, { roughness: 0.6 }), [
      0,
      HEIGHT - 0.3,
      0,
    ])
  );
  // Ventanal continuo.
  group.add(
    box(
      [4.5, 1.3, 4.1],
      standard(palette.greenDeep, { roughness: 0.15, metalness: 0.6 }),
      [0, 2.1, 0]
    )
  );
  // Pluma de control sobre la vía.
  group.add(box([0.22, 2.2, 0.22], standard(palette.ink), [3.2, 1.1, 0]));
  const boom = box(
    [7, 0.18, 0.18],
    standard(palette.amber, { roughness: 0.5 }),
    [6.7, 2.1, 0]
  );
  group.add(boom);
  return group;
}

/**
 * Crea un cabezal con contenedor, como los que aparecen en los renders.
 * El eje largo del vehículo apunta en Z, con el frente hacia +Z.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @returns {THREE.Group} Camión, con sus ruedas apoyadas en y = 0.
 */
export function createTruck(palette) {
  const group = new THREE.Group();
  const WHEEL_RADIUS = 0.55;
  const CHASSIS_Y = 1.15;

  const containerMaterial = standard('#eceeed', { roughness: 0.7 });
  group.add(box([2.5, 2.9, 12], containerMaterial, [0, CHASSIS_Y + 1.55, -4.6]));
  group.add(
    box([2.5, 0.3, 12.4], standard(palette.ink, { roughness: 0.6 }), [0, CHASSIS_Y, -4.6])
  );

  const cabMaterial = standard(palette.greenDeep, { roughness: 0.4, metalness: 0.3 });
  group.add(box([2.4, 2.4, 3.2], cabMaterial, [0, CHASSIS_Y + 1.3, 2.4]));
  group.add(
    box([2.3, 0.9, 0.2], standard('#20262b', { roughness: 0.2, metalness: 0.5 }), [
      0,
      CHASSIS_Y + 1.9,
      4,
    ])
  );

  const wheelGeometry = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.4, 14);
  const wheelMaterial = standard('#1d2124', { roughness: 0.95 });
  [-9.4, -8.2, -0.2, 2.6].forEach((z) => {
    [-1.15, 1.15].forEach((x) => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, WHEEL_RADIUS, z);
      wheel.castShadow = true;
      group.add(wheel);
    });
  });

  return group;
}

/**
 * Crea un poste de iluminación con brazo y luminaria.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @returns {THREE.Group} Poste, con su base en y = 0.
 */
export function createLightPole(palette) {
  const group = new THREE.Group();
  const HEIGHT = 8;
  const poleMaterial = standard(palette.silver, { roughness: 0.5, metalness: 0.4 });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, HEIGHT, 10),
    poleMaterial
  );
  pole.position.y = HEIGHT / 2;
  pole.castShadow = true;
  group.add(pole);
  group.add(box([1.6, 0.14, 0.14], poleMaterial, [0.8, HEIGHT - 0.1, 0]));
  group.add(
    box([1, 0.22, 0.5], standard(palette.ink, { roughness: 0.4 }), [1.5, HEIGHT - 0.3, 0])
  );
  return group;
}

/**
 * Crea la nave de la fase existente (sala de ventas y Bodega Cóndor): un volumen
 * sobrio, sin interacción, que sitúa a Fase 2 dentro del parque.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @param {{ width: number, depth: number }} size - Huella del edificio.
 * @returns {THREE.Group} Edificio, con su base en y = 0.
 */
export function createExistingPhase(palette, size) {
  const group = new THREE.Group();
  const WALL_HEIGHT = 6;
  group.add(
    box([size.width, WALL_HEIGHT, size.depth], standard('#e4e7e6', { roughness: 0.92 }), [
      0,
      WALL_HEIGHT / 2,
      0,
    ])
  );
  // Techo plano con pretil, más bajo que el de Fase 2 para no robarle presencia.
  group.add(
    box(
      [size.width + 0.8, 0.5, size.depth + 0.8],
      standard('#9aa4ae', {
        roughness: 0.45,
        metalness: 0.4,
      }),
      [0, WALL_HEIGHT + 0.2, 0]
    )
  );
  group.add(
    box(
      [size.width, 1.4, 0.2],
      standard(palette.greenDeep, {
        roughness: 0.15,
        metalness: 0.6,
      }),
      [0, 2.8, size.depth / 2 + 0.05]
    )
  );
  return group;
}

/**
 * Crea la Autopista Los Altos: calzada asfaltada con señalización, orientada
 * norte–sur en el costado este del parque.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {{ width: number, length: number }} size - Ancho y largo de la calzada.
 * @returns {THREE.Mesh} Calzada lista para posicionar.
 */
export function createHighway(registry, size) {
  const texture = createHighwayTexture(registry, size.width);
  texture.repeat.set(1, size.length / 12);
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size.width, size.length), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Límites rectangulares del muro perimetral, en coordenadas del mundo.
 * @typedef {object} PerimeterBounds
 * @property {number} minX - Borde oeste.
 * @property {number} maxX - Borde este.
 * @property {number} minZ - Borde sur (fondo de las bodegas).
 * @property {number} maxZ - Borde norte.
 * @property {number} openingZ - Centro de la abertura de ingreso en el borde este.
 * @property {number} openingWidth - Ancho de la abertura de ingreso.
 */

/**
 * Crea el muro perimetral con una abertura para el acceso vehicular.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @param {PerimeterBounds} bounds - Límites del muro.
 * @returns {THREE.Group} Muro en cuatro tramos (el este, partido por el acceso).
 */
export function createPerimeterWall(palette, bounds) {
  const HEIGHT = 3;
  const THICKNESS = 0.6;
  const group = new THREE.Group();
  // Verde profundo rebajado hacia la plata: a pleno tono el muro se recortaba
  // como una barra oscura de lado a lado del encuadre.
  const wallColor = new THREE.Color(palette.silver).lerp(
    new THREE.Color(palette.greenDeep),
    0.5
  );
  const material = standard(wallColor.getHex(), { roughness: 0.8 });
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxZ - bounds.minZ;
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;

  group.add(
    box([width, HEIGHT, THICKNESS], material, [centerX, HEIGHT / 2, bounds.minZ])
  );
  group.add(
    box([width, HEIGHT, THICKNESS], material, [centerX, HEIGHT / 2, bounds.maxZ])
  );
  group.add(
    box([THICKNESS, HEIGHT, depth], material, [bounds.minX, HEIGHT / 2, centerZ])
  );

  // Costado este, partido en dos por el acceso desde la autopista.
  const southLength = bounds.openingZ - bounds.openingWidth / 2 - bounds.minZ;
  const northLength = bounds.maxZ - (bounds.openingZ + bounds.openingWidth / 2);
  group.add(
    box([THICKNESS, HEIGHT, southLength], material, [
      bounds.maxX,
      HEIGHT / 2,
      bounds.minZ + southLength / 2,
    ])
  );
  group.add(
    box([THICKNESS, HEIGHT, northLength], material, [
      bounds.maxX,
      HEIGHT / 2,
      bounds.maxZ - northLength / 2,
    ])
  );

  return group;
}
