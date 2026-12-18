// @ts-check

import maplibregl from 'maplibre-gl';
import routeData from '../data/map/entorno-conectividad.json';

export const INTRO_MS = 3600;
const INTRO_END = 0.2;
const DRAW_END = 0.4;
const OVERVIEW_START = 0.55;
const OVERVIEW_END = 0.85;
const DURATION_MS = INTRO_MS / INTRO_END;
const ROUTE_SOURCE = 'entorno-conectividad';
const ROUTE_LAYER = 'entorno-conectividad-dorada';
export const LABEL_LAYER = 'entorno-etiquetas';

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
  const gold = getComputedStyle(host).getPropertyValue('--color-champagne').trim();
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

  map.addLayer(
    {
      id: ROUTE_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': gold, 'line-width': 2.8, 'line-opacity': 0 },
    },
    'etiquetas-vias-principales'
  );
  map.setPaintProperty(ROUTE_LAYER, 'line-opacity-transition', { duration: 0, delay: 0 });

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
  const bounds = new maplibregl.LngLatBounds();
  coordinates.forEach((point) => bounds.extend(point));
  pins.forEach(({ coordinate }) => bounds.extend(coordinate));

  let compact = false;
  let left = 0;
  let panorama = initial;
  function measure() {
    const wide = host.clientWidth >= 768;
    const panel = host.parentElement?.querySelector('.entorno__overlay');
    compact = !wide || !panel;
    const margin = Math.min(64, host.clientWidth * 0.1);
    left = compact
      ? 0
      : Math.min(host.clientWidth * 0.56, (panel?.clientWidth ?? 0) + margin);
    /**
     * Los márgenes del encuadre viajan con la cámara: si se calculan aquí y
     * luego se aplican otros, la red se descuadra y los puntos de los extremos
     * quedan fuera de pantalla (se veía en móvil).
     * @type {Padding}
     */
    const framing = {
      top: 54,
      bottom: 64,
      left: compact ? margin : left,
      right: margin,
    };
    const fitted = map.cameraForBounds(bounds, { padding: framing, maxZoom: 12 });
    if (fitted?.center && fitted.zoom !== undefined) {
      const center = maplibregl.LngLat.convert(fitted.center);
      panorama = {
        center: [center.lng, center.lat],
        zoom: fitted.zoom,
        pitch: 0,
        bearing: 0,
        pad: framing,
      };
    }
  }
  measure();

  /** Márgenes de las etapas que siguen al trazado: solo reservan el panel. */
  const trackingPad = () => ({ top: 0, right: 0, bottom: 0, left });

  /** @param {number} p @returns {Camera} */
  function track(p) {
    // Promedia varios metros del trazado para suavizar las curvas sin perder el extremo.
    const center = mixCoordinates(routePoint(p - 0.035), routePoint(p + 0.065), 0.59);
    return {
      center,
      zoom: compact ? 11.35 : 12.05,
      pitch: compact ? 24 : 33,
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

  /** @param {number} timestamp */
  function tick(timestamp) {
    progress = Math.min(1, INTRO_END + (timestamp - start) / DURATION_MS);
    const run = phase(progress, INTRO_END + 0.024, DRAW_END);
    const draw = ease(run);
    if (draw > trail) {
      trail = draw;
      // Un umbral sobre la longitud de la geometría mantiene el trazo fijo en la red vial.
      map.setPaintProperty(ROUTE_LAYER, 'line-gradient', [
        'step',
        ['line-progress'],
        gold,
        trail,
        'rgba(0,0,0,0)',
      ]);
      marker.setLngLat(routePoint(trail));
    }
    const fade = 1 - ease(phase(progress, OVERVIEW_END, 0.99));
    const opacity = draw > 0 ? fade : 0;
    if (opacity !== lineOpacity) {
      lineOpacity = opacity;
      map.setPaintProperty(ROUTE_LAYER, 'line-opacity', opacity);
    }
    tip.style.opacity = String(
      ease(phase(run, 0, 0.075)) * (1 - ease(phase(run, 0.88, 1)))
    );
    if (progress < DRAW_END) {
      applyCamera(
        map,
        mixCamera(
          initial,
          track(draw),
          ease(phase(progress, INTRO_END, INTRO_END + 0.032))
        )
      );
    } else if (progress < OVERVIEW_START) {
      applyCamera(
        map,
        mixCamera(track(1), panorama, ease(phase(progress, DRAW_END, OVERVIEW_START)))
      );
    } else if (progress >= OVERVIEW_END) {
      const final = {
        center: park,
        zoom: compact ? 15 : 15.5,
        pitch: compact ? 25 : 35,
        bearing: -12,
        pad: trackingPad(),
      };
      applyCamera(
        map,
        mixCamera(panorama, final, ease(phase(progress, OVERVIEW_END, 1)))
      );
    } else if (progress > OVERVIEW_START && progress - OVERVIEW_START < 0.02) {
      applyCamera(map, panorama);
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
    if (progress >= OVERVIEW_START && progress < OVERVIEW_END) applyCamera(map, panorama);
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
    map.removeSource(ROUTE_SOURCE);
  };
}
