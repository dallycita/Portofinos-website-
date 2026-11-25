// @ts-check

/**
 * procedural-model.js — Modelo procedural simplificado del parque.
 *
 * Construye el parque con geometrías básicas (sin archivo 3D): 4 bodegas con
 * techo a dos aguas dimensionadas según su área, patio de maniobras, vía interna,
 * garita, muro perimetral y la autopista. Cada bodega expone `userData.setState`
 * para que las interacciones cambien su apariencia (normal, hover, seleccionada)
 * sin conocer su construcción interna.
 *
 * @module three/site-map-3d/models/procedural-model
 */

import * as THREE from 'three';
import { getPalette, WAREHOUSE_ASPECT } from '../config.js';
import { warehouses } from '../../../data/warehouses.js';

/** Altura de las paredes de bodega, en metros. */
const WALL_HEIGHT = 9;
/** Altura adicional del techo a dos aguas (del alero a la cumbrera), en metros. */
const ROOF_HEIGHT = 5;
/** Separación entre bodegas, en metros. */
const WAREHOUSE_GAP = 10;
/** Borde libre entre las bodegas y el muro perimetral, en metros. */
const PERIMETER_MARGIN = 16;

/**
 * Estado visual de una bodega en el modelo.
 * @typedef {'default' | 'hover' | 'selected'} WarehouseVisualState
 */

/**
 * Resultado de construir un modelo del parque (interfaz común con el loader GLTF).
 * @typedef {object} ParkModel
 * @property {THREE.Object3D} object - Raíz del modelo para agregar a la escena.
 * @property {Map<string, THREE.Object3D>} warehouses - Bodegas por id.
 * @property {number} groundSize - Tamaño aproximado del terreno (para luces/cámara).
 * @property {ParkLandmarks} landmarks - Puntos de referencia para la cámara del recorrido.
 * @property {() => void} dispose - Libera geometrías y materiales.
 */

/**
 * Puntos de referencia del parque (posiciones aproximadas) que usa el recorrido
 * 3D guiado por scroll para encuadrar cada etapa. Son coordenadas del mundo.
 * @typedef {object} ParkLandmarks
 * @property {THREE.Vector3} highway - Centro de la Autopista Los Altos.
 * @property {THREE.Vector3} access - Acceso desde la autopista.
 * @property {THREE.Vector3} gate - Garita de control.
 * @property {THREE.Vector3} patio - Patio de maniobras.
 * @property {THREE.Vector3} road - Vía interna de doble sentido.
 * @property {THREE.Vector3} warehouses - Centro de la fila de bodegas.
 */

/**
 * Calcula la huella (ancho x fondo) de una bodega a partir de su área, con un
 * aspecto de "nave" (más ancha que profunda).
 * @param {number} areaSquareMeters - Área en metros cuadrados.
 * @returns {{ width: number, depth: number }} Dimensiones de la huella.
 */
function footprintFromArea(areaSquareMeters) {
  const width = Math.sqrt(areaSquareMeters * WAREHOUSE_ASPECT);
  const depth = areaSquareMeters / width;
  return { width, depth };
}

/**
 * Crea una caja con material estándar y sombras.
 * @param {number} width - Ancho (X).
 * @param {number} height - Alto (Y).
 * @param {number} depth - Fondo (Z).
 * @param {number} color - Color hex.
 * @param {{ roughness?: number, metalness?: number, receive?: boolean, cast?: boolean }} [options] - Opciones.
 * @returns {THREE.Mesh} Malla de la caja.
 */
function makeBox(width, height, depth, color, options = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.castShadow = options.cast ?? true;
  mesh.receiveShadow = options.receive ?? true;
  return mesh;
}

/**
 * Crea una bodega (paredes + techo a dos aguas) con su control de estado visual.
 * @param {import('../../../data/warehouses.js').Warehouse} warehouse - Datos de la bodega.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @returns {THREE.Group} Grupo de la bodega, con `userData.setState`.
 */
