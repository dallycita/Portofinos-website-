// @ts-check

/**
 * procedural-model.js — Modelo del parque construido por código.
 *
 * Reproduce la planta de conjunto oficial de Portofino: la nave de Fase 2 con
 * sus cuatro bodegas contiguas (Bodega 01 al este, junto al acceso), el andén y
 * las bahías de parqueo señalizadas frente a los portones, la vía interna de
 * doble sentido, el patio de maniobras, la nave de la fase existente, la garita
 * de control y la Autopista Los Altos.
 *
 * Las áreas de cada bodega son dato confirmado del cliente; las distancias del
 * urbanismo (fondos de calle, retiros) se toman de la proporción de la planta
 * oficial y son ilustrativas, como advierte el aviso legal del sitio.
 *
 * Sistema de coordenadas: la nave corre a lo largo de X con su fachada en
 * `z = 0`; la vía interna y el resto del parque quedan en Z positivo; la
 * autopista corre norte–sur en el extremo este.
 *
 * @module three/site-map-3d/models/procedural-model
 */

import * as THREE from 'three';
import { getPalette } from '../config.js';
import { createSkyDome } from '../scene.js';
import { warehouses } from '../../../data/warehouses.js';
import {
  createApronTexture,
  createGroundTexture,
  createTextureRegistry,
} from './site-textures.js';
import { buildWarehouseNave, NAVE_DEPTH, WALL_HEIGHT } from './warehouse-nave.js';
import {
  createExistingPhase,
  createGuardHouse,
  createHighway,
  createLightPole,
  createPavement,
  createPerimeterWall,
  createDistantHills,
  createFarmland,
  createTreeBelt,
  shapeValley,
  VALLEY_SEGMENTS,
  createCurb,
  createTruck,
  createCar,
  CAR_BODY_COLORS,
} from './site-props.js';

/** Fondo de cada franja pavimentada frente a las bodegas, en metros. */
/**
 * Separación vertical entre capas de pavimento, en metros. Todas las losas
 * estaban a la misma altura y se peleaban por el mismo plano de profundidad:
 * al moverse la cámara aparecían y desaparecían líneas de la nada. Cada losa
 * va ahora en su propia cota, imperceptible a la vista.
 */
/** Largo de referencia del pavimento, para repetir su grano, en metros. */
const PAVEMENT_SPAN = 180;

/** Media anchura libre a cada lado de la vía de acceso, en metros. */
const ACCESS_CLEARANCE = 22;

/** Separación del cinturón de árboles respecto al muro, en metros. */
const TREE_BELT_MARGIN = 10;

/** Cuánto se levanta el bordillo sobre su losa, en metros. */
const CURB_LIFT = 0.01;

/** Distancia a la que se levanta el telón de cerros, en metros. */
const HORIZON_RADIUS = 560;

/** Césped: color de fondo, manchas y lado de la baldosa de textura, en metros. */
const GRASS = {
  // El campo alrededor del parque es rastrojo del altiplano en seca: ocres y
  // pajizos con manchones verdes, no una alfombra verde pareja. Un verde
  // uniforme es lo primero que delata una maqueta.
  base: '#a79560',
  tones: ['#b8a771', '#8f8450', '#c2b184', '#7d8a55', '#9d9a63', '#6f7f4a'],
  // Baldosa grande: con baldosas chicas la repetición se ve como una cuadrícula
  // en la lejanía, que es peor que un color plano.
  tile: 34,
  relief: 0.9,
};

/** Hormigón: color, manchas, baldosa en metros y relieve del grano. */
const CONCRETE = {
  base: '#b4b8b6',
  tones: ['#a7aba9', '#c0c3c1', '#9ea3a1'],
  tile: 7,
  relief: 0.25,
};

/** Asfalto: color, manchas, baldosa en metros y relieve del grano. */
const ASPHALT = {
  base: '#33373a',
  tones: ['#2b2f32', '#3d4245', '#262a2c'],
  tile: 5,
  relief: 0.35,
};

/**
 * Crea el material de una superficie de pavimento con su grano.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {typeof CONCRETE} surface - Definición de la superficie.
 * @param {number} span - Largo que cubre, en metros, para repetir la baldosa.
 * @returns {THREE.MeshStandardMaterial} Material listo.
 */
