// @ts-check

/**
 * entorno-map.js — Mapa interactivo del entorno (MapLibre GL).
 *
 * Mapa real, navegable (arrastrar, acercar, rotar) e inclinado para dar
 * profundidad, con marcadores clicables: el parque y los destinos del occidente.
 * Usa un estilo propio en el verde de la marca (`map/green-style.js`) sobre
 * teselas gratuitas, como la referencia de Agrobex. Se carga de forma diferida
 * desde `sections/nearby.js` solo cuando hace falta.
 *
 * Al entrar, la cámara hace un vuelo cinematográfico (`flyTo`, nativo de MapLibre)
 * desde una vista regional del occidente hasta Quetzaltenango y Salcajá, y al
 * llegar se revelan los pines por oleadas desde Portofino (`map/pin-reveal.js`),
 * de modo que movimiento y aparición se sienten como una sola secuencia. Terminado
 * el vuelo el mapa queda libre para explorar. Las coordenadas salen de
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
import { prefersReducedMotion, hasFinePointer } from '../utils/environment.js';
import { createGreenStyle } from './green-style.js';
import { computeWaveDelays, CENTER_REVEAL_MS } from './pin-reveal.js';

/** Nivel de acercamiento final del mapa (Quetzaltenango y Salcajá). */
const MAP_ZOOM = 11;
/** Inclinación final de la cámara, para dar profundidad. */
const FINAL_PITCH = 38;
/** Giro final de la cámara. */
const FINAL_BEARING = -12;
/**
 * Acercamiento de partida del vuelo: una vista regional del occidente del país,
 * no el planeta entero (la idea es «llegar» a Portofino, no sobrevolar el globo).
 */
const START_ZOOM = 6.4;
/** Duración del vuelo de cámara, en ms: pausado y cinematográfico. */
const FLY_DURATION_MS = 8600;
/** Curva del vuelo: valores bajos hacen el acercamiento más directo y suave. */
const FLY_CURVE = 1.2;
/**
 * Momento (fracción del vuelo) en que empiezan a aparecer los pines. Arrancan un
 * poco antes de que la cámara se detenga para que no se sientan dos efectos sueltos.
 */
const PIN_REVEAL_AT = 0.82;
/** Clase que dispara el revelado de los pines (ver `nearby.css`). */
const REVEALED_CLASS = 'entorno__map--revealed';
/** Identificador de la capa de etiquetas de los lugares. */
const LABELS_LAYER_ID = 'entorno-etiquetas';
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
 * Lleva la cámara desde la vista regional hasta la vista final con un vuelo
 * continuo y revela los pines al llegar.
 *
 * Usa `flyTo` (nativo de MapLibre), que combina desplazamiento y acercamiento en
 * un solo movimiento. El revelado se dispara con una clase en el contenedor: así
 * las oleadas de `pin-reveal.js` arrancan cuando la cámara está aterrizando, no
 * de forma independiente. Si la persona interactúa antes, el vuelo se corta y los
 * pines aparecen igualmente (`moveend`), nunca se quedan invisibles.
 * @param {import('maplibre-gl').Map} map - Mapa ya cargado.
 * @param {HTMLElement} host - Contenedor del mapa (recibe la clase de revelado).
 * @param {{ center: [number, number], zoom: number, pitch: number, bearing: number }} target - Vista final.
 * @returns {void}
 */
function flyToTarget(map, host, target) {
  const reveal = () => revealPlaces(map, host);

  map.flyTo({
    ...target,
    duration: FLY_DURATION_MS,
    curve: FLY_CURVE,
    // Se considera esencial: no se cancela por `prefers-reduced-motion` del
    // navegador porque aquí ya se decidió antes si hay vuelo o no.
    essential: true,
  });

  window.setTimeout(reveal, FLY_DURATION_MS * PIN_REVEAL_AT);
  // Red de seguridad: si el vuelo se interrumpe, los pines se revelan igual.
  map.once('moveend', reveal);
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
      // Ocultas durante el vuelo: entran con los pines, no antes.
      'text-opacity': 0,
      'text-opacity-transition': { duration: 700, delay: 400 },
    },
  });
}

/**
 * Revela los lugares: dispara las oleadas de pines y funde sus nombres.
 * @param {import('maplibre-gl').Map} map - Mapa con la capa de etiquetas ya añadida.
 * @param {HTMLElement} host - Contenedor del mapa.
 * @returns {void}
 */
function revealPlaces(map, host) {
  host.classList.add(REVEALED_CLASS);
  if (map.getLayer(LABELS_LAYER_ID)) {
    map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity', 1);
  }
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

  /** Vista final a la que aterriza la cámara. */
  const target = {
    center,
    zoom: MAP_ZOOM,
    pitch: FINAL_PITCH,
    bearing: FINAL_BEARING,
  };

  // Sin movimiento no hay vuelo: la cámara parte ya en la vista final.
  const withFlight = !prefersReducedMotion();

  const map = new maplibregl.Map({
    container: host,
    style: createGreenStyle(),
    // Parte de una vista regional sobre el parque y luego vuela a la vista final.
    center: withFlight ? park : target.center,
    zoom: withFlight ? START_ZOOM : target.zoom,
    pitch: withFlight ? 0 : target.pitch,
    bearing: withFlight ? 0 : target.bearing,
    attributionControl: { compact: true },
  });

  // Nada de avisos del tipo «usa Ctrl + scroll»: en vez de `cooperativeGestures`
  // simplemente se apagan los gestos que competirían con el scroll de la página.
  // La rueda nunca hace zoom (la página baja con normalidad) y en táctil el dedo
  // tampoco arrastra el mapa. Se zoomea con los controles, doble clic o pellizco.
  map.scrollZoom.disable();
  if (!hasFinePointer()) {
    map.dragPan.disable();
  }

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

  if (withFlight) {
    flyToTarget(map, host, target);
  } else {
    revealPlaces(map, host);
  }

  return map;
}
