// @ts-check

/**
 * warehouse-nave.js — La nave de Fase 2: cuatro bodegas en un solo volumen.
 *
 * Los renders oficiales y la planta de conjunto muestran que las cuatro bodegas
 * no son edificios sueltos, sino **módulos contiguos de una misma nave** con un
 * techo a dos aguas continuo cuya cumbrera corre a lo largo del edificio. Este
 * módulo construye esa nave: muros, techo nervado, fascia de alero, cumbrera, y
 * la fachada de cada módulo (portón seccional, marquesina, puerta peatonal,
 * ventana y número pintado).
 *
 * Cada módulo conserva su propio material de techo y su contorno, de modo que
 * `userData.setState` puede resaltarlo sin tocar a los demás.
 *
 * Sistema de coordenadas: la nave corre a lo largo del eje X, su fachada
 * (frente) está en `z = 0` y el fondo en `z = -NAVE_DEPTH`. La vía interna queda
 * en el lado positivo de Z.
 *
 * @module three/site-map-3d/models/warehouse-nave
 */

import * as THREE from 'three';
import {
  createGroundTexture,
  createNumberPlateTexture,
  createRollUpDoorTexture,
  createRoofRibTexture,
} from './site-textures.js';

/**
 * Fondo de la nave, en metros.
 *
 * Las áreas de cada bodega son dato confirmado del cliente; el fondo no lo es.
 * Se toma de la proporción largo/fondo de la planta de conjunto oficial, que da
 * una nave de unos 30 m de fondo. Es una aproximación ilustrativa, coherente con
 * el aviso "Áreas sujetas a cambios finales".
 */
/** Grano del repello de los muros: tonos casi iguales, solo para el relieve. */
const WALL_GRAIN = {
  base: '#eef0ef',
  tones: ['#e7e9e8', '#f3f5f4'],
  repeat: 10,
};

export const NAVE_DEPTH = 30;

/** Altura libre al hombro, en metros (dato confirmado). */
export const WALL_HEIGHT = 5;

/** Altura a cumbrera, en metros (dato confirmado). */
export const RIDGE_HEIGHT = 9;

/** Vuelo del alero más allá del muro, en metros. */
const EAVE_OVERHANG = 1.2;

/** Espesor de las aguas del techo, en metros. */
const ROOF_THICKNESS = 0.3;

/** Medidas del portón seccional de carga, en metros. */
const DOOR = { width: 4.6, height: 4.2 };

/** Separación de los paneles respecto al plano del muro, en metros. */
const FACADE_OFFSET = 0.06;

/**
 * Crea un material estándar opaco.
 * @param {number | string} color - Color base.
 * @param {{ roughness?: number, metalness?: number, map?: THREE.Texture,
 *   bumpMap?: THREE.Texture, bumpScale?: number , envMapIntensity?: number}} [options] - Ajustes.
 * @returns {THREE.MeshStandardMaterial} Material listo.
 */
function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0,
    bumpMap: options.bumpMap ?? null,
    bumpScale: options.bumpScale ?? 1,
    map: options.map ?? null,
    envMapIntensity: options.envMapIntensity ?? 1,
  });
}

/**
 * Crea una caja con sombras activadas.
 * @param {[number, number, number]} size - Ancho, alto y fondo.
 * @param {THREE.Material} material - Material de la caja.
 * @param {[number, number, number]} position - Posición del centro.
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
 * Crea un panel plano pegado a la fachada (portón, ventana, placa).
 * @param {number} width - Ancho del panel.
 * @param {number} height - Alto del panel.
 * @param {THREE.Material} material - Material del panel.
 * @param {number} x - Posición X respecto al centro del módulo.
 * @param {number} y - Altura del centro del panel.
 * @param {number} [z] - Separación respecto al muro (por defecto, la estándar).
 * @returns {THREE.Mesh} Panel orientado hacia la vía.
 */
function facadePanel(width, height, material, x, y, z = FACADE_OFFSET) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** Radio del canalón de alero, en metros. */
const GUTTER_RADIUS = 0.17;

/** Radio de la bajante de agua pluvial, en metros. */
const DOWNPIPE_RADIUS = 0.09;

/** Separación de la bajante respecto a la esquina del módulo, en metros. */
const DOWNPIPE_INSET = 0.4;

