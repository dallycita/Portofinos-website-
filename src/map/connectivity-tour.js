// @ts-check

import maplibregl from 'maplibre-gl';
import routeData from '../data/map/entorno-conectividad.json';

export const INTRO_MS = 3600;
/** Duración total del recorrido. El trazado necesita aire para no atropellarse. */
const DURATION_MS = 15000;
const INTRO_END = INTRO_MS / DURATION_MS;
/** Trazado largo (≈ 6.4 s): es la parte que se mira. */
const DRAW_END = 0.67;
/** Respiro breve con la red centrada (≈ 2.7 s) y cierre de ~2.2 s. */
const OVERVIEW_END = 0.85;
/**
 * Cuánto se ciñe el encuadre respecto al ajuste automático, en niveles de zoom.
 * Al cerrarse la línea la cámara solo se centra: no retrocede a vista regional.
 */
const PANORAMA_TIGHTEN = 0.3;
/**
 * Punto del trazado (0–1) en el que la cámara empieza a abrirse hacia el
 * encuadre completo, para llegar centrada justo cuando la línea se cierra.
 */
const OPENING_START = 0.74;
const ROUTE_SOURCE = 'entorno-conectividad';
const ROUTE_LAYER = 'entorno-conectividad-dorada';
/** Halo bajo la línea: da luminosidad al dorado sin recurrir a un neón. */
const ROUTE_GLOW_LAYER = 'entorno-conectividad-halo';
export const LABEL_LAYER = 'entorno-etiquetas';

/** Constante de tiempo del amortiguado de cámara, en ms. */
const FOLLOW_TAU_MS = 240;
/** Holgura para el cuerpo y el nombre del pin, que sobresalen de su punto. */
const MARKER_ROOM = 46;

/** @typedef {[number, number]} Coordinate */
/** @typedef {{ id: string, coordinate: Coordinate, element: HTMLElement }} TourPin */
/** @typedef {{ top: number, right: number, bottom: number, left: number }} Padding */
/** @typedef {{ center: Coordinate, zoom: number, pitch: number, bearing: number, pad: Padding }} Camera */

const coordinates = /** @type {Coordinate[]} */ (routeData.coordinates);
const projected = coordinates.map((coordinate) =>
  maplibregl.MercatorCoordinate.fromLngLat(coordinate)
);
const distances = [0];
for (let i = 1; i < projected.length; i += 1) {
  const from = projected[i - 1];
  const to = projected[i];
  distances.push(distances[i - 1] + Math.hypot(to.x - from.x, to.y - from.y));
}
const length = distances[distances.length - 1];
const stops = new Map(
  routeData.stops.map(({ id, index }) => [id, distances[index] / length])
);

const lerp = (
  /** @type {number} */ from,
  /** @type {number} */ to,
  /** @type {number} */ t
) => from + (to - from) * t;
const clamp = (/** @type {number} */ value) => Math.max(0, Math.min(1, value));
const ease = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Arranca decidida y frena al llegar: el cierre sobre Portofino no se arrastra. */
const easeOut = (/** @type {number} */ t) => 1 - (1 - t) ** 3;
const phase = (
  /** @type {number} */ p,
  /** @type {number} */ from,
  /** @type {number} */ to
) => clamp((p - from) / (to - from));

/** @param {Coordinate} from @param {Coordinate} to @param {number} t @returns {Coordinate} */
function mixCoordinates(from, to, t) {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
}

/** @param {number} fraction */
function routePoint(fraction) {
  const distance = clamp(fraction) * length;
  let lower = 0;
  let upper = distances.length - 1;
  while (upper - lower > 1) {
    const middle = Math.floor((lower + upper) / 2);
    if (distances[middle] <= distance) lower = middle;
    else upper = middle;
  }
  return mixCoordinates(
    coordinates[lower],
    coordinates[upper],
    phase(distance, distances[lower], distances[upper])
  );
}

/** @param {Camera} from @param {Camera} to @param {number} t @returns {Camera} */
function mixCamera(from, to, t) {
  return {
    center: mixCoordinates(from.center, to.center, t),
    zoom: lerp(from.zoom, to.zoom, t),
    pitch: lerp(from.pitch, to.pitch, t),
    bearing: lerp(from.bearing, to.bearing, t),
    pad: {
      top: lerp(from.pad.top, to.pad.top, t),
      right: lerp(from.pad.right, to.pad.right, t),
      bottom: lerp(from.pad.bottom, to.pad.bottom, t),
      left: lerp(from.pad.left, to.pad.left, t),
    },
  };
}

/** @param {import('maplibre-gl').Map} map @param {Camera} camera */
function applyCamera(map, { pad, ...camera }) {
  map.jumpTo({ ...camera, padding: pad });
}

/**
 * Continúa el acercamiento nativo. El progreso total reserva el 30 % para el
 * encuadre regional y el extremo del trazo solo existe en la etapa de dibujo.
 * @param {import('maplibre-gl').Map} map
 * @param {HTMLElement} host
 * @param {TourPin[]} pins
 * @param {Coordinate} park
 */