function createWarehouse(warehouse, palette) {
  const { width, depth } = footprintFromArea(warehouse.areaSquareMeters);
  const group = new THREE.Group();

  // Color base del techo según estado comercial: ámbar si está disponible.
  const baseRoofColor = warehouse.status === 'available' ? palette.amber : palette.silver;

  const walls = makeBox(width, WALL_HEIGHT, depth, palette.surface, { roughness: 0.9 });
  walls.position.y = WALL_HEIGHT / 2;
  group.add(walls);

  // Techo a dos aguas: triángulo en el plano XY extruido a lo largo de Z.
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-width / 2, 0);
  roofShape.lineTo(width / 2, 0);
  roofShape.lineTo(0, ROOF_HEIGHT);
  roofShape.closePath();
  const roofGeometry = new THREE.ExtrudeGeometry(roofShape, {
    depth,
    bevelEnabled: false,
  });
  roofGeometry.translate(0, 0, -depth / 2);
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: baseRoofColor,
    roughness: 0.45,
    metalness: 0.35,
  });
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.position.y = WALL_HEIGHT;
  roof.castShadow = true;
  group.add(roof);

  // Contorno para el estado "seleccionada" (verde con borde champán): oculto al inicio.
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(
      new THREE.BoxGeometry(width, WALL_HEIGHT + ROOF_HEIGHT, depth)
    ),
    new THREE.LineBasicMaterial({ color: palette.champagne })
  );
  outline.position.y = (WALL_HEIGHT + ROOF_HEIGHT) / 2;
  outline.visible = false;
  group.add(outline);

  const hoverEmissive = new THREE.Color(baseRoofColor).multiplyScalar(0.18);
  const selectedColor = new THREE.Color(palette.green);
  const selectedEmissive = new THREE.Color(palette.green).multiplyScalar(0.12);

  /**
   * Cambia la apariencia de la bodega según su estado.
   * @param {WarehouseVisualState} state - Estado visual.
   * @returns {void}
   */
  function setState(state) {
    if (state === 'selected') {
      roofMaterial.color.copy(selectedColor);
      roofMaterial.emissive.copy(selectedEmissive);
      outline.visible = true;
      return;
    }
    roofMaterial.color.setHex(baseRoofColor);
    roofMaterial.emissive.copy(
      state === 'hover' ? hoverEmissive : new THREE.Color(0x000000)
    );
    outline.visible = false;
  }

  group.userData = { warehouseId: warehouse.id, setState, footprint: { width, depth } };
  return group;
}

/**
 * Crea una franja plana apoyada en el suelo (vía, patio, autopista).
 * @param {number} width - Ancho (X).
 * @param {number} depth - Fondo (Z).
 * @param {number} color - Color hex.
 * @returns {THREE.Mesh} Malla de la franja.
 */
function createFlatStrip(width, depth, color) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, depth), material);
  mesh.position.y = 0.15;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Construye el modelo procedural completo del parque.
 * @returns {ParkModel} Modelo listo para agregar a la escena.
 * @example
 * const model = buildProceduralPark();
 * scene.add(model.object);
 */
