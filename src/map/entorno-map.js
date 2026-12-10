// @ts-check

/**
 * entorno-map.js — Mapa interactivo del entorno (MapLibre GL).
 *
 * Mapa real, navegable (arrastrar, acercar, rotar) e inclinado para dar
 * profundidad, con marcadores clicables: el parque y los destinos del occidente.
 * Usa un estilo propio en el verde de la marca (`map/green-style.js`) sobre
 * teselas gratuitas, como la referencia de Agrobex. Se carga de forma diferida
 * desde `sections/nearby.js` solo cuando hace falta. Los marcadores entran por
 * oleadas desde el centro (`map/pin-reveal.js`). Las coordenadas salen de
 * `data/nearby-places.js`; la del parque es aproximada hasta que el cliente
 * confirme el pin oficial.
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
import { createGreenStyle } from './green-style.js';
import { computeWaveDelays, CENTER_REVEAL_MS } from './pin-reveal.js';

/**
 * Crea un marcador con su punto interior animable.
 *
 * MapLibre controla la posición del elemento raíz con `transform: translate`, así
 * que la animación de escala/opacidad vive en un punto interior (`__dot`) para no
 * pelear con ese transform.
 * @param {string} variant - Sufijo de variante ('park' | 'dest').
 * @param {number} [delayMs] - Retardo de aparición en ms (oleada geográfica).
 * @returns {HTMLDivElement} Elemento raíz del marcador.
 */
function createPin(variant, delayMs = 0) {
  const pin = document.createElement('div');
  pin.className = `entorno-pin entorno-pin--${variant}`;
  const dot = document.createElement('span');
  dot.className = 'entorno-pin__dot';
  dot.style.setProperty('--reveal-delay', `${delayMs}ms`);
  pin.append(dot);
  return pin;
}

/**
 * Añade una capa de etiquetas con los nombres de los lugares importantes.
 *
 * Es una capa `symbol` de MapLibre (no etiquetas en el DOM) para aprovechar su
 * detección de colisiones: coloca cada nombre alrededor de su punto y oculta los
 * que no caben, de modo que el racimo de destinos no se amontona. Solo nombra el
 * parque y sus destinos; el resto del mapa queda sin texto.
 * @param {import('maplibre-gl').Map} map - Mapa ya cargado.
 * @param {Array<{ name: string, kind: string, lngLat: [number, number] }>} places - Lugares.
 * @returns {void}
 */
function addPlaceLabels(map, places) {
  map.addSource('entorno-lugares', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: places.map((place) => ({
        type: 'Feature',
        properties: { name: place.name, kind: place.kind },
        geometry: { type: 'Point', coordinates: place.lngLat },
      })),
    },
  });
  map.addLayer({
    id: 'entorno-etiquetas',
    type: 'symbol',
    source: 'entorno-lugares',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-transform': 'uppercase',
      'text-letter-spacing': 0.06,
      'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
      'text-radial-offset': 1.1,
      'text-justify': 'auto',
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': ['match', ['get', 'kind'], 'park', '#c8b08a', '#ffffff'],
      'text-halo-color': '#061c16',
      'text-halo-width': 1.4,
    },
  });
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

  // En pantallas anchas, el panel de texto cubre la izquierda: se desplaza el
  // centro del mapa hacia la derecha con `padding` para que el parque no quede
  // tapado. En móvil el panel va arriba, así que no se aplica desplazamiento.
  const isWide = window.matchMedia('(min-width: 48rem)').matches;
  // Desplazamiento generoso: deja limpia la mitad izquierda (solo trazado del mapa)
  // para el texto y lleva los marcadores con nombre a la derecha, como la referencia.
  const mapPadding = isWide ? { left: Math.min(window.innerWidth * 0.52, 820) } : {};

  const map = new maplibregl.Map({
    container: host,
    style: createGreenStyle(),
    center: park,
    zoom: 11,
    pitch: 38,
    bearing: -12,
    padding: mapPadding,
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
  new maplibregl.Marker({ element: createPin('park', CENTER_REVEAL_MS) })
    .setLngLat(park)
    .setPopup(parkPopup)
    .addTo(map);

  // Marcadores de los destinos, revelados por oleadas desde el parque.
  const delays = computeWaveDelays(
    parkLocation,
    nearbyPlaces.map((place) => place.coordinates)
  );
  nearbyPlaces.forEach((place, index) => {
    const timeLine = isPending(place.carTime)
      ? ''
      : `<span>${place.carTime} en auto</span>`;
    const popup = new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(
      `<strong>${place.name}</strong>${timeLine}`
    );
    new maplibregl.Marker({ element: createPin('dest', delays[index]) })
      .setLngLat([place.coordinates.longitude, place.coordinates.latitude])
      .setPopup(popup)
      .addTo(map);
  });

  // Etiquetas de lo importante (parque + destinos), con colisiones gestionadas.
  addPlaceLabels(map, [
    { name: 'Portofino', kind: 'park', lngLat: park },
    ...nearbyPlaces.map((place) => ({
      name: place.name,
      kind: 'dest',
      lngLat: /** @type {[number, number]} */ ([
        place.coordinates.longitude,
        place.coordinates.latitude,
      ]),
    })),
  ]);

  return map;
}
