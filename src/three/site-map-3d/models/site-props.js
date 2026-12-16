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
 * @param {{ roughness?: number, metalness?: number, flatShading?: boolean }} [options] - Ajustes.
 * @returns {THREE.MeshStandardMaterial} Material listo.
 */
function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.85,
    flatShading: options.flatShading ?? false,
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

/** Ancho del lienzo del horizonte: suficiente para que no se vean costuras. */
const HORIZON_CANVAS_WIDTH = 2048;

/** Alto del lienzo del horizonte. */
const HORIZON_CANVAS_HEIGHT = 256;

/** Cuántas crestas se superponen, de la más lejana a la más cercana. */
/**
 * Una cresta del horizonte.
 * @typedef {object} HorizonRidge
 * @property {string} color - Color de la ladera.
 * @property {number} top - Altura de la cresta en el lienzo (0 a 1).
 * @property {number} amplitude - Relieve de la cresta (0 a 1).
 * @property {number} bumps - Cuántas ondulaciones da a lo largo del horizonte.
 * @property {number} seed - Desfase, para que las crestas no se repitan.
 * @property {boolean} [trees] - Si lleva arboleda en la cresta.
 * @property {string} [treeColor] - Color de la arboleda.
 */

/** @type {HorizonRidge[]} */
const HORIZON_RIDGES = [
  { color: '#aebfc9', top: 0.5, amplitude: 0.21, bumps: 3, seed: 0.3 },
  { color: '#8ea3a6', top: 0.62, amplitude: 0.23, bumps: 5, seed: 1.7 },
  { color: '#728c74', top: 0.73, amplitude: 0.19, bumps: 8, seed: 3.1 },
  {
    color: '#5d7a58',
    top: 0.84,
    amplitude: 0.13,
    bumps: 13,
    seed: 4.9,
    trees: true,
    treeColor: '#4a6646',
  },
];

/** Octavas del perfil de una cresta: cada una más corta y más baja. */
const RIDGE_OCTAVES = [
  { frequency: 1, weight: 0.52 },
  { frequency: 2.3, weight: 0.26 },
  { frequency: 4.7, weight: 0.14 },
  { frequency: 9.1, weight: 0.08 },
];

/**
 * Altura del perfil de una cresta en un punto, de -1 a 1.
 *
 * Son cuatro ondas superpuestas, cada una del doble de frecuencia y la mitad de
 * peso que la anterior: así la silueta tiene laderas largas y quiebres cortos,
 * en vez de la ondulación regular de un seno.
 * @param {number} turn - Posición a lo largo del horizonte, en radianes.
 * @param {HorizonRidge} ridge - Perfil de la cresta.
 * @returns {number} Relieve en ese punto.
 */
function ridgeRelief(turn, ridge) {
  let relief = 0;
  for (const octave of RIDGE_OCTAVES) {
    relief +=
      Math.sin(turn * octave.frequency + ridge.seed * octave.frequency) * octave.weight;
  }
  // Elevado a una potencia impar: los valles se aplanan y las cumbres se afilan.
  return Math.sign(relief) * Math.abs(relief) ** 1.35;
}

/** Alto del telón del horizonte, en metros. */
const HORIZON_HEIGHT = 150;

/**
 * Dibuja una cresta de cerros sobre el lienzo del horizonte.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo.
 * @param {HorizonRidge} ridge - Perfil de la cresta.
 * @returns {void}
 */
