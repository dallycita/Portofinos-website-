// @ts-check

/**
 * entorno-map.js — Mapa interactivo del entorno (MapLibre GL).
 *
 * Mapa real, navegable (arrastrar, acercar, rotar) e inclinado para dar
 * profundidad, con marcadores clicables: el parque y los destinos del occidente.
 * Usa un mapa base oscuro de CARTO (sin clave) que combina con la paleta. Se
 * carga de forma diferida desde `sections/nearby.js` solo cuando hace falta. Las
 * coordenadas salen de `data/nearby-places.js`; la del parque es aproximada hasta
 * que el cliente confirme el pin oficial.
 *
 * @module map/entorno-map
 */

import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  parkLocation,
  nearbyPlaces,
  parkLocationIsApproximate,
} from '../data/nearby-places.js';
import { isPending } from '../data/warehouses.js';

/** Estilo del mapa base: OpenFreeMap "positron" (gratuito, sin clave). */
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

/**
 * Crea un elemento de marcador con una clase de variante.
 * @param {string} variant - Sufijo de variante ('park' | 'dest').
 * @returns {HTMLDivElement} Elemento del marcador.
 */
function createPin(variant) {
  const pin = document.createElement('div');
  pin.className = `entorno-pin entorno-pin--${variant}`;
  return pin;
}

/**
 * Inicializa el mapa interactivo del entorno dentro de `host`.
 * @param {object} options - Opciones.
 * @param {HTMLElement} options.host - Contenedor del mapa.
 * @returns {Promise<import('maplibre-gl').Map>} El mapa ya cargado.
 * @example
 * await createEntornoMap({ host });
 */
export async function createEntornoMap({ host }) {
  /** @type {[number, number]} */
  const park = [parkLocation.longitude, parkLocation.latitude];

  const map = new maplibregl.Map({
    container: host,
    style: MAP_STYLE,
    center: park,
    zoom: 10,
    pitch: 52,
    bearing: -15,
    // No secuestra el scroll de la página: pide Ctrl/⌘ o dos dedos para navegar.
    cooperativeGestures: true,
    attributionControl: { compact: true },
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  await new Promise((resolve) => map.on('load', () => resolve(undefined)));

  // Marcador del parque (origen), con su etiqueta.
  const parkPopup = new maplibregl.Popup({ offset: 20, closeButton: false }).setHTML(
    `<strong>Parque Industrial Portofino</strong><span>Km 192.5 · Autopista Los Altos${
      parkLocationIsApproximate ? ' · ubicación aproximada' : ''
    }</span>`
  );
  new maplibregl.Marker({ element: createPin('park') })
    .setLngLat(park)
    .setPopup(parkPopup)
    .addTo(map);

  // Marcadores de los destinos del entorno.
  for (const place of nearbyPlaces) {
    const timeLine = isPending(place.carTime)
      ? ''
      : `<span>${place.carTime} en auto</span>`;
    const popup = new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(
      `<strong>${place.name}</strong>${timeLine}`
    );
    new maplibregl.Marker({ element: createPin('dest') })
      .setLngLat([place.coordinates.longitude, place.coordinates.latitude])
      .setPopup(popup)
      .addTo(map);
  }

  return map;
}
