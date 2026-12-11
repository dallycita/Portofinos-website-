// @ts-check

/**
 * gltf-model.js — Carga de un modelo `.glb` del parque (con soporte DRACO).
 *
 * Es la alternativa al modelo procedural: cuando el arquitecto entregue un
 * `.glb`, basta apuntar `MODEL_SOURCE` a él (ver `config.js`). Este módulo
 * devuelve la MISMA interfaz `ParkModel` que el procedural, de modo que el resto
 * del mapa 3D no cambia. Las bodegas se identifican por el nombre de su nodo,
 * que debe coincidir con el id de la bodega (p. ej. "bodega-03").
 *
 * @module three/site-map-3d/models/gltf-model
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { getPalette, DRACO_DECODER_PATH } from '../config.js';
import { warehouses } from '../../../data/warehouses.js';

/**
 * Dota a un nodo de bodega de su control de estado visual (hover/seleccionada),
 * clonando sus materiales para no afectar a otros nodos que los compartan.
 * @param {THREE.Object3D} node - Nodo de la bodega.
 * @param {ReturnType<typeof getPalette>} palette - Paleta del mapa.
 * @returns {void}
 */
function attachStateControl(node, palette) {
  /** @type {THREE.MeshStandardMaterial[]} */
  const materials = [];
  node.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      const cloned = Array.isArray(child.material)
        ? child.material.map((material) => material.clone())
        : child.material.clone();
      child.material = cloned;
      if (Array.isArray(cloned)) {
        cloned.forEach((material) => materials.push(material));
      } else {
        materials.push(cloned);
      }
    }
  });

  // Contorno para el estado seleccionado, a partir de la caja envolvente.
  const box = new THREE.Box3().setFromObject(node);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)),
    new THREE.LineBasicMaterial({ color: palette.champagne })
  );
  outline.position.copy(node.worldToLocal(center.clone()));
  outline.visible = false;
  node.add(outline);

  const hoverEmissive = new THREE.Color(palette.champagne).multiplyScalar(0.15);
  const selectedEmissive = new THREE.Color(palette.green).multiplyScalar(0.2);

  /**
   * Cambia la apariencia de la bodega según su estado.
   * @param {'default' | 'hover' | 'selected'} state - Estado visual.
   * @returns {void}
   */
  function setState(state) {
    const emissive =
      state === 'selected'
        ? selectedEmissive
        : state === 'hover'
          ? hoverEmissive
          : new THREE.Color(0x000000);
    materials.forEach((material) => {
      if ('emissive' in material) {
        material.emissive.copy(emissive);
      }
    });
    outline.visible = state === 'selected';
  }

  node.userData = { ...node.userData, setState };
}

/**
 * Carga el modelo `.glb` del parque y lo adapta a la interfaz `ParkModel`.
 * @param {string} url - Ruta del archivo `.glb`.
 * @returns {Promise<import('./procedural-model.js').ParkModel>} Modelo cargado.
 */
export async function loadGltfPark(url) {
  const palette = getPalette();

  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_PATH);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const gltf = await loader.loadAsync(url);
  const root = gltf.scene;

  /** @type {Map<string, THREE.Object3D>} */
  const warehouseMap = new Map();
  for (const warehouse of warehouses) {
    const node = root.getObjectByName(warehouse.id);
    if (node) {
      node.userData = { ...node.userData, warehouseId: warehouse.id };
      attachStateControl(node, palette);
      warehouseMap.set(warehouse.id, node);
    }
  }

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const groundSize = Math.max(size.x, size.z);

  // Puntos de referencia aproximados desde la caja (el .glb real puede traer
  // nodos con nombre para afinarlos). Suficiente para encuadrar el recorrido.
  const front = center.z + size.z / 2;
  const landmarks = {
    highway: new THREE.Vector3(center.x, 0, front + size.z * 0.3),
    access: new THREE.Vector3(center.x - size.x * 0.3, 0, front),
    gate: new THREE.Vector3(center.x - size.x * 0.3, 2.5, front - size.z * 0.1),
    patio: new THREE.Vector3(center.x, 0, center.z + size.z * 0.2),
    road: new THREE.Vector3(center.x, 0, center.z),
    warehouses: new THREE.Vector3(center.x, size.y * 0.5, center.z - size.z * 0.2),
  };

  /**
   * Libera los recursos del modelo cargado.
   * @returns {void}
   */
  function dispose() {
    draco.dispose();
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

  // Las sombras se enfocan en el volumen construido, no en todo el terreno.
  const lighting = {
    radius: Math.max(size.x, size.z) * 0.6,
    focus: center.clone().setY(0),
  };

  // Sin nodos con nombre, lo mejor que se puede encuadrar es el modelo entero.
  const framing = { center: center.clone().setY(0), radius: groundSize * 0.55 };

  return {
    object: root,
    warehouses: warehouseMap,
    groundSize,
    lighting,
    framing,
    landmarks,
    dispose,
  };
}