function drawRidge(context, ridge) {
  const baseY = HORIZON_CANVAS_HEIGHT * ridge.top;
  const amplitude = HORIZON_CANVAS_HEIGHT * ridge.amplitude;
  context.beginPath();
  context.moveTo(0, HORIZON_CANVAS_HEIGHT);
  for (let x = 0; x <= HORIZON_CANVAS_WIDTH; x += 4) {
    const turn = (x / HORIZON_CANVAS_WIDTH) * Math.PI * 2 * ridge.bumps;
    context.lineTo(x, baseY - ridgeRelief(turn, ridge) * amplitude);
  }
  context.lineTo(HORIZON_CANVAS_WIDTH, HORIZON_CANVAS_HEIGHT);
  context.closePath();
  context.fillStyle = ridge.color;
  context.fill();

  if (!ridge.trees) {
    return;
  }
  // Arboleda sobre la cresta: copas pequeñas y apretadas, del tono de la
  // ladera oscurecido, que es lo que rompe la silueta de cartón.
  context.fillStyle = ridge.treeColor ?? ridge.color;
  for (let x = 0; x <= HORIZON_CANVAS_WIDTH; x += 3) {
    const turn = (x / HORIZON_CANVAS_WIDTH) * Math.PI * 2 * ridge.bumps;
    const crest = baseY - ridgeRelief(turn, ridge) * amplitude;
    const crown = 1.6 + Math.abs(Math.sin(x * 0.61 + ridge.seed)) * 2.4;
    context.beginPath();
    context.arc(x, crest, crown, 0, Math.PI * 2);
    context.fill();
  }
}

/**
 * Crea el telón de cerros que cierra el horizonte.
 *
 * El valle de Salcajá está rodeado de laderas verdes, como se ve en los
 * renders: sin ellas la escena termina en una línea recta y el parque parece
 * flotar en el vacío. Son un cilindro abierto con el dibujo por dentro, lejos
 * de todo y sin sombras: cuestan un dibujo de lienzo y nada más.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {number} radius - Distancia a la que se levanta el telón, en metros.
 * @returns {THREE.Mesh} Telón del horizonte.
 * @example
 * root.add(createDistantHills(registry, 520));
 */
export function createDistantHills(registry, radius) {
  const canvas = document.createElement('canvas');
  canvas.width = HORIZON_CANVAS_WIDTH;
  canvas.height = HORIZON_CANVAS_HEIGHT;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  HORIZON_RIDGES.forEach((ridge) => drawRidge(context, ridge));

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  registry.track(texture);

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, HORIZON_HEIGHT, 64, 1, true),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  // Apoyado en el suelo: la base del dibujo coincide con el nivel del terreno.
  mesh.position.y = HORIZON_HEIGHT / 2 - HORIZON_HEIGHT * 0.22;
  return mesh;
}

/** Cuántos árboles se plantan en el cinturón perimetral. */
const TREE_COUNT = 96;

/** Alto del tronco, en metros. */
const TRUNK_HEIGHT = 2.2;

/** Radio base de la copa, en metros. */
const CROWN_RADIUS = 2.6;

/** Lóbulos por copa: uno central y dos laterales. */
const CROWN_LOBES = 4;

/**
 * Planta un cinturón de árboles por fuera del muro perimetral.
 *
 * Son dos `InstancedMesh` (tronco y copa): decenas de árboles con dos llamadas
 * de dibujo. Rompen la línea del muro y dan escala a la nave, que es lo que en
 * los renders separa un parque de una maqueta.
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} bounds -
 *   Caja del parque; los árboles se plantan por fuera.
 * @param {number} margin - Separación desde el muro, en metros.
 * @param {Array<{ minX: number, maxX: number, minZ: number, maxZ: number }>} [keepClear] -
 *   Zonas donde no se puede plantar: la vía de acceso y la autopista.
 * @returns {THREE.Group} Grupo con tronco y copa.
 * @example
 * root.add(createTreeBelt(bounds, 10, [accessCorridor]));
 */