/**
 * Agrega el canalón del alero y sus dos bajantes a un agua del techo.
 *
 * Es el detalle que más delata una maqueta cuando falta: una nave industrial
 * real recoge el agua del techo y la baja por tubo junto a la esquina. Dos
 * cilindros bastan para que el alero deje de leerse como una tabla cortada.
 * @param {THREE.Group} group - Grupo del techo al que se agregan.
 * @param {number} width - Ancho del módulo, en metros.
 * @param {number} eaveY - Altura del alero, en metros.
 * @param {number} eaveZ - Posición en Z del borde del alero, en metros.
 * @param {number} side - 1 para el agua del frente, -1 para la del fondo.
 * @param {THREE.Material} material - Material metálico del herraje.
 * @returns {void}
 */
function addRainwaterGoods(group, width, eaveY, eaveZ, side, material) {
  const gutter = new THREE.Mesh(
    new THREE.CylinderGeometry(GUTTER_RADIUS, GUTTER_RADIUS, width, 10, 1, true),
    material
  );
  gutter.rotation.z = Math.PI / 2;
  gutter.position.set(0, eaveY - 0.3, eaveZ + side * GUTTER_RADIUS);
  gutter.castShadow = true;
  group.add(gutter);

  // La bajante corre pegada al muro, no bajo el alero: el codo la trae desde
  // el canalón hasta la fachada, que es como se arma en obra.
  const wallZ = side === 1 ? DOWNPIPE_RADIUS : -NAVE_DEPTH - DOWNPIPE_RADIUS;
  const gutterZ = eaveZ + side * GUTTER_RADIUS;
  const pipeHeight = eaveY - 0.5;

  for (const edge of [-1, 1]) {
    const x = edge * (width / 2 - DOWNPIPE_INSET);
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(DOWNPIPE_RADIUS, DOWNPIPE_RADIUS, pipeHeight, 8),
      material
    );
    pipe.position.set(x, pipeHeight / 2, wallZ);
    pipe.castShadow = true;
    group.add(pipe);

    const elbowLength = Math.abs(gutterZ - wallZ);
    const elbow = new THREE.Mesh(
      new THREE.CylinderGeometry(DOWNPIPE_RADIUS, DOWNPIPE_RADIUS, elbowLength, 8),
      material
    );
    elbow.rotation.x = Math.PI / 2;
    elbow.position.set(x, pipeHeight, (gutterZ + wallZ) / 2);
    group.add(elbow);
  }
}

/**
 * Construye las dos aguas del techo de un módulo, con su fascia y su cumbrera.
 * @param {number} width - Ancho del módulo.
 * @param {THREE.MeshStandardMaterial} roofMaterial - Material (compartido por las dos aguas).
 * @param {THREE.MeshStandardMaterial} fasciaMaterial - Material de la fascia del alero.
 * @param {ReturnType<typeof import('../config.js').getPalette>} palette - Paleta del mapa.
 * @returns {THREE.Group} Grupo del techo.
 */
function createRoof(width, roofMaterial, fasciaMaterial, palette) {
  const group = new THREE.Group();
  const hardwareMaterial = standard('#9aa1a6', { roughness: 0.38, metalness: 0.65 });
  const halfDepth = NAVE_DEPTH / 2;
  const rise = RIDGE_HEIGHT - WALL_HEIGHT;
  const angle = Math.atan2(rise, halfDepth);
  const slopeLength = Math.hypot(halfDepth, rise) + EAVE_OVERHANG;

  // Desplazamiento del alero más allá del muro, siguiendo la pendiente.
  const overhangZ = EAVE_OVERHANG * Math.cos(angle);
  const overhangY = EAVE_OVERHANG * Math.sin(angle);
  const eaveZ = overhangZ;
  const eaveY = WALL_HEIGHT - overhangY;

  [1, -1].forEach((side) => {
    // side = 1: agua del frente (hacia la vía); side = -1: agua del fondo.
    // El extremo del alero y la cumbrera definen el centro y el giro del agua.
    const eaveEndZ = side === 1 ? eaveZ : -NAVE_DEPTH - eaveZ;
    const slope = new THREE.Mesh(
      new THREE.BoxGeometry(width, ROOF_THICKNESS, slopeLength),
      roofMaterial
    );
    slope.position.set(0, (RIDGE_HEIGHT + eaveY) / 2, (-halfDepth + eaveEndZ) / 2);
    slope.rotation.x = side === 1 ? angle : -angle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    group.add(slope);

    // Fascia del alero: la banda oscura (o ámbar) visible en los renders.
    group.add(box([width, 0.46, 0.22], fasciaMaterial, [0, eaveY - 0.1, eaveEndZ]));
    addRainwaterGoods(group, width, eaveY, eaveEndZ, side, hardwareMaterial);
  });

  // Caballete de cumbrera.
  group.add(
    box([width, 0.26, 1.3], standard(palette.ink, { roughness: 0.5, metalness: 0.3 }), [
      0,
      RIDGE_HEIGHT + 0.12,
      -halfDepth,
    ])
  );

  return group;
}

