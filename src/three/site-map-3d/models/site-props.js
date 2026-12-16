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

  group.add(createContactShadow(3.6, 16));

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
const HORIZON_CANVAS_HEIGHT = 512;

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
 * @property {boolean} [houses] - Si lleva caserío sembrado por la ladera.
 * @property {number} [houseScale] - Tamaño de las casas (1 = ladera cercana).
 * @property {number} [houseFade] - Cuánto se ve el caserío (1 = nítido).
 */

/** @type {HorizonRidge[]} */
const HORIZON_RIDGES = [
  // Perspectiva aérea: cuanto más lejos, más azul y más claro. Es lo que da
  // profundidad a una silueta plana y evita el recorte de cartón.
  { color: '#b7c6d2', top: 0.38, amplitude: 0.2, bumps: 3, seed: 0.3 },
  { color: '#9aafb8', top: 0.5, amplitude: 0.22, bumps: 4, seed: 2.4 },
  { color: '#80999a', top: 0.61, amplitude: 0.22, bumps: 6, seed: 1.7 },
  {
    color: '#6a8a74',
    top: 0.72,
    amplitude: 0.2,
    bumps: 9,
    seed: 3.1,
    houses: true,
    houseScale: 0.7,
    houseFade: 0.62,
  },
  {
    color: '#55775a',
    top: 0.83,
    amplitude: 0.14,
    bumps: 14,
    seed: 4.9,
    trees: true,
    treeColor: '#41603f',
    houses: true,
    houseScale: 1.15,
    houseFade: 0.92,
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

/**
 * Alto del telón del horizonte, en metros.
 *
 * El valle de Salcajá está encajonado: las laderas suben varios cientos de
 * metros sobre el nivel del parque. Un telón bajo las convertía en una cinta
 * lejana y el lugar parecía una planicie abierta, que es justo lo que no es.
 */
const HORIZON_HEIGHT = 300;

/** Muros del caserío de la ladera: encalado y block a medio pintar. */
const HOUSE_WALLS = ['#d8d2c6', '#cfc4b4', '#e2ddd2', '#c6bcae', '#ded4c2'];

/** Techos del caserío: lámina y teja, como en las laderas de Quetzaltenango. */
const HOUSE_ROOFS = ['#8d6f5e', '#9b5f4c', '#7f7a72', '#a06b52', '#6f6a63'];

/** Cuántas casas se siembran en la ladera. */
const HOUSE_COUNT = 320;

/** Cuántas casas forman un caserío antes de empezar otro. */
const HOUSES_PER_CLUSTER = 16;

/** Dispersión de un caserío alrededor de su centro, en píxeles de lienzo. */
const CLUSTER_SPREAD = 46;

/**
 * Siembra un caserío por la ladera de una cresta.
 *
 * Las laderas que rodean el valle están pobladas: en los renders se ve el
 * caserío blanco trepando el cerro, y es justo eso lo que dice "esto es
 * Quetzaltenango" y no un cerro genérico. Cada casa son dos rectángulos —muro
 * y techo— de unos pocos píxeles, repartidos bajo la línea de cresta.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo.
 * @param {HorizonRidge} ridge - Cresta sobre la que se siembra.
 * @param {(x: number) => number} crestAt - Altura de la cresta en cada x.
 * @returns {void}
 */
function drawVillage(context, ridge, crestAt) {
  const scale = ridge.houseScale ?? 1;
  context.save();
  context.globalAlpha = ridge.houseFade ?? 1;

  for (let index = 0; index < HOUSE_COUNT; index += 1) {
    // Las casas no están repartidas por igual: se juntan en caseríos y dejan
    // la ladera limpia en medio. Sembradas una a una parecían confeti.
    const cluster = Math.floor(index / HOUSES_PER_CLUSTER);
    const clusterX =
      ((cluster * 0.6180339 + ridge.seed * 0.17) % 1) * HORIZON_CANVAS_WIDTH;
    const scatter = Math.sin(index * 12.9898 + ridge.seed) * CLUSTER_SPREAD * scale;
    const x = clusterX + scatter;
    const crest = crestAt(x);

    // Más apretadas junto a la cresta y ralas ladera abajo, como en el valle.
    const slope = Math.abs(Math.sin(index * 2.3)) ** 1.6;
    const y = crest + 3 * scale + slope * (HORIZON_CANVAS_HEIGHT * 0.08);
    if (y > HORIZON_CANVAS_HEIGHT) {
      continue;
    }

    const width = (2.2 + Math.abs(Math.sin(index * 1.7)) * 3) * scale;
    const height = width * (0.5 + Math.abs(Math.sin(index * 3.1)) * 0.35);

    context.fillStyle = HOUSE_WALLS[index % HOUSE_WALLS.length];
    context.fillRect(x, y, width, height);
    context.fillStyle = HOUSE_ROOFS[index % HOUSE_ROOFS.length];
    context.fillRect(x - 0.5, y - height * 0.3, width + 1, height * 0.32);
  }

  context.restore();
}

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

  /**
   * Altura de la cresta en una posición del lienzo.
   * @param {number} x - Posición horizontal, en píxeles de lienzo.
   * @returns {number} Altura de la cresta, en píxeles de lienzo.
   */
  const crestAt = (x) => {
    const turn = (x / HORIZON_CANVAS_WIDTH) * Math.PI * 2 * ridge.bumps;
    return baseY - ridgeRelief(turn, ridge) * amplitude;
  };

  if (ridge.houses) {
    drawVillage(context, ridge, crestAt);
  }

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

/** Lóbulos por copa: uno central y tres laterales. */
const CROWN_LOBES = 4;

/**
 * Subdivisión de la esfera del lóbulo.
 *
 * Con una sola subdivisión las caras eran tan grandes que de cerca la copa se
 * leía como un poliedro de videojuego. Con dos, cada faceta queda del tamaño
 * de un manojo de hojas y la luz la recorre como follaje.
 */
const CROWN_DETAIL = 2;

/** Cuánto se abollan los lóbulos respecto a la esfera perfecta (0 a 1). */
const CROWN_IRREGULARITY = 0.17;

/**
 * Crea la geometría de un lóbulo de copa, abollada para que no sea una bola.
 *
 * La esfera perfecta es lo que delata un árbol procedural. Desplazar cada
 * vértice con tres senos cruzados cuesta una sola vez (la geometría se comparte
 * entre todos los árboles) y rompe la silueta.
 * @returns {THREE.IcosahedronGeometry} Geometría del lóbulo.
 */
function createCrownLobeGeometry() {
  const geometry = new THREE.IcosahedronGeometry(CROWN_RADIUS, CROWN_DETAIL);
  const position = geometry.attributes.position;

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const dent =
      1 +
      (Math.sin(x * 1.7) * Math.cos(z * 1.9) + Math.sin(y * 2.3)) *
        0.5 *
        CROWN_IRREGULARITY;
    position.setXYZ(index, x * dent, y * dent, z * dent);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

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
  // Varios lóbulos por copa en vez de una bola: la silueta deja de ser un globo.
  const crownGeometry = createCrownLobeGeometry();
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

/**
 * Colores de carrocería del parqueo: la gama sobria de una flota de oficina.
 * @type {string[]}
 */
export const CAR_BODY_COLORS = [
  '#c9ccd0',
  '#2f3338',
  '#8d9298',
  '#45545f',
  '#b4b8bb',
  '#6d4f3f',
  '#3b4a63',
];

/** Largo del auto, en metros. */
const CAR_LENGTH = 4.5;

/** Ancho del auto, en metros. */
const CAR_WIDTH = 1.82;

/** Alto del cuerpo (de la carrocería al techo), en metros. */
const CAR_BODY_HEIGHT = 0.72;

/** Radio de la rueda, en metros. */
const CAR_WHEEL_RADIUS = 0.33;

/**
 * Crea un auto de parqueo: cuerpo, cabina acristalada y cuatro ruedas.
 *
 * No es un modelo de catálogo, pero tiene las proporciones correctas y, sobre
 * todo, vidrio: en los renders es el reflejo del parabrisas lo que hace que el
 * auto se lea como un auto y no como una caja. El eje largo apunta en Z.
 * @param {string} bodyColor - Color de la carrocería.
 * @returns {THREE.Group} Auto, con las ruedas apoyadas en y = 0.
 * @example
 * root.add(createCar('#2f3338'));
 */
export function createCar(bodyColor) {
  const group = new THREE.Group();
  const floor = CAR_WHEEL_RADIUS + 0.06;

  const bodyMaterial = standard(bodyColor, { roughness: 0.32, metalness: 0.55 });
  group.add(
    box([CAR_WIDTH, CAR_BODY_HEIGHT, CAR_LENGTH], bodyMaterial, [
      0,
      floor + CAR_BODY_HEIGHT / 2,
      0,
    ])
  );

  // Cabina: más angosta y corta que el cuerpo, corrida hacia atrás.
  const glassMaterial = standard('#1d2d38', { roughness: 0.08, metalness: 0.9 });
  group.add(
    box([CAR_WIDTH * 0.88, 0.52, CAR_LENGTH * 0.46], glassMaterial, [
      0,
      floor + CAR_BODY_HEIGHT + 0.26,
      -0.25,
    ])
  );
  // Techo sólido sobre la cabina: remata el vidrio y recibe el sol.
  group.add(
    box([CAR_WIDTH * 0.8, 0.07, CAR_LENGTH * 0.34], bodyMaterial, [
      0,
      floor + CAR_BODY_HEIGHT + 0.52,
      -0.3,
    ])
  );

  group.add(createContactShadow(CAR_WIDTH * 1.5, CAR_LENGTH * 1.25));

  const wheelGeometry = new THREE.CylinderGeometry(
    CAR_WHEEL_RADIUS,
    CAR_WHEEL_RADIUS,
    0.22,
    12
  );
  const wheelMaterial = standard('#1a1d20', { roughness: 0.95 });
  [-1.4, 1.4].forEach((z) => {
    [-CAR_WIDTH / 2 + 0.1, CAR_WIDTH / 2 - 0.1].forEach((x) => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, CAR_WHEEL_RADIUS, z);
      wheel.castShadow = true;
      group.add(wheel);
    });
  });

  return group;
}

/** Lado del lienzo de la sombra de contacto, en píxeles. */
const CONTACT_SHADOW_SIDE = 128;

/** Opacidad del centro de la sombra de contacto. */
const CONTACT_SHADOW_ALPHA = 0.46;

/** A qué altura flota la sombra sobre el pavimento, en metros. */
const CONTACT_SHADOW_LIFT = 0.012;

/** @type {THREE.Texture | null} Textura compartida de la mancha de sombra. */
let contactShadowTexture = null;

/**
 * Devuelve la textura de la mancha de sombra, creándola la primera vez.
 *
 * Es un degradado radial en blanco y negro que se reutiliza para todas las
 * sombras de contacto de la escena: una sola textura para decenas de objetos.
 * @returns {THREE.Texture} Mancha radial, opaca en el centro.
 */
function getContactShadowTexture() {
  if (contactShadowTexture) {
    return contactShadowTexture;
  }
  const canvas = document.createElement('canvas');
  canvas.width = CONTACT_SHADOW_SIDE;
  canvas.height = CONTACT_SHADOW_SIDE;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const half = CONTACT_SHADOW_SIDE / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(0.45, 'rgba(0,0,0,0.65)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, CONTACT_SHADOW_SIDE, CONTACT_SHADOW_SIDE);

  contactShadowTexture = new THREE.CanvasTexture(canvas);
  return contactShadowTexture;
}

/**
 * Crea la sombra de contacto que apoya un objeto en el suelo.
 *
 * El mapa de sombra del sol resuelve la sombra proyectada, pero no el
 * oscurecimiento inmediato bajo un vehículo o un árbol, que es lo que hace que
 * el objeto pese sobre el pavimento en vez de flotar encima. Es un plano con
 * una mancha radial: cuesta una textura compartida y nada más.
 * @param {number} width - Ancho de la mancha, en metros.
 * @param {number} depth - Fondo de la mancha, en metros.
 * @returns {THREE.Mesh} Plano horizontal con la mancha, listo para añadir.
 * @example
 * truck.add(createContactShadow(3.2, 14));
 */
export function createContactShadow(width, depth) {
  const material = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: CONTACT_SHADOW_ALPHA,
    depthWrite: false,
    // No la toca la niebla: es un apaño de sombreado, no un objeto del mundo.
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = CONTACT_SHADOW_LIFT;
  mesh.renderOrder = 1;
  return mesh;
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

/** Lado del lienzo de las parcelas del valle, en píxeles. */
const FARMLAND_CANVAS_SIDE = 2048;

/** Cuántas parcelas se reparten por el valle. */
const FARMLAND_PARCEL_COUNT = 150;

/**
 * Tonos de las parcelas del valle de Salcajá.
 *
 * No es pasto parejo: es milpa en distintos estados, potrero seco, tierra
 * arada y rastrojo. Esa mezcla de verdes y ocres es lo que hace que el valle
 * se lea como campo trabajado y no como una alfombra.
 */
const FARMLAND_TONES = [
  '#8d9a5a',
  '#9fa864',
  '#7d8c50',
  '#b0a473',
  '#a89363',
  '#6f8248',
  '#c0b183',
  '#94875c',
  '#7a8a56',
  '#ab9c6d',
];

/** Color de los linderos entre parcelas: setos y cercos vivos. */
const FARMLAND_HEDGE = 'rgba(70, 84, 52, 0.55)';

/** Radio del claro central (fracción del lienzo) donde va el parque. */
const FARMLAND_CLEARING = 0.062;

/** Radio donde el claro ya se fundió del todo con las parcelas. */
const FARMLAND_CLEARING_FADE = 0.098;

/**
 * Dibuja una parcela como un cuadrilátero irregular.
 *
 * Los linderos reales no son rectángulos perfectos: siguen el terreno. Cuatro
 * esquinas desplazadas bastan para que ninguna parcela se lea como una celda
 * de cuadrícula.
 * @param {CanvasRenderingContext2D} context - Contexto del lienzo.
 * @param {number} index - Número de parcela, que fija su forma y color.
 * @returns {void}
 */
function drawParcel(context, index) {
  // Reparto fijo (no aleatorio): el valle es siempre el mismo.
  const x = ((index * 0.7548777 + 0.13) % 1) * FARMLAND_CANVAS_SIDE;
  const y = ((index * 0.5698403 + 0.41) % 1) * FARMLAND_CANVAS_SIDE;
  const width = (90 + Math.abs(Math.sin(index * 1.9)) * 210) * 1;
  const depth = (70 + Math.abs(Math.sin(index * 2.7)) * 180) * 1;
  const tilt = Math.sin(index * 0.8) * 0.22;

  context.save();
  context.translate(x, y);
  context.rotate(tilt);
  context.beginPath();
  context.moveTo(-width / 2, -depth / 2);
  context.lineTo(width / 2 + Math.sin(index * 3.3) * 18, -depth / 2);
  context.lineTo(width / 2, depth / 2 + Math.sin(index * 4.1) * 14);
  context.lineTo(-width / 2 + Math.sin(index * 5.2) * 16, depth / 2);
  context.closePath();
  context.fillStyle = FARMLAND_TONES[index % FARMLAND_TONES.length];
  context.fill();
  context.strokeStyle = FARMLAND_HEDGE;
  context.lineWidth = 2.5;
  context.stroke();
  context.restore();
}

/**
 * Crea el manto de parcelas que llena el valle alrededor del parque.
 *
 * Sin él, el parque queda en medio de una pradera infinita y pareja: el ojo lo
 * lee como maqueta al instante. El valle de Salcajá es campo parcelado hasta el
 * pie de los cerros. Es un solo plano con un dibujo de lienzo y un claro al
 * centro, por donde asoma el terreno propio del parque.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {number} size - Lado del manto, en metros (el mismo del terreno).
 * @returns {THREE.Mesh} Manto de parcelas, listo para apoyar sobre el terreno.
 * @example
 * root.add(createFarmland(registry, groundSize));
 */
export function createFarmland(registry, size) {
  const canvas = document.createElement('canvas');
  canvas.width = FARMLAND_CANVAS_SIDE;
  canvas.height = FARMLAND_CANVAS_SIDE;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));

  for (let index = 0; index < FARMLAND_PARCEL_COUNT; index += 1) {
    drawParcel(context, index);
  }

  // Claro central: el parque se asienta sobre su propio terreno, y el borde se
  // funde para que no aparezca un anillo recortado.
  const center = FARMLAND_CANVAS_SIDE / 2;
  const clearing = context.createRadialGradient(
    center,
    center,
    FARMLAND_CANVAS_SIDE * FARMLAND_CLEARING,
    center,
    center,
    FARMLAND_CANVAS_SIDE * FARMLAND_CLEARING_FADE
  );
  clearing.addColorStop(0, 'rgba(0, 0, 0, 1)');
  clearing.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = clearing;
  context.fillRect(0, 0, FARMLAND_CANVAS_SIDE, FARMLAND_CANVAS_SIDE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  registry.track(texture);

  // Las parcelas siguen el mismo relieve que el terreno: si no, el manto
  // atravesaba las lomas y aparecían recortes flotando.
  const geometry = new THREE.PlaneGeometry(size, size, VALLEY_SEGMENTS, VALLEY_SEGMENTS);
  shapeValley(geometry, size);

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      roughness: 1,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/** Cuántos tramos lleva el terreno por lado: suficiente para un relieve suave. */
export const VALLEY_SEGMENTS = 96;

/** Hasta dónde el terreno es plano, como fracción de su lado. */
const VALLEY_FLAT = 0.07;

/** Dónde el relieve ya alcanza toda su altura, como fracción del lado. */
const VALLEY_RAMP = 0.34;

/** Altura máxima de las lomas del valle, en metros. */
const VALLEY_RELIEF = 11;

/**
 * Ondula el terreno fuera de la plataforma del parque.
 *
 * Un valle real no es una mesa: tiene lomas largas y hondonadas. El terreno
 * perfectamente plano hasta el horizonte era lo que más delataba la maqueta en
 * las vistas a ras de suelo. La plataforma del parque se deja intacta —está
 * nivelada en obra— y el relieve crece hacia afuera.
 * @param {THREE.PlaneGeometry} geometry - Malla del terreno, antes de girarla.
 * @param {number} size - Lado del terreno, en metros.
 * @returns {void}
 * @example
 * shapeValley(geometry, groundSize);
 */
export function shapeValley(geometry, size) {
  const position = geometry.attributes.position;
  const flat = size * VALLEY_FLAT;
  const ramp = size * VALLEY_RAMP;

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const distance = Math.hypot(x, y);
    // Rampa suave: sin ella aparecía un escalón en el borde de la plataforma.
    const reach = THREE.MathUtils.smoothstep(distance, flat, ramp);
    // Tres ondas cruzadas de distinta escala: lomas largas y pliegues cortos.
    const relief =
      Math.sin(x * 0.0042 + 1.3) * Math.cos(y * 0.0037) * 0.6 +
      Math.sin(x * 0.0115 - 0.7) * Math.cos(y * 0.0098 + 2.1) * 0.28 +
      Math.sin(x * 0.0271) * Math.cos(y * 0.0233 - 1.1) * 0.12;
    position.setZ(index, relief * reach * VALLEY_RELIEF);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}