export function playConnectivityTour(map, host, pins, park) {
  // Dorado de marca (`--color-amber`): el champán se apagaba sobre el verde del
  // mapa. Es el oro del logotipo, no un color nuevo.
  const gold = getComputedStyle(host).getPropertyValue('--color-amber').trim();
  map.addSource(ROUTE_SOURCE, {
    type: 'geojson',
    lineMetrics: true,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://routing.openstreetmap.de/">OSRM</a>',
    data: {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates },
    },
  });

  // Dos trazos del mismo dorado: uno ancho y tenue que lo hace brillar sobre el
  // verde, y encima el fino y nítido. El brillo nace del contraste, no de un halo
  // de neón.
  map.addLayer(
    {
      id: ROUTE_GLOW_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': gold, 'line-width': 9, 'line-blur': 7, 'line-opacity': 0 },
    },
    'etiquetas-vias-principales'
  );
  map.addLayer(
    {
      id: ROUTE_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': gold, 'line-width': 3.2, 'line-opacity': 0 },
    },
    'etiquetas-vias-principales'
  );
  for (const layer of [ROUTE_GLOW_LAYER, ROUTE_LAYER]) {
    map.setPaintProperty(layer, 'line-opacity-transition', { duration: 0, delay: 0 });
  }

  const tip = document.createElement('span');
  tip.className = 'entorno__route-tip';
  tip.setAttribute('aria-hidden', 'true');
  const marker = new maplibregl.Marker({ element: tip, subpixelPositioning: true });
  marker.setLngLat(coordinates[0]).addTo(map);

  host.classList.add('entorno__map--touring');
  map.setPaintProperty(LABEL_LAYER, 'text-opacity', [
    'coalesce',
    ['feature-state', 'opacity'],
    0,
  ]);
  const opacityByPin = new Map();
  const initialCenter = map.getCenter();
  const initialPadding = map.getPadding();
  /** @type {Camera} */
  const initial = {
    center: [initialCenter.lng, initialCenter.lat],
    zoom: map.getZoom(),
    pitch: map.getPitch(),
    bearing: map.getBearing(),
    pad: {
      top: initialPadding.top,
      right: initialPadding.right,
      bottom: initialPadding.bottom,
      left: initialPadding.left,
    },
  };
  // Encuadre centrado en Portofino: por cada punto se añade también su reflejo
  // respecto al parque. La caja resultante contiene toda la red y su centro es
  // el propio parque, así el cierre es un acercamiento recto sobre el punto y
  // no un desplazamiento buscándolo por el mapa.
  const bounds = new maplibregl.LngLatBounds();
  /** @param {Coordinate} point */
  const extendAroundPark = (point) => {
    bounds.extend(point);
    bounds.extend([2 * park[0] - point[0], 2 * park[1] - point[1]]);
  };
  coordinates.forEach(extendAroundPark);
  pins.forEach(({ coordinate }) => extendAroundPark(coordinate));

  let compact = false;
  let left = 0;
  let panorama = initial;

  /** Márgenes compartidos por el encuadre completo y el cierre sobre el parque. */
  const trackingPad = () => ({ top: 0, right: 0, bottom: 0, left });

  function measure() {
    const wide = host.clientWidth >= 768;
    const panel = host.parentElement?.querySelector('.entorno__overlay');
    compact = !wide || !panel;
    const margin = Math.min(64, host.clientWidth * 0.1);
    // Un empujón sobre el ancho del panel deja la red algo más a la derecha.
    left = compact
      ? 0
      : Math.min(host.clientWidth * 0.6, (panel?.clientWidth ?? 0) + margin + 56);
    /**
     * Holgura extra sobre el ancho del panel: los pines se dibujan anclados por
     * la punta, así que su cuerpo y su nombre sobresalen del punto que encuadra
     * `cameraForBounds`. Sin esto, los extremos de la red tocan el borde.
     * @type {Padding}
     */
    const framing = {
      top: 54 + MARKER_ROOM,
      bottom: 64,
      left: (compact ? margin : left) + MARKER_ROOM,
      right: margin + MARKER_ROOM,
    };
    const fitted = map.cameraForBounds(bounds, { padding: framing, maxZoom: 12 });
    if (fitted?.zoom !== undefined) {
      // Del encuadre solo se toma el ZOOM. El centro es el propio parque, que ya
      // es el centro de la caja, y los márgenes son los mismos del cierre: con
      // centro y márgenes idénticos en ambas etapas, el final es solo zoom y
      // Portofino no se mueve ni un píxel por la pantalla.
      panorama = {
        center: park,
        zoom: fitted.zoom + PANORAMA_TIGHTEN,
        pitch: 0,
        bearing: 0,
        pad: trackingPad(),
      };
    }
  }
  measure();

  /** @param {number} p @returns {Camera} */
  function track(p) {
    // Media de tres muestras repartidas por delante del extremo: la cámara mira
    // hacia donde va la conexión y los vértices de la vía dejan de dar tirones.
    const ahead = mixCoordinates(routePoint(p + 0.03), routePoint(p + 0.09), 0.5);
    const center = mixCoordinates(routePoint(p - 0.015), ahead, 0.62);
    return {
      center,
      zoom: compact ? 12.4 : 13.3,
      pitch: compact ? 26 : 36,
      bearing: -10,
      pad: trackingPad(),
    };
  }

  /** @param {TourPin} pin @param {number} value */
  function setPin(pin, value) {
    const opacity = Math.round(value * 40) / 40;
    if (opacityByPin.get(pin.id) === opacity) return;
    opacityByPin.set(pin.id, opacity);
    pin.element.classList.toggle('entorno-pin--arrived', opacity > 0);
    pin.element.style.setProperty('--tour-opacity', String(opacity));
    map.setFeatureState({ source: 'entorno-lugares', id: pin.id }, { opacity });
  }

  let frameId = 0;
  let progress = INTRO_END;
  let trail = 0;
  let lineOpacity = 0;
  let stopped = false;
  const start = performance.now();
  let previous = start;
  /** @type {Camera | null} */
  let settled = null;

  /**
   * Lleva la cámara hacia su objetivo con un amortiguado exponencial, en vez de
   * saltar a él en cada fotograma. Es lo que convierte el seguimiento del trazo
   * en un travelling y no en un tiritón.
   * @param {Camera} target - Cámara deseada en este instante.
   * @param {number} deltaMs - Tiempo transcurrido desde el fotograma anterior.
   * @returns {void}
   */
  function follow(target, deltaMs) {
    settled = settled
      ? mixCamera(settled, target, 1 - Math.exp(-deltaMs / FOLLOW_TAU_MS))
      : target;
    applyCamera(map, settled);
  }

  /**
   * Coloca la cámara sin amortiguar: las etapas que ya interpolan por sí mismas
   * no deben arrastrar el retardo del seguimiento.
   * @param {Camera} target - Cámara exacta de este instante.
   * @returns {void}
   */
  function place(target) {
    settled = target;
    applyCamera(map, target);
  }

  /** @param {number} timestamp */
  function tick(timestamp) {
    const delta = Math.min(64, timestamp - previous);
    previous = timestamp;
    progress = Math.min(1, INTRO_END + (timestamp - start) / DURATION_MS);
    const run = phase(progress, INTRO_END + 0.024, DRAW_END);
    const draw = ease(run);
    if (draw > trail) {
      trail = draw;
      // Un umbral sobre la longitud de la geometría mantiene el trazo fijo en la red vial.
      const gradient = ['step', ['line-progress'], gold, trail, 'rgba(0,0,0,0)'];
      map.setPaintProperty(ROUTE_LAYER, 'line-gradient', gradient);
      map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-gradient', gradient);
      marker.setLngLat(routePoint(trail));
    }
    const fade = 1 - ease(phase(progress, OVERVIEW_END, 0.99));
    const opacity = draw > 0 ? fade : 0;
    if (opacity !== lineOpacity) {
      lineOpacity = opacity;
      map.setPaintProperty(ROUTE_LAYER, 'line-opacity', opacity);
      map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-opacity', opacity * 0.5);
    }
    tip.style.opacity = String(
      ease(phase(run, 0, 0.075)) * (1 - ease(phase(run, 0.88, 1)))
    );
    if (progress < DRAW_END) {
      // Entrada al seguimiento desde el vuelo previo y, en el último tramo del
      // trazado, apertura hacia el encuadre completo: cuando la línea se cierra
      // la cámara ya está en medio, sin un alejamiento posterior aparte.
      const entry = ease(phase(progress, INTRO_END, INTRO_END + 0.05));
      const opening = ease(phase(run, OPENING_START, 1));
      const following = mixCamera(initial, track(draw), entry);
      follow(mixCamera(following, panorama, opening), delta);
    } else if (progress < OVERVIEW_END) {
      // La red completa es la protagonista: la cámara se queda quieta.
      follow(panorama, delta);
    } else {
      // Cierre: solo acercamiento. Sin giro ni inclinación que distraigan.
      /** @type {Camera} */
      const final = {
        center: park,
        zoom: compact ? 16.4 : 17.1,
        pitch: 0,
        bearing: 0,
        pad: trackingPad(),
      };
      place(mixCamera(panorama, final, easeOut(phase(progress, OVERVIEW_END, 1))));
    }
    for (const pin of pins) {
      const stop = stops.get(pin.id);
      if (stop === undefined) continue;
      const arrived = stop === 0 ? draw > 0 : trail >= stop;
      const visible = arrived ? ease(phase(trail, stop, stop + 0.048)) : 0;
      setPin(pin, progress >= DRAW_END ? (pin.id === 'portofino' ? 1 : fade) : visible);
    }

    if (progress < 1 && !stopped) frameId = requestAnimationFrame(tick);
    else marker.remove();
  }

  function resize() {
    measure();
    if (progress >= DRAW_END && progress < OVERVIEW_END) applyCamera(map, panorama);
  }
  map.on('resize', resize);
  frameId = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(frameId);
    map.off('resize', resize);
    marker.remove();
    host.classList.remove('entorno__map--touring');
    map.removeLayer(ROUTE_LAYER);
    map.removeLayer(ROUTE_GLOW_LAYER);
    map.removeSource(ROUTE_SOURCE);
  };
}