/**
 * Construye la fachada de un módulo: portón, marquesina, puerta peatonal,
 * ventana, número pintado y la banda horizontal alta del muro.
 * @param {object} params - Dependencias.
 * @param {number} params.width - Ancho del módulo.
 * @param {import('../../../data/warehouses.js').Warehouse} params.warehouse - Datos de la bodega.
 * @param {ReturnType<typeof import('../config.js').getPalette>} params.palette - Paleta.
 * @param {import('./site-textures.js').TextureRegistry} params.registry - Registro de texturas.
 * @param {THREE.Texture} params.doorTexture - Textura de lamas del portón.
 * @returns {THREE.Group} Grupo de la fachada.
 */
function createFacade({ width, warehouse, palette, registry, doorTexture }) {
  const group = new THREE.Group();

  // Marco del portón, ligeramente saliente; el portón se monta por delante.
  const FRAME_DEPTH = 0.26;
  group.add(
    box(
      [DOOR.width + 0.5, DOOR.height + 0.36, FRAME_DEPTH],
      standard(palette.silver, { roughness: 0.8 }),
      [0, DOOR.height / 2, FRAME_DEPTH / 2 - 0.08]
    )
  );
  group.add(
    facadePanel(
      DOOR.width,
      DOOR.height,
      // Lámina galvanizada: un portón blanco se fundía con el muro y la
      // fachada se leía como una losa lisa a cualquier distancia.
      standard('#8d949a', { roughness: 0.45, metalness: 0.4, map: doorTexture }),
      0,
      DOOR.height / 2,
      FRAME_DEPTH + 0.02
    )
  );

  // Marquesina sobre el portón.
  group.add(
    box(
      [DOOR.width + 1.6, 0.22, 1.5],
      standard('#6f767c', { roughness: 0.55, metalness: 0.35 }),
      [0, DOOR.height + 0.35, 0.72]
    )
  );

  // Puerta peatonal y ventana de oficina, al costado del portón.
  const sideOffset = Math.min(width / 2 - 2.5, DOOR.width / 2 + 3.2);
  // Vidrio: muy liso y metálico, con el entorno subido. Lo que lo hace leer
  // como vidrio no es el color sino el reflejo del cielo y del suelo.
  const glass = standard('#2b3d44', {
    roughness: 0.06,
    metalness: 0.95,
    envMapIntensity: 2.1,
  });
  group.add(facadePanel(1.1, 2.3, glass, sideOffset, 1.15));
  group.add(facadePanel(2.4, 1.3, glass, sideOffset + 2.4, 2.9));

  // Número pintado en la fachada, del lado contrario.
  const plate = new THREE.MeshStandardMaterial({
    map: createNumberPlateTexture(
      registry,
      warehouse.number,
      warehouse.status === 'available'
    ),
    transparent: true,
    roughness: 0.9,
  });
  group.add(facadePanel(2.4, 1.6, plate, -(sideOffset + 0.6), 3.4));

  // Banda horizontal alta, como en el render.
  group.add(
    box([width, 0.28, 0.12], standard(palette.silver, { roughness: 0.7 }), [
      0,
      WALL_HEIGHT - 0.75,
      0.07,
    ])
  );

  return group;
}

/**
 * Resultado de construir la nave.
 * @typedef {object} NaveResult
 * @property {THREE.Group} group - Grupo con toda la nave.
 * @property {Map<string, THREE.Object3D>} warehouses - Módulos por id de bodega.
 * @property {NaveLayout} layout - Medidas para colocar pavimento y cámara.
 */