export function buildProceduralPark() {
  const palette = getPalette();
  const root = new THREE.Group();
  /** @type {Map<string, THREE.Object3D>} */
  const warehouseMap = new Map();

  // Distribución de las bodegas en fila, con su frente alineado en z = ROW_FRONT.
  const ROW_FRONT = -8;
  const footprints = warehouses.map((warehouse) =>
    footprintFromArea(warehouse.areaSquareMeters)
  );
  const totalWidth =
    footprints.reduce((sum, footprint) => sum + footprint.width, 0) +
    WAREHOUSE_GAP * (warehouses.length - 1);

  let cursorX = -totalWidth / 2;
  let maxDepth = 0;
  warehouses.forEach((warehouse, index) => {
    const footprint = footprints[index];
    const warehouseGroup = createWarehouse(warehouse, palette);
    warehouseGroup.position.set(
      cursorX + footprint.width / 2,
      0,
      ROW_FRONT - footprint.depth / 2
    );
    root.add(warehouseGroup);
    warehouseMap.set(warehouse.id, warehouseGroup);
    cursorX += footprint.width + WAREHOUSE_GAP;
    maxDepth = Math.max(maxDepth, footprint.depth);
  });

  // Terreno.
  const groundSize = Math.max(totalWidth + PERIMETER_MARGIN * 2 + 60, 260);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(groundSize, groundSize),
    new THREE.MeshStandardMaterial({ color: palette.surface, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Vía interna de doble sentido, frente a las bodegas.
  const road = createFlatStrip(totalWidth + 20, 14, palette.ink);
  road.position.set(0, 0.15, ROW_FRONT + 14);
  root.add(road);

  // Patio de maniobras, frente a la vía.
  const patio = createFlatStrip(totalWidth * 0.6, 26, palette.silver);
  patio.position.set(-totalWidth * 0.1, 0.15, ROW_FRONT + 36);
  root.add(patio);

  // Garita de acceso, al costado del ingreso.
  const gate = makeBox(8, 5, 8, palette.green, { metalness: 0.1 });
  gate.position.set(-totalWidth / 2 - 6, 2.5, ROW_FRONT + 50);
  root.add(gate);

  // Autopista Los Altos, al frente y más ancha que el parque.
  const highway = createFlatStrip(groundSize, 18, palette.silver);
  highway.position.set(0, 0.16, ROW_FRONT + 66);
  root.add(highway);
  const laneLine = createFlatStrip(groundSize, 0.6, palette.surface);
  laneLine.position.set(0, 0.32, ROW_FRONT + 66);
  root.add(laneLine);

  // Acceso desde la autopista hasta la garita.
  const accessRoad = createFlatStrip(10, 20, palette.ink);
  accessRoad.position.set(-totalWidth / 2 - 6, 0.15, ROW_FRONT + 56);
  root.add(accessRoad);

  // Muro perimetral con una abertura en el frente (ingreso).
  addPerimeter(root, palette, {
    width: totalWidth + PERIMETER_MARGIN * 2,
    depth: maxDepth + 70,
    frontZ: ROW_FRONT + 44,
    backZ: ROW_FRONT - maxDepth - PERIMETER_MARGIN,
  });

  /**
   * Libera geometrías y materiales del modelo.
   * @returns {void}
   */
  function dispose() {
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
  }

  // Puntos de referencia para la cámara del recorrido (coordenadas del mundo).
  const landmarks = {
    highway: new THREE.Vector3(0, 0, ROW_FRONT + 66),
    access: new THREE.Vector3(-totalWidth / 2 - 6, 0, ROW_FRONT + 56),
    gate: new THREE.Vector3(-totalWidth / 2 - 6, 2.5, ROW_FRONT + 50),
    patio: new THREE.Vector3(-totalWidth * 0.1, 0, ROW_FRONT + 36),
    road: new THREE.Vector3(0, 0, ROW_FRONT + 14),
    warehouses: new THREE.Vector3(0, WALL_HEIGHT, ROW_FRONT - maxDepth / 2),
  };

  return { object: root, warehouses: warehouseMap, groundSize, landmarks, dispose };
}

/**
 * Agrega el muro perimetral como cuatro segmentos, dejando una abertura frontal.
 * @param {THREE.Group} root - Grupo raíz del parque.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @param {{ width: number, depth: number, frontZ: number, backZ: number }} bounds - Límites del muro.
 * @returns {void}
 */
function addPerimeter(root, palette, bounds) {
  const WALL = { height: 3, thickness: 1 };
  const left = -bounds.width / 2;
  const right = bounds.width / 2;
  const centerZ = (bounds.frontZ + bounds.backZ) / 2;

  /**
   * Crea un tramo de muro.
   * @param {number} width - Ancho (X).
   * @param {number} depth - Fondo (Z).
   * @param {number} x - Posición X del centro.
   * @param {number} z - Posición Z del centro.
   * @returns {THREE.Mesh} Tramo de muro.
   */
  function wallSegment(width, depth, x, z) {
    const mesh = makeBox(width, WALL.height, depth, palette.greenDeep, {
      metalness: 0.05,
    });
    mesh.position.set(x, WALL.height / 2, z);
    return mesh;
  }

  const sideDepth = bounds.frontZ - bounds.backZ;
  root.add(wallSegment(bounds.width, WALL.thickness, 0, bounds.backZ)); // fondo
  root.add(wallSegment(WALL.thickness, sideDepth, left, centerZ)); // izquierda
  root.add(wallSegment(WALL.thickness, sideDepth, right, centerZ)); // derecha

  // Frente en dos tramos, con una abertura central para el ingreso.
  const openingWidth = bounds.width * 0.22;
  const frontSegment = (bounds.width - openingWidth) / 2;
  const offset = openingWidth / 2 + frontSegment / 2;
  root.add(wallSegment(frontSegment, WALL.thickness, -offset, bounds.frontZ));
  root.add(wallSegment(frontSegment, WALL.thickness, offset, bounds.frontZ));
}