function createSurfaceMaterial(registry, surface, span) {
  const texture = createGroundTexture(
    registry,
    surface.base,
    surface.tones,
    span / surface.tile
  );
  return new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: surface.relief,
    roughness: 1,
  });
}

const PAVEMENT_LAYER = 0.015;

/** Cota de cada losa de pavimento, en metros. Ninguna comparte plano. */
const PAVEMENT_Y = {
  apron: 0.02,
  access: 0.02 + PAVEMENT_LAYER,
  patio: 0.02 + PAVEMENT_LAYER * 2,
  road: 0.02 + PAVEMENT_LAYER * 3,
  parking: 0.02 + PAVEMENT_LAYER * 4,
};

const BANDS = { walkway: 3, parking: 8, road: 9 };

/** Fondo total del pavimento frente a la nave, en metros. */
const APRON_DEPTH = BANDS.walkway + BANDS.parking + BANDS.road;

/** Centro de la vía interna, medido desde la fachada, en metros. */
const ROAD_CENTER_Z = BANDS.walkway + BANDS.parking + BANDS.road / 2;

/** Medidas del resto del parque, en metros (ver aviso de cambios finales). */
const SITE = {
  patioWidth: 34,
  roadRunEast: 116,
  existingWidth: 98,
  existingDepth: 60,
  existingGapZ: 6,
  accessRunEast: 35,
  highwayWidth: 20,
  highwayLength: 320,
  highwayGapEast: 18,
  perimeterMargin: 14,
};

/**
 * Estado visual de una bodega en el modelo.
 * @typedef {'default' | 'hover' | 'selected'} WarehouseVisualState
 */

/**
 * Ajustes de iluminación que pide el modelo (el sol apunta al corazón del
 * parque para que las sombras sean nítidas donde importa).
 * @typedef {object} ModelFraming
 * @property {THREE.Vector3} center - Centro de la zona que debe verse.
 * @property {number} radius - Radio de esa zona, en metros.
 */

/**
 * Ajustes de iluminación que pide el modelo.
 * @typedef {object} ModelLighting
 * @property {number} radius - Radio, en metros, que deben cubrir las sombras.
 * @property {THREE.Vector3} focus - Punto al que mira el sol.
 */

/**
 * Resultado de construir un modelo del parque (interfaz común con el loader GLTF).
 * @typedef {object} ParkModel
 * @property {THREE.Object3D} object - Raíz del modelo para agregar a la escena.
 * @property {Map<string, THREE.Object3D>} warehouses - Bodegas por id.
 * @property {number} groundSize - Tamaño aproximado del terreno.
 * @property {ModelLighting} lighting - Cómo iluminar y dónde enfocar las sombras.
 * @property {ModelFraming} framing - Zona de interés para encuadrar la cámara.
 * @property {ParkLandmarks} landmarks - Puntos de referencia para la cámara del recorrido.
 * @property {() => void} dispose - Libera geometrías, materiales y texturas.
 */

/**
 * Puntos de referencia del parque que usa el recorrido 3D guiado por scroll para
 * encuadrar cada etapa. Son coordenadas del mundo.
 * @typedef {object} ParkLandmarks
 * @property {THREE.Vector3} highway - Centro de la Autopista Los Altos.
 * @property {THREE.Vector3} access - Acceso desde la autopista.
 * @property {THREE.Vector3} gate - Garita de control.
 * @property {THREE.Vector3} patio - Patio de maniobras.
 * @property {THREE.Vector3} road - Vía interna de doble sentido.
 * @property {THREE.Vector3} warehouses - Frente de la fila de bodegas.
 */

/**
 * Construye el modelo completo del parque.
 * @returns {ParkModel} Modelo listo para agregar a la escena.
 * @example
 * const model = buildProceduralPark();
 * scene.add(model.object);
 */