/**
 * Medidas de la nave ya construida.
 * @typedef {object} NaveLayout
 * @property {number} length - Largo total de la nave, en metros.
 * @property {number} depth - Fondo de la nave, en metros.
 * @property {number[]} moduleCenters - Centro X de cada módulo (mundo).
 * @property {number[]} moduleEdges - Límites entre módulos, desde el extremo oeste.
 * @property {number[]} doorOffsets - Centro de cada portón, desde el extremo oeste.
 */

/**
 * Construye la nave completa de Fase 2.
 * @param {object} params - Dependencias.
 * @param {import('../../../data/warehouses.js').Warehouse[]} params.warehouses - Bodegas, de la 01 a la 04.
 * @param {ReturnType<typeof import('../config.js').getPalette>} params.palette - Paleta del mapa.
 * @param {import('./site-textures.js').TextureRegistry} params.registry - Registro de texturas.
 * @returns {NaveResult} Nave lista para agregar al parque.
 * @example
 * const nave = buildWarehouseNave({ warehouses, palette, registry });
 * root.add(nave.group);
 */
export function buildWarehouseNave({ warehouses, palette, registry }) {
  const group = new THREE.Group();
  /** @type {Map<string, THREE.Object3D>} */
  const warehouseMap = new Map();

  const widths = warehouses.map((warehouse) => warehouse.areaSquareMeters / NAVE_DEPTH);
  const length = widths.reduce((sum, width) => sum + width, 0);

  const roofTexture = createRoofRibTexture(registry);
  const doorTexture = createRollUpDoorTexture(registry);
  const wallTexture = createGroundTexture(
    registry,
    WALL_GRAIN.base,
    WALL_GRAIN.tones,
    WALL_GRAIN.repeat
  );

  /** @type {number[]} */
  const moduleCenters = [];
  /** @type {number[]} */
  const moduleEdges = [];
  /** @type {number[]} */
  const doorOffsets = [];

  // La planta oficial coloca la Bodega 01 en el extremo este (junto al acceso),
  // así que se recorre el arreglo al revés para sembrar de oeste a este.
  let cursorX = -length / 2;
  const placement = warehouses.map((warehouse, index) => ({
    warehouse,
    width: widths[index],
  }));
  placement.reverse();

  placement.forEach(({ warehouse, width }, order) => {
    const centerX = cursorX + width / 2;
    const module = createModule({
      warehouse,
      width,
      palette,
      registry,
      doorTexture,
      roofTexture,
      wallTexture,
    });
    module.position.x = centerX;
    group.add(module);
    warehouseMap.set(warehouse.id, module);

    moduleCenters.push(centerX);
    doorOffsets.push(centerX + length / 2);
    if (order > 0) {
      moduleEdges.push(cursorX + length / 2);
    }
    cursorX += width;
  });

  group.add(...createGableEnds(length));
  group.add(createPlinth(length));
  group.add(...createModuleJoints(moduleEdges, length));

  return {
    group,
    warehouses: warehouseMap,
    layout: { length, depth: NAVE_DEPTH, moduleCenters, moduleEdges, doorOffsets },
  };
}

/** Alto del zócalo de concreto al pie de la nave, en metros. */
const PLINTH_HEIGHT = 0.95;

/**
 * Crea el zócalo de concreto visto al pie de la fachada.
 *
 * Sin él la pared blanca nace directamente del asfalto y el edificio parece
 * recortado y pegado encima del suelo. El zócalo es lo que lo apoya, y además
 * da la franja oscura que separa muro de pavimento en todos los renders.
 * @param {number} length - Largo de la nave, en metros.
 * @returns {THREE.Mesh} Zócalo, sobresaliendo levemente del muro.
 * @example
 * group.add(createPlinth(160));
 */
function createPlinth(length) {
  return box(
    [length, PLINTH_HEIGHT, NAVE_DEPTH + 0.18],
    standard('#8e8e8a', { roughness: 0.95 }),
    [0, PLINTH_HEIGHT / 2, -NAVE_DEPTH / 2]
  );
}

/** Ancho de la junta vertical entre módulos, en metros. */
const JOINT_WIDTH = 0.14;

