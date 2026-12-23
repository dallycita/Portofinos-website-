// @ts-check

/**
 * location-camera.js — Acercamiento del mapa a la ficha de ubicación.
 *
 * No crea otro mapa: mueve el que ya está en la sección hasta el parque y
 * atenúa el trazo regional, que a esa distancia solo estorbaría. Guarda la
 * composición de partida para devolverla intacta al cerrar la ficha.
 *
 * @module map/location-camera
 */

import { prefersReducedMotion } from '../utils/environment.js';

/** Capas del recorrido de conectividad, que se atenúan al acercarse. */
const REGIONAL_LAYERS = ['entorno-conectividad-dorada', 'entorno-conectividad-halo'];
/** Duración del acercamiento al parque, en ms. Es la misma en todo el sitio. */
const MOVE_MS = 2200;
/** Duración del regreso a la composición anterior, en ms. */
const RETURN_MS = 1050;
/** Opacidad máxima del trazo regional mientras se mira el parque. */
const REGIONAL_DIM = 0.2;
/** Transición de la atenuación del trazo regional, en ms. */
const DIM_MS = 800;
/** Punto de vista sobre el parque. */
const PARK_VIEW = {
  compact: { zoom: 16.6, pitch: 0 },
  wide: { zoom: 17.1, pitch: 18 },
};
/** Parte del ancho del mapa que el panel puede ocupar como mucho. */
const PANEL_SHARE = 0.56;
const COMPACT_VIEWPORT = '(max-width: 48rem)';

/**
 * Frena al llegar, sin rebote: el acercamiento se posa sobre el parque.
 * @param {number} t - Avance de la animación, de 0 a 1.
 * @returns {number} Avance suavizado.
 */
const arrive = (t) => 1 - (1 - t) ** 3;

/**
 * Lee la composición actual de la cámara, para poder devolverla después.
 * @param {import('maplibre-gl').Map} map - Mapa de la sección.
 * @returns {{ center: import('maplibre-gl').LngLat, zoom: number, bearing: number, pitch: number, padding: import('maplibre-gl').PaddingOptions }}
 *   Centro, zoom, rumbo, inclinación y márgenes.
 * @example
 * const anterior = readLocationView(map);
 */
export function readLocationView(map) {
  return {
    center: map.getCenter(),
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
    padding: map.getPadding(),
  };
}

/**
 * Crea los mandos de cámara de la ficha de ubicación.
 *
 * Cada apertura recibe la composición a la que habrá que volver: el mapa puede
 * estar en mitad del vuelo de entrada o del recorrido, y leerla fuera sería
 * leer un fotograma cualquiera.
 *
 * @param {import('maplibre-gl').Map} map - Mapa de la sección.
 * @param {HTMLElement} host - Contenedor del mapa.
 * @param {[number, number]} park - Coordenada del parque.
 * @returns {{ open: (view: ReturnType<typeof readLocationView>) => void, close: () => void }}
 *   Mandos para acercarse al parque y volver.
 * @example
 * const camera = createLocationCamera(map, host, park);
 * camera.open(readLocationView(map));
 */
export function createLocationCamera(map, host, park) {
  /** @type {ReturnType<typeof readLocationView> | null} */
  let previous = null;
  /** Pintura original del trazo regional, para devolverla al cerrar. */
  /** @type {Map<string, { opacity: any, transition: any }>} */
  const routePaint = new Map();

  /**
   * Acerca la cámara al parque y atenúa el trazo regional.
   * @param {ReturnType<typeof readLocationView>} view - Composición de regreso.
   * @returns {void}
   */
  function open(view) {
    if (previous) return;
    previous = view;
    const reduced = prefersReducedMotion();
    const panel = host.parentElement?.querySelector('.entorno__overlay');
    const compact =
      Boolean(host.closest('.entorno--integrated')) ||
      window.matchMedia(COMPACT_VIEWPORT).matches;
    // En pantalla ancha el parque se encuadra junto al panel, no debajo de él.
    const left = compact
      ? 0
      : Math.min(panel?.clientWidth ?? 0, host.clientWidth * PANEL_SHARE);
    const target = compact ? PARK_VIEW.compact : PARK_VIEW.wide;
    host.classList.add('entorno__map--location');
    for (const layer of REGIONAL_LAYERS) {
      if (!map.getLayer(layer)) continue;
      const opacity = map.getPaintProperty(layer, 'line-opacity');
      routePaint.set(layer, {
        opacity,
        transition: map.getPaintProperty(layer, 'line-opacity-transition'),
      });
      map.setPaintProperty(layer, 'line-opacity-transition', {
        duration: reduced ? 0 : DIM_MS,
      });
      map.setPaintProperty(
        layer,
        'line-opacity',
        typeof opacity === 'number' ? Math.min(opacity, REGIONAL_DIM) : REGIONAL_DIM
      );
    }

    map.easeTo({
      center: park,
      zoom: target.zoom,
      bearing: 0,
      pitch: target.pitch,
      padding: { left, right: 0, top: 0, bottom: 0 },
      duration: reduced ? 0 : MOVE_MS,
      easing: arrive,
    });
  }

  /**
   * Devuelve la cámara y el trazo regional a como estaban al abrir.
   * @returns {void}
   */
  function close() {
    if (!previous) return;
    host.classList.remove('entorno__map--location');
    for (const [layer, values] of routePaint) {
      if (!map.getLayer(layer)) continue;
      map.setPaintProperty(layer, 'line-opacity-transition', values.transition);
      map.setPaintProperty(layer, 'line-opacity', values.opacity);
    }
    routePaint.clear();
    map.easeTo({
      ...previous,
      duration: prefersReducedMotion() ? 0 : RETURN_MS,
      easing: arrive,
    });
    previous = null;
  }

  return { open, close };
}