export function createTreeBelt(bounds, margin, keepClear = []) {
  const trunkMaterial = standard(0x7a6952, { roughness: 1 });
  // Verde de follaje bajo sol de mediodía. El tono anterior era tan oscuro que
  // las copas se leían como manchas negras recortadas contra el campo.
  const crownMaterial = standard(0x6f8f4e, { roughness: 1, flatShading: true });
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.3, TRUNK_HEIGHT, 5),
    trunkMaterial,
    TREE_COUNT
  );
  // Tres lóbulos por copa en vez de una bola: la silueta deja de ser un globo.
  const crownGeometry = new THREE.IcosahedronGeometry(CROWN_RADIUS, 1);
  const crowns = new THREE.InstancedMesh(
    crownGeometry,
    crownMaterial,
    TREE_COUNT * CROWN_LOBES
  );
  crowns.castShadow = true;
  const lobeColor = new THREE.Color();

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;
  const halfWidth = (bounds.maxX - bounds.minX) / 2 + margin;
  const halfDepth = (bounds.maxZ - bounds.minZ) / 2 + margin;
  const matrix = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

  for (let index = 0; index < TREE_COUNT; index += 1) {
    // Reparto fijo alrededor del perímetro, con una deriva que evita la fila.
    const turn = (index / TREE_COUNT) * Math.PI * 2;
    // La deriva solo aleja: hacia dentro metía árboles en el parque y, con la
    // esquina, dentro de la propia nave.
    const drift = 1 + Math.abs(Math.sin(index * 2.7)) * 0.22;
    const x = centerX + Math.cos(turn) * halfWidth * drift;
    const z = centerZ + Math.sin(turn) * halfDepth * drift;

    const blocked = keepClear.some(
      (zone) => x > zone.minX && x < zone.maxX && z > zone.minZ && z < zone.maxZ
    );
    if (blocked) {
      // Se deja la plaza vacía en vez de recolocar: un árbol en la calzada es
      // peor que un hueco en la arboleda.
      trunks.setMatrixAt(index, hidden);
      for (let lobe = 0; lobe < CROWN_LOBES; lobe += 1) {
        crowns.setMatrixAt(index * CROWN_LOBES + lobe, hidden);
      }
      continue;
    }
    const scale = 0.75 + Math.abs(Math.sin(index * 1.9)) * 0.6;
    matrix.makeScale(scale, scale, scale);
    matrix.setPosition(x, (TRUNK_HEIGHT / 2) * scale, z);
    trunks.setMatrixAt(index, matrix);

    for (let lobe = 0; lobe < CROWN_LOBES; lobe += 1) {
      const slot = index * CROWN_LOBES + lobe;
      const spin = index * 2.4 + (lobe * Math.PI * 2) / CROWN_LOBES;
      const spread = CROWN_RADIUS * (lobe === 0 ? 0 : 0.56) * scale;
      const lobeScale = scale * (lobe === 0 ? 0.92 : 0.64);
      matrix.makeScale(lobeScale, lobeScale * 0.88, lobeScale);
      matrix.setPosition(
        x + Math.cos(spin) * spread,
        (TRUNK_HEIGHT + CROWN_RADIUS * (lobe === 0 ? 0.8 : 0.55)) * scale,
        z + Math.sin(spin) * spread
      );
      crowns.setMatrixAt(slot, matrix);
      // Cada lóbulo con su verde: una copa de un solo tono se ve de plástico.
      // Cada lóbulo con su verde, y el central más claro: así la copa recibe
      // la luz por arriba, como un árbol de verdad.
      lobeColor
        .setHex(0x6f8f4e)
        .offsetHSL(
          Math.sin(slot * 1.3) * 0.02,
          Math.sin(slot * 2.1) * 0.06,
          Math.sin(slot * 3.7) * 0.06 + (lobe === 0 ? 0.05 : -0.02)
        );
      crowns.setColorAt(slot, lobeColor);
    }
  }
  if (crowns.instanceColor) {
    crowns.instanceColor.needsUpdate = true;
  }

  const group = new THREE.Group();
  group.add(trunks, crowns);
  return group;
}

/** Alto del bordillo de las bahías, en metros. */
const CURB_HEIGHT = 0.18;

/**
 * Crea el bordillo amarillo que remata la plataforma frente a los portones.
 * @param {number} length - Largo del bordillo, en metros.
 * @param {number} amberColor - Ámbar de la paleta.
 * @param {[number, number, number]} position - Centro del bordillo.
 * @returns {THREE.Mesh} Bordillo.
 * @example
 * root.add(createCurb(160, palette.amber, [0, 0, 11]));
 */
export function createCurb(length, amberColor, position) {
  return box(
    [length, CURB_HEIGHT, 0.45],
    standard(amberColor, { roughness: 0.9 }),
    position
  );
}
