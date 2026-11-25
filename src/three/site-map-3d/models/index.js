// @ts-check

/**
 * models/index.js — Selección del modelo del parque según la configuración.
 *
 * Devuelve el modelo procedural o el cargado desde `.glb`, ambos con la misma
 * interfaz `ParkModel`. El resto del mapa 3D depende solo de esta función, de
 * modo que cambiar de uno a otro no afecta a la escena, la cámara ni las
 * interacciones.
 *
 * @module three/site-map-3d/models
 */

import { MODEL_SOURCE } from '../config.js';
import { buildProceduralPark } from './procedural-model.js';
import { loadGltfPark } from './gltf-model.js';

/**
 * Carga el modelo del parque según `MODEL_SOURCE`.
 * @returns {Promise<import('./procedural-model.js').ParkModel>} Modelo del parque.
 * @example
 * const model = await loadParkModel();
 * scene.add(model.object);
 */
export async function loadParkModel() {
  if (MODEL_SOURCE.type === 'gltf') {
    return loadGltfPark(MODEL_SOURCE.url);
  }
  return buildProceduralPark();
}