export function buildProceduralPark() {
  const palette = getPalette();
  const registry = createTextureRegistry();
  const root = new THREE.Group();

  const nave = buildWarehouseNave({ warehouses, palette, registry });
  root.add(nave.group);

  const halfLength = nave.layout.length / 2;
  const patioStartX = halfLength;
  const patioEndX = patioStartX + SITE.patioWidth;
  const roadEndX = patioEndX + SITE.roadRunEast;
  const accessEndX = roadEndX + SITE.accessRunEast;
  const highwayX = accessEndX + SITE.highwayGapEast;

  addGround(root, registry, { halfLength, highwayX });
  addApron(root, registry, nave.layout);
  addPatioAndRoad(root, registry, { patioStartX, patioEndX, roadEndX, accessEndX });
  addExistingPhase(root, palette, { patioEndX });
  addGateAndHighway(root, registry, palette, { roadEndX, accessEndX, highwayX });
  addTrucks(root, palette, nave.layout);
  addParkedCars(root, nave.layout);
  addLightPoles(root, palette, { halfLength, roadEndX });

  const siteBounds = {
    minX: -halfLength - SITE.perimeterMargin,
    maxX: accessEndX,
    minZ: -NAVE_DEPTH - SITE.perimeterMargin,
    maxZ: SITE.existingGapZ + APRON_DEPTH + SITE.existingDepth + SITE.perimeterMargin,
  };

  root.add(
    createPerimeterWall(palette, {
      ...siteBounds,
      openingZ: ROAD_CENTER_Z,
      openingWidth: BANDS.road + 6,
    })
  );
  // La arboleda no puede invadir la calzada: se dejan libres el corredor de
  // acceso desde la autopista y la franja de la autopista misma.
  root.add(
    createTreeBelt(siteBounds, TREE_BELT_MARGIN, [
      {
        minX: roadEndX - 10,
        maxX: highwayX + SITE.highwayWidth,
        minZ: ROAD_CENTER_Z - ACCESS_CLEARANCE,
        maxZ: ROAD_CENTER_Z + ACCESS_CLEARANCE,
      },
      {
        minX: highwayX - SITE.highwayWidth,
        maxX: highwayX + SITE.highwayWidth,
        minZ: -HORIZON_RADIUS,
        maxZ: HORIZON_RADIUS,
      },
    ])
  );

  // Bordillo amarillo al filo del andén, como en los renders.
  root.add(
    createCurb(nave.layout.length, palette.amber, [
      0,
      PAVEMENT_Y.parking + CURB_LIFT,
      BANDS.walkway + BANDS.parking,
    ])
  );

  const siteWidth = highwayX + SITE.highwayWidth + halfLength + SITE.perimeterMargin;

  // Cerros al fondo: cierran el valle antes de que la neblina se acabe, y la
  // cúpula del cielo por detrás de ellos.
  root.add(createSkyDome(HORIZON_RADIUS * 1.7));
  root.add(createDistantHills(registry, HORIZON_RADIUS));

  return {
    object: root,
    warehouses: nave.warehouses,
    groundSize: siteWidth,
    lighting: {
      radius: nave.layout.length * 0.75,
      focus: new THREE.Vector3(0, 0, -NAVE_DEPTH / 2),
    },
    framing: {
      // La nave y su vía: lo que el visitante viene a ver. La autopista queda
      // fuera del encuadre inicial, pero sigue ahí al alejarse.
      center: new THREE.Vector3(halfLength * 0.1, 0, -NAVE_DEPTH / 2 + APRON_DEPTH / 2),
      radius: nave.layout.length * 0.62,
    },
    landmarks: {
      highway: new THREE.Vector3(highwayX, 0, ROAD_CENTER_Z),
      access: new THREE.Vector3((roadEndX + accessEndX) / 2, 0, ROAD_CENTER_Z),
      gate: new THREE.Vector3(roadEndX, 2, ROAD_CENTER_Z - 6),
      patio: new THREE.Vector3((patioStartX + patioEndX) / 2, 0, APRON_DEPTH / 2),
      road: new THREE.Vector3(halfLength * 0.4, 0, ROAD_CENTER_Z),
      warehouses: new THREE.Vector3(0, WALL_HEIGHT * 0.6, 0),
    },
    dispose() {
      root.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.LineSegments) {
          node.geometry.dispose();
          const material = node.material;
          if (Array.isArray(material)) {
            material.forEach((item) => item.dispose());
          } else {
            material.dispose();
          }
        }
      });
      registry.disposeAll();
    },
  };
}

/**
 * Agrega el terreno natural sobre el que se asienta todo el parque.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {{ halfLength: number, highwayX: number }} bounds - Extensión del sitio.
 * @returns {void}
 */