/**
 * Crea las juntas verticales que separan un módulo del siguiente.
 *
 * Una fachada continua de ciento sesenta metros sin una sola línea vertical no
 * existe en obra: la nave se construye por módulos y la junta se ve. Es además
 * lo que deja leer de un vistazo dónde empieza y termina cada bodega.
 * @param {number[]} moduleEdges - Posiciones X de los bordes entre módulos.
 * @param {number} length - Largo de la nave, en metros (para centrar).
 * @returns {THREE.Mesh[]} Juntas listas para añadir.
 */
function createModuleJoints(moduleEdges, length) {
  const material = standard('#9aa0a2', { roughness: 0.9 });
  return moduleEdges.map((edge) =>
    box([JOINT_WIDTH, WALL_HEIGHT - PLINTH_HEIGHT, 0.1], material, [
      edge - length / 2,
      PLINTH_HEIGHT + (WALL_HEIGHT - PLINTH_HEIGHT) / 2,
      0.05,
    ])
  );
}

/** Opacidad del contorno dorado cuando la bodega está seleccionada. */
const OUTLINE_OPACITY_SELECTED = 0.95;

/** Opacidad del contorno dorado cuando el puntero solo pasa por encima. */
const OUTLINE_OPACITY_HOVER = 0.42;

/** Cuánta luz cálida recibe la lámina del techo al pasar el puntero. */
const HOVER_EMISSIVE_STRENGTH = 0.07;

/** Cuánta luz cálida recibe la lámina del techo al quedar seleccionada. */
const SELECTED_EMISSIVE_STRENGTH = 0.16;

/**
 * Dibuja el contorno dorado de un módulo siguiendo su silueta real.
 *
 * Un contorno de caja delataba el truco: marcaba aristas donde el edificio no
 * las tiene. Este sigue el prisma a dos aguas (zócalo, esquinas, aleros,
 * hastiales y cumbrera), así que el resaltado se lee como arquitectura.
 * @param {number} width - Ancho del módulo, en metros.
 * @param {number} color - Color del contorno (champán de la identidad).
 * @returns {THREE.LineSegments} Contorno oculto, listo para encenderse.
 */
function createModuleOutline(width, color) {
  const halfWidth = width / 2;
  const front = 0;
  const back = -NAVE_DEPTH;
  const middle = -NAVE_DEPTH / 2;

  /** @type {number[]} */
  const points = [];
  /**
   * Agrega una arista al contorno.
   * @param {number[]} from - Punto inicial `[x, y, z]`.
   * @param {number[]} to - Punto final `[x, y, z]`.
   * @returns {void}
   */
  const edge = (from, to) => {
    points.push(...from, ...to);
  };

  for (const side of [-1, 1]) {
    const x = side * halfWidth;
    // Zócalo, esquinas verticales y los dos faldones del hastial.
    edge([x, 0, front], [x, 0, back]);
    edge([x, 0, front], [x, WALL_HEIGHT, front]);
    edge([x, 0, back], [x, WALL_HEIGHT, back]);
    edge([x, WALL_HEIGHT, front], [x, RIDGE_HEIGHT, middle]);
    edge([x, WALL_HEIGHT, back], [x, RIDGE_HEIGHT, middle]);
  }
  // Aleros y cumbrera, a lo largo de la nave.
  edge([-halfWidth, WALL_HEIGHT, front], [halfWidth, WALL_HEIGHT, front]);
  edge([-halfWidth, WALL_HEIGHT, back], [halfWidth, WALL_HEIGHT, back]);
  edge([-halfWidth, RIDGE_HEIGHT, middle], [halfWidth, RIDGE_HEIGHT, middle]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));

  const outline = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: OUTLINE_OPACITY_SELECTED,
      depthWrite: false,
    })
  );
  outline.visible = false;
  outline.renderOrder = 2;
  return outline;
}

/**
 * Construye un módulo (una bodega) con su estado visual.
 * @param {object} params - Dependencias.
 * @param {import('../../../data/warehouses.js').Warehouse} params.warehouse - Datos de la bodega.
 * @param {number} params.width - Ancho del módulo, en metros.
 * @param {ReturnType<typeof import('../config.js').getPalette>} params.palette - Paleta.
 * @param {import('./site-textures.js').TextureRegistry} params.registry - Registro de texturas.
 * @param {THREE.Texture} params.doorTexture - Textura del portón.
 * @param {THREE.Texture} params.roofTexture - Textura nervada del techo.
 * @param {THREE.Texture} params.wallTexture - Grano del repello de los muros.
 * @returns {THREE.Group} Módulo con `userData.warehouseId` y `userData.setState`.
 */
