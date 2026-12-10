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

/** Nivel de acercamiento inicial del mapa. */
const MAP_ZOOM = 11;
/** Fracción del ancho que se corre el centro al oeste (racimo de pines a la derecha). */
const RIGHT_BIAS = 0.1;
/** Radio (en grados) alrededor del parque para considerar un destino «cercano». */
const NEAR_RADIUS_DEG = 0.3;

/**
 * Silueta del marcador en forma de gota (pin), como en la referencia.
 * El cuerpo toma el color del CSS con `currentColor`; el hueco central va en el
 * verde profundo del mapa para que el pin se lea sobre cualquier fondo.
 */
const PIN_SVG = `<svg viewBox="0 0 24 32" focusable="false" aria-hidden="true"><path fill="currentColor" d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.37 18.63 0 12 0Z"/><circle cx="12" cy="12" r="4.4" fill="#09291f"/></svg>`;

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
  const shape = document.createElement('span');
  shape.className = 'entorno-pin__dot';
  shape.style.setProperty('--reveal-delay', `${delayMs}ms`);
  shape.innerHTML = PIN_SVG;
  pin.append(shape);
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
      // Sin 'bottom': ahí queda el cuerpo del pin, que sube desde la coordenada.
      'text-variable-anchor': ['left', 'right', 'top'],
      'text-radial-offset': 1.5,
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

  // Solo los destinos cercanos al parque: los muy lejanos (frontera) caerían sobre
  // el panel de la izquierda, así que no se dibujan aquí (siguen en el texto).
  const nearPlaces = nearbyPlaces.filter(
    (place) =>
      Math.hypot(
        place.coordinates.longitude - parkLocation.longitude,
        place.coordinates.latitude - parkLocation.latitude
      ) < NEAR_RADIUS_DEG
  );

  // En pantallas anchas el panel cubre la izquierda: se corre el centro del mapa
  // hacia el oeste para que el racimo de marcadores quede a la derecha (dejando la
  // izquierda como puro trazado bajo el texto). En móvil el panel va arriba.
  const isWide = window.matchMedia('(min-width: 48rem)').matches;
  const pxPerDegLng =
    ((256 * 2 ** MAP_ZOOM) / 360) * Math.cos((parkLocation.latitude * Math.PI) / 180);
  const lngOffset = isWide ? (RIGHT_BIAS * window.innerWidth) / pxPerDegLng : 0;
  /** @type {[number, number]} */
  const center = [parkLocation.longitude - lngOffset, parkLocation.latitude];

  const map = new maplibregl.Map({
    container: host,
    style: createGreenStyle(),
    center,
    zoom: MAP_ZOOM,
    pitch: 38,
    bearing: -12,
    // No secuestra el scroll de la página: pide Ctrl/⌘ o dos dedos para navegar.
    cooperativeGestures: true,
    attributionControl: { compact: true },
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  await new Promise((resolve) => map.on('load', () => resolve(undefined)));

  // Marcador del parque (origen), con su etiqueta.
  const parkPopup = new maplibregl.Popup({
    offset: [0, -44],
    closeButton: false,
  }).setHTML(
    `<strong>Parque Industrial Portofino</strong><span>Km 192.5 · Autopista Los Altos${
      parkLocationIsApproximate ? ' · ubicación aproximada' : ''
    }</span>`
  );
  new maplibregl.Marker({
    element: createPin('park', CENTER_REVEAL_MS),
    anchor: 'bottom',
  })
    .setLngLat(park)
    .setPopup(parkPopup)
    .addTo(map);

  // Marcadores de los destinos cercanos, revelados por oleadas desde el parque.
  const delays = computeWaveDelays(
    parkLocation,
    nearPlaces.map((place) => place.coordinates)
  );
  nearPlaces.forEach((place, index) => {
    const timeLine = isPending(place.carTime)
      ? ''
      : `<span>${place.carTime} en auto</span>`;
    const popup = new maplibregl.Popup({ offset: [0, -34], closeButton: false }).setHTML(
      `<strong>${place.name}</strong>${timeLine}`
    );
    new maplibregl.Marker({ element: createPin('dest', delays[index]), anchor: 'bottom' })
      .setLngLat([place.coordinates.longitude, place.coordinates.latitude])
      .setPopup(popup)
      .addTo(map);
  });

  // Etiquetas de lo importante (parque + destinos cercanos), con colisiones gestionadas.
  addPlaceLabels(map, [
    { name: 'Portofino', kind: 'park', lngLat: park },
    ...nearPlaces.map((place) => ({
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