function addGround(root, registry, bounds) {
  // Muy holgado a propósito: el borde del terreno debe quedar más allá de donde
  // la neblina ya cerró, para que nunca se vea dónde termina el suelo.
  const size = (bounds.highwayX + bounds.halfLength) * 6;
  // Césped moteado: un verde plano delata el polígono a la primera mirada.
  const grass = createGroundTexture(registry, GRASS.base, GRASS.tones, size / GRASS.tile);
  const groundGeometry = new THREE.PlaneGeometry(
    size,
    size,
    VALLEY_SEGMENTS,
    VALLEY_SEGMENTS
  );
  shapeValley(groundGeometry, size);
  const ground = new THREE.Mesh(
    groundGeometry,
    new THREE.MeshStandardMaterial({
      map: grass,
      // El mismo moteado como relieve: la luz rasante marca las matas y el
      // suelo deja de ser una lámina lisa.
      bumpMap: grass,
      bumpScale: GRASS.relief,
      roughness: 1,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(bounds.highwayX / 2, -0.05, 10);
  ground.receiveShadow = true;
  root.add(ground);

  // El valle alrededor es campo parcelado, no pradera: se apoya sobre el
  // terreno y deja un claro al centro para el parque.
  const farmland = createFarmland(registry, size);
  farmland.position.set(bounds.highwayX / 2, -0.04, 10);
  root.add(farmland);
}

/**
 * Agrega el pavimento señalizado frente a la nave: andén con línea amarilla,
 * bahías de parqueo, pasos de cebra y flechas de doble sentido.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {import('./warehouse-nave.js').NaveLayout} layout - Medidas de la nave.
 * @returns {void}
 */
function addApron(root, registry, layout) {
  const texture = createApronTexture(registry, {
    lengthMeters: layout.length,
    bands: BANDS,
    doorOffsets: layout.doorOffsets,
    moduleEdges: layout.moduleEdges,
  });
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 1 });
  root.add(
    createPavement(layout.length, APRON_DEPTH, material, [
      0,
      PAVEMENT_Y.apron,
      APRON_DEPTH / 2,
    ])
  );
}

/**
 * Agrega el patio de maniobras y la continuación de la vía interna hacia el este.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {{ patioStartX: number, patioEndX: number, roadEndX: number, accessEndX: number }} bounds - Tramos.
 * @returns {void}
 */
function addPatioAndRoad(root, registry, bounds) {
  const concrete = createSurfaceMaterial(registry, CONCRETE, PAVEMENT_SPAN);
  // Asfalto oscuro, como en los renders: hacía falta contraste con las losas.
  const asphalt = createSurfaceMaterial(registry, ASPHALT, PAVEMENT_SPAN);

  const patioWidth = bounds.patioEndX - bounds.patioStartX;
  root.add(
    createPavement(patioWidth, APRON_DEPTH + 8, concrete, [
      (bounds.patioStartX + bounds.patioEndX) / 2,
      PAVEMENT_Y.patio,
      APRON_DEPTH / 2 - 4,
    ])
  );

  const roadRun = bounds.accessEndX - bounds.patioEndX;
  root.add(
    createPavement(roadRun, BANDS.road, asphalt, [
      (bounds.patioEndX + bounds.accessEndX) / 2,
      PAVEMENT_Y.road,
      ROAD_CENTER_Z,
    ])
  );

  // Parqueo de clientes, entre la vía y la fase existente.
  const parkingRun = bounds.roadEndX - bounds.patioEndX - 20;
  root.add(
    createPavement(parkingRun, 7, concrete, [
      bounds.patioEndX + 10 + parkingRun / 2,
      PAVEMENT_Y.parking,
      ROAD_CENTER_Z + BANDS.road / 2 + 3.5,
    ])
  );
}

/**
 * Agrega la nave de la fase existente, al noreste de Fase 2.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @param {{ patioEndX: number }} bounds - Origen del edificio.
 * @returns {void}
 */
function addExistingPhase(root, palette, bounds) {
  const building = createExistingPhase(palette, {
    width: SITE.existingWidth,
    depth: SITE.existingDepth,
  });
  building.position.set(
    bounds.patioEndX + SITE.existingWidth / 2,
    0,
    APRON_DEPTH + SITE.existingGapZ + SITE.existingDepth / 2
  );
  root.add(building);
}

/**
 * Agrega la garita de control, el acceso vehicular y la Autopista Los Altos.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {import('./site-textures.js').TextureRegistry} registry - Registro de texturas.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @param {{ roadEndX: number, accessEndX: number, highwayX: number }} bounds - Tramos.
 * @returns {void}
 */
function addGateAndHighway(root, registry, palette, bounds) {
  const gate = createGuardHouse(palette);
  gate.position.set(bounds.roadEndX, 0, ROAD_CENTER_Z - BANDS.road / 2 - 3);
  root.add(gate);

  const highway = createHighway(registry, {
    width: SITE.highwayWidth,
    length: SITE.highwayLength,
  });
  highway.position.set(bounds.highwayX, 0.03, ROAD_CENTER_Z);
  root.add(highway);

  // Tramo de acceso entre la garita y la autopista.
  const accessRun = bounds.highwayX - bounds.accessEndX + SITE.highwayWidth / 2;
  root.add(
    createPavement(
      accessRun,
      BANDS.road,
      new THREE.MeshStandardMaterial({ color: '#4b4f52', roughness: 1 }),
      [bounds.accessEndX + accessRun / 2, PAVEMENT_Y.access, ROAD_CENTER_Z]
    )
  );
}

/**
 * Estaciona cabezales con contenedor frente a algunos portones, como en los
 * renders del proyecto, para dar escala a la nave.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @param {import('./warehouse-nave.js').NaveLayout} layout - Medidas de la nave.
 * @returns {void}
 */
function addTrucks(root, palette, layout) {
  const PARKED_AT = [0, 2];
  PARKED_AT.forEach((index) => {
    const centerX = layout.moduleCenters[index];
    if (centerX === undefined) {
      return;
    }
    const truck = createTruck(palette);
    // De frente al portón: el morro apunta hacia la nave (−Z).
    truck.rotation.y = Math.PI;
    truck.position.set(centerX, 0, BANDS.walkway + 1.5);
    root.add(truck);
  });
}

/** Dónde aparcan los autos dentro de la banda de parqueo, en metros (Z). */
const CAR_PARK_Z = BANDS.walkway + BANDS.parking / 2;

/** Separación entre autos aparcados, en metros. */
const CAR_SPACING = 7.5;

/** Módulos con un cabezal estacionado: ahí no caben autos. */
const TRUCK_MODULES = [0, 2];

/** A qué distancia de un portón con camión se deja libre el parqueo, en metros. */
const TRUCK_CLEARANCE = 14;

/**
 * Aparca autos frente a las bodegas, en la banda de parqueo.
 *
 * Es lo que más barato convierte una maqueta en un lugar: sin vehículos de
 * escala humana la nave no tiene con qué medirse. Se saltan las plazas de los
 * portones donde ya hay un cabezal, para que no se monten unos sobre otros.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {import('./warehouse-nave.js').NaveLayout} layout - Medidas de la nave.
 * @returns {void}
 */
function addParkedCars(root, layout) {
  const occupied = TRUCK_MODULES.map((index) => layout.moduleCenters[index]).filter(
    (center) => center !== undefined
  );
  const half = layout.length / 2;
  let slot = 0;

  for (let x = -half + CAR_SPACING; x < half - CAR_SPACING; x += CAR_SPACING) {
    slot += 1;
    // Reparto con huecos: un parqueo lleno de punta a punta se ve inventado.
    if (Math.abs(Math.sin(slot * 2.11)) < 0.38) {
      continue;
    }
    if (occupied.some((center) => Math.abs(x - center) < TRUCK_CLEARANCE)) {
      continue;
    }

    const car = createCar(CAR_BODY_COLORS[slot % CAR_BODY_COLORS.length]);
    // De frente al portón, con una pizca de desalineo: nadie aparca perfecto.
    car.rotation.y = Math.sin(slot * 3.7) * 0.05;
    car.position.set(x, 0, CAR_PARK_Z);
    root.add(car);
  }
}

/**
 * Siembra postes de iluminación a lo largo de la vía interna.
 * @param {THREE.Group} root - Raíz del modelo.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @param {{ halfLength: number, roadEndX: number }} bounds - Extensión de la vía.
 * @returns {void}
 */
function addLightPoles(root, palette, bounds) {
  const SPACING = 42;
  const z = ROAD_CENTER_Z + BANDS.road / 2 + 1.5;
  for (let x = -bounds.halfLength + 10; x < bounds.roadEndX; x += SPACING) {
    const pole = createLightPole(palette);
    pole.position.set(x, 0, z);
    pole.rotation.y = Math.PI;
    root.add(pole);
  }
}