function createModule({
  warehouse,
  width,
  palette,
  registry,
  doorTexture,
  roofTexture,
  wallTexture,
}) {
  const group = new THREE.Group();
  const isAvailable = warehouse.status === 'available';

  // Lámina de acero azulada, como la de los renders, no blanca.
  const roofMaterial = standard('#c3cad1', { roughness: 0.46, metalness: 0.45 });
  roofMaterial.map = roofTexture.clone();
  roofMaterial.map.repeat.set(width / 2, NAVE_DEPTH / 2);
  registry.track(roofMaterial.map);

  const fasciaMaterial = standard(isAvailable ? palette.amber : palette.ink, {
    roughness: 0.5,
    metalness: 0.2,
  });

  // Repello con grano: una pared de color liso es lo primero que se ve falso.
  const wallMaterial = standard('#eef0ef', {
    roughness: 0.92,
    bumpMap: wallTexture,
    bumpScale: 0.12,
  });
  const walls = box([width, WALL_HEIGHT, NAVE_DEPTH], wallMaterial, [
    0,
    WALL_HEIGHT / 2,
    -NAVE_DEPTH / 2,
  ]);
  group.add(walls);

  group.add(createRoof(width, roofMaterial, fasciaMaterial, palette));
  group.add(createFacade({ width, warehouse, palette, registry, doorTexture }));

  // Junta entre bodegas, marcada en la fachada.
  group.add(
    box([0.14, WALL_HEIGHT, 0.14], standard(palette.silver, { roughness: 0.7 }), [
      -width / 2,
      WALL_HEIGHT / 2,
      0.08,
    ])
  );

  const outline = createModuleOutline(width, palette.champagne);
  group.add(outline);

  const outlineMaterial = /** @type {THREE.LineBasicMaterial} */ (outline.material);
  // El resaltado es solo luz: el techo conserva su lámina y su textura. Teñirlo
  // convertía el módulo en un bloque de color y delataba la maqueta.
  const hoverEmissive = new THREE.Color(palette.champagne).multiplyScalar(
    HOVER_EMISSIVE_STRENGTH
  );
  const selectedEmissive = new THREE.Color(palette.champagne).multiplyScalar(
    SELECTED_EMISSIVE_STRENGTH
  );
  const noEmissive = new THREE.Color(0x000000);

  /**
   * Cambia la apariencia del módulo según su estado.
   * @param {'default' | 'hover' | 'selected'} state - Estado visual.
   * @returns {void}
   */
  function setState(state) {
    outline.visible = state !== 'default';
    outlineMaterial.opacity =
      state === 'selected' ? OUTLINE_OPACITY_SELECTED : OUTLINE_OPACITY_HOVER;
    roofMaterial.emissive.copy(
      state === 'selected'
        ? selectedEmissive
        : state === 'hover'
          ? hoverEmissive
          : noEmissive
    );
  }

  group.userData = { warehouseId: warehouse.id, setState };
  return group;
}

/**
 * Crea los dos muros de remate (hastiales) con su triángulo bajo la cumbrera.
 * @param {number} length - Largo total de la nave.
 * @returns {THREE.Mesh[]} Los dos hastiales.
 */
function createGableEnds(length) {
  const THICKNESS = 0.35;
  const rise = RIDGE_HEIGHT - WALL_HEIGHT;
  const shape = new THREE.Shape();
  shape.moveTo(-NAVE_DEPTH / 2, 0);
  shape.lineTo(NAVE_DEPTH / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
  });
  const material = standard('#e6e9e8', { roughness: 0.92 });

  return [-1, 1].map((side) => {
    const mesh = new THREE.Mesh(geometry.clone(), material);
    mesh.rotation.y = Math.PI / 2;
    // La extrusión crece hacia +X: en el extremo este se retrae para no sobresalir.
    mesh.position.set(
      (side * length) / 2 - (side > 0 ? THICKNESS : 0),
      WALL_HEIGHT,
      -NAVE_DEPTH / 2
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  });
}
