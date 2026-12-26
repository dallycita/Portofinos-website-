// @ts-check

/**
 * route-explorer.js — Exploración de una ruta concreta desde Portofino.
 *
 * Es la segunda composición de la sección del entorno: el visitante elige un
 * destino y el mapa dibuja ESA conexión, en marfil, sobre las carreteras
 * reales, con su propia secuencia de cámara (origen, trazado, alejamiento).
 * No toca el recorrido general de conectividad ni su coreografía: trabaja sobre
 * la misma instancia del mapa, con sus propias capas y marcadores.
 *
 * Las geometrías son las de `data/map/tiempos-rutas.json`, descargadas una vez
 * de OSRM; aquí no se pide nada a ninguna API.
 *
 * @module map/route-explorer
 */

import maplibregl from 'maplibre-gl';
import routeData from '../data/map/tiempos-rutas.json';
import { travelDestinations } from '../data/travel-times.js';
import { createDestinationMonument } from './destination-monument.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { features } from '../config/features.js';
import { createPin } from './place-pin.js';
import {
  applyCamera,
  createRoutePath,
  ease,
  easeOut,
  mixCamera,
  mixCoordinates,
  phase,
  readCamera,
} from './camera-path.js';

/** @typedef {import('./camera-path.js').Coordinate} Coordinate */
/** @typedef {import('./camera-path.js').Camera} Camera */
/** @typedef {import('./camera-path.js').RoutePath} RoutePath */

const ROUTE_SOURCE = 'entorno-ruta-destino';
const ROUTE_LAYER = 'entorno-ruta-destino-linea';
const ROUTE_GLOW_LAYER = 'entorno-ruta-destino-halo';
/** Capa del estilo base por debajo de la cual entra la ruta: los nombres mandan. */
const BENEATH_LAYER = 'etiquetas-vias-principales';

/** Etapa A: la cámara se coloca sobre el origen antes de trazar. */
const PREP_MS = 700;
/** Etapa B–C: trazado y seguimiento. Las rutas largas piden algo más de aire. */
const DRAW_MIN_MS = 1800;
const DRAW_MAX_MS = 3400;
const DRAW_PER_KM_MS = 9;
const INTEGRATED_DRAW_MS = 1300;
const INTEGRATED_FADE_MS = 160;
const INTEGRATED_CAMERA_MS = 580;
/** Etapa E: alejamiento hasta encuadrar la conexión completa. */
const PULL_MS = 1700;
/** Constante de tiempo del amortiguado de cámara, en ms. */
const FOLLOW_TAU_MS = 240;
/** Holgura para el cuerpo y el nombre del pin, que sobresalen de su punto. */
const MARKER_ROOM = 46;
/** Parte de la ruta que se ve mientras la cámara acompaña al trazo. */
const VISIBLE_SHARE = 0.33;
/**
 * En teléfono el mapa es una franja baja: el seguimiento encuadra por el lado
 * corto para que el trazo no se salga por arriba y por abajo.
 */
const PHONE_FOLLOW_RATIO = 1.2;
/** Límites del acercamiento de seguimiento: ni una vista mundial ni una lupa. */
const FOLLOW_ZOOM_MIN = 8.4;
const FOLLOW_ZOOM_MAX = 13.8;
/** Tamaño de tesela de MapLibre, para pasar de longitud de Mercator a píxeles. */
const TILE_SIZE = 512;
/** Radio terrestre medio en kilómetros, para medir el largo de cada ruta. */
const EARTH_RADIUS_KM = 6371;

/**
 * Longitud aproximada de una polilínea en kilómetros.
 * @param {Coordinate[]} coordinates - Puntos de la vía.
 * @returns {number} Longitud en kilómetros.
 */
function measureKilometres(coordinates) {
  let total = 0;
  for (let i = 1; i < coordinates.length; i += 1) {
    const [lonA, latA] = coordinates[i - 1];
    const [lonB, latB] = coordinates[i];
    const meanLat = (((latA + latB) / 2) * Math.PI) / 180;
    const dx = (((lonB - lonA) * Math.PI) / 180) * Math.cos(meanLat);
    const dy = ((latB - latA) * Math.PI) / 180;
    total += Math.hypot(dx, dy) * EARTH_RADIUS_KM;
  }
  return total;
}

/**
 * Prepara una vez la geometría y las medidas de cada destino.
 * @returns {Map<string, { path: RoutePath, end: Coordinate, kilometres: number, bounds: import('maplibre-gl').LngLatBounds }>} Rutas listas.
 */
function prepareRoutes() {
  const prepared = new Map();
  for (const destination of travelDestinations) {
    const route = /** @type {{ end: Coordinate, points: Coordinate[] }} */ (
      /** @type {Record<string, unknown>} */ (routeData.routes)[destination.id]
    );
    if (!route) continue;
    const bounds = new maplibregl.LngLatBounds();
    route.points.forEach((point) => bounds.extend(point));
    prepared.set(destination.id, {
      path: createRoutePath(route.points),
      end: route.end,
      kilometres: measureKilometres(route.points),
      bounds,
    });
  }
  return prepared;
}

/**
 * Crea el explorador de rutas sobre un mapa ya cargado.
 *
 * No dibuja nada hasta que alguien llama a `show`: mientras tanto el mapa sigue
 * siendo el del recorrido general.
 * @param {object} options - Opciones.
 * @param {import('maplibre-gl').Map} options.map - Mapa del entorno.
 * @param {HTMLElement} options.host - Contenedor del mapa.
 * @param {Coordinate} options.park - Coordenada del parque (origen de todas las rutas).
 * @param {Array<{ id: string, element: HTMLElement }>} [options.generalPins] - Marcadores del recorrido general, que se atenúan mientras se explora.
 * @returns {{ show: (id: string) => void, hide: (returnCamera?: boolean) => void, suspendReturn: () => void, destroy: () => void }} Mandos del explorador.
 * @example
 * const explorer = createRouteExplorer({ map, host, park });
 * explorer.show('totonicapan');
 */
export function createRouteExplorer({ map, host, park, generalPins = [] }) {
  const routes = prepareRoutes();
  const ivory = getComputedStyle(host).getPropertyValue('--color-button-ivory').trim();
  const gold = getComputedStyle(host).getPropertyValue('--color-gold-brand').trim();
  const integrated = () => Boolean(host.closest('.entorno--integrated'));
  /** La composición de teléfono conserva la coreografía de cámara completa. */
  const phone = () => Boolean(host.closest('.entorno--compass'));

  map.addSource(ROUTE_SOURCE, {
    type: 'geojson',
    lineMetrics: true,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://routing.openstreetmap.de/">OSRM</a>',
    data: {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: [] },
    },
  });
  const beneath = map.getLayer(BENEATH_LAYER) ? BENEATH_LAYER : undefined;
  map.addLayer(
    {
      id: ROUTE_GLOW_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ivory, 'line-width': 8, 'line-blur': 6, 'line-opacity': 0 },
    },
    beneath
  );
  map.addLayer(
    {
      id: ROUTE_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ivory, 'line-width': 3, 'line-opacity': 0 },
    },
    beneath
  );
  for (const layer of [ROUTE_GLOW_LAYER, ROUTE_LAYER]) {
    map.setPaintProperty(layer, 'line-opacity-transition', { duration: 0, delay: 0 });
  }

  const tip = document.createElement('span');
  tip.className = 'entorno__route-tip entorno__route-tip--ivory';
  tip.setAttribute('aria-hidden', 'true');
  const tipMarker = new maplibregl.Marker({ element: tip, subpixelPositioning: true });
  let tipAttached = false;

  /**
   * Alto de la cabecera fija que pisa el mapa, en píxeles.
   *
   * La cabecera flota sobre el mapa: lo que tape no cuenta como sitio libre.
   * @returns {number} Píxeles tapados desde el borde superior del mapa.
   */
  function headerCover() {
    const header = document.querySelector('.site-header');
    if (!header || header.classList.contains('site-header--hidden')) return 0;
    const bar = header.getBoundingClientRect();
    const area = host.getBoundingClientRect();
    return Math.max(0, Math.min(bar.bottom - area.top, area.height));
  }

  /** Cifra protagonista: aparece junto al marcador cuando la ruta ya llegó. */
  const monument = createDestinationMonument({
    map,
    host,
    reservedLeft: () => left,
    reservedTop: () => headerCover(),
    park,
    animated: features.travelTimeCascade,
  });

  /** Marcadores propios del explorador, uno por destino, creados al primer uso. */
  /** @type {Map<string, { marker: import('maplibre-gl').Marker, element: HTMLElement }>} */
  const markers = new Map();

  /** @param {string} id @returns {HTMLElement | null} */
  function markerFor(id) {
    const route = routes.get(id);
    if (!route) return null;
    const existing = markers.get(id);
    if (existing) return existing.element;
    const destination = travelDestinations.find((item) => item.id === id);
    const element = createPin('dest', destination?.name ?? id);
    element.style.setProperty('--tour-opacity', '0');
    const marker = new maplibregl.Marker({
      element,
      anchor: 'bottom',
      subpixelPositioning: true,
    });
    marker.setLngLat(route.end).addTo(map);
    markers.set(id, { marker, element });
    return element;
  }

  let compact = false;
  let phoneLayout = false;
  let left = 0;

  /** Márgenes compartidos por las etapas que siguen al trazo. */
  const trackingPad = () => ({ top: 0, right: 0, bottom: 0, left });

  function measure() {
    const panel = host.parentElement?.querySelector('.entorno__overlay');
    compact = integrated() || !panel;
    phoneLayout = phone();
    const margin = Math.min(64, host.clientWidth * 0.1);
    left = compact
      ? 0
      : Math.min(host.clientWidth * 0.6, (panel?.clientWidth ?? 0) + margin + 56);
  }
  measure();

  /**
   * Encuadre final de una ruta: la conexión entera, con el parque y el destino.
   *
   * `cameraForBounds` devuelve su encuadre RELATIVO a los márgenes que el mapa
   * ya tiene puestos: los suma a los que se le pasan. Por eso aquí solo se le
   * pide la holgura de los bordes —el hueco del panel ya está en el margen
   * izquierdo del mapa— y la cámara resultante se aplica con esos mismos
   * márgenes. Pasárselos dos veces no solo descuadraba la ruta: con el panel
   * contado dos veces no cabía en el lienzo y no devolvía encuadre alguno.
   * @param {{ bounds: import('maplibre-gl').LngLatBounds }} route - Ruta preparada.
   * @returns {Camera} Cámara del encuadre completo.
   */
  function framing(route) {
    const margin = Math.min(64, host.clientWidth * 0.1);
    const bounds = new maplibregl.LngLatBounds(
      route.bounds.getSouthWest(),
      route.bounds.getNorthEast()
    );
    bounds.extend(park);
    // En teléfono el mapa es bajo y los controles de zoom ocupan su esquina
    // superior derecha: se reserva aire arriba y a la derecha para que ningún
    // marcador quede debajo de ellos.
    const fitted = map.cameraForBounds(bounds, {
      padding: phoneLayout
        ? { top: 54, bottom: 46, left: margin, right: margin + 34 }
        : {
            top: integrated() ? 36 : 54 + MARKER_ROOM,
            bottom: integrated() ? 27 : 64 + MARKER_ROOM,
            left: integrated() ? margin : (compact ? margin : 0) + MARKER_ROOM,
            right: integrated() ? margin + 24 : margin + MARKER_ROOM,
          },
      maxZoom: 13.5,
    });
    const center = fitted?.center;
    return {
      center:
        center && 'lng' in center
          ? [center.lng, center.lat]
          : /** @type {Coordinate} */ (park),
      zoom: fitted?.zoom ?? 9,
      pitch: 0,
      bearing: 0,
      pad: trackingPad(),
    };
  }

  /**
   * Acercamiento con el que la cámara acompaña al trazo.
   *
   * Depende del largo de la ruta: con un zoom fijo, las rutas cortas quedarían
   * lejanas y las largas obligarían a un viaje interminable por el territorio.
   * @param {RoutePath} path - Geometría de la ruta.
   * @returns {number} Nivel de zoom del seguimiento.
   */
  function followZoom(path) {
    const available = phoneLayout
      ? Math.min(host.clientWidth, host.clientHeight * PHONE_FOLLOW_RATIO)
      : Math.max(240, host.clientWidth - (compact ? 0 : left));
    const span = Math.max(path.length * VISIBLE_SHARE, 1e-6);
    const zoom = Math.log2(available / (TILE_SIZE * span));
    return Math.min(FOLLOW_ZOOM_MAX, Math.max(FOLLOW_ZOOM_MIN, zoom));
  }

  let frameId = 0;
  /** @type {string | null} */
  let activeId = null;
  /** @type {Camera | null} */
  let settledCamera = null;
  /** @type {Map<string, string>} */
  const savedPinOpacity = new Map();
  let touringWasOn = false;
  let open = false;
  let animating = false;

  /** @param {Camera} target @param {number} deltaMs */
  function follow(target, deltaMs) {
    settledCamera = settledCamera
      ? mixCamera(settledCamera, target, 1 - Math.exp(-deltaMs / FOLLOW_TAU_MS))
      : target;
    applyCamera(map, settledCamera);
  }

  /** @param {Camera} target */
  function place(target) {
    settledCamera = target;
    applyCamera(map, target);
  }

  /** @param {Coordinate[]} coordinates */
  function setGeometry(coordinates) {
    const source = /** @type {import('maplibre-gl').GeoJSONSource} */ (
      map.getSource(ROUTE_SOURCE)
    );
    source?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates },
    });
  }

  /** @param {number} drawn Fracción ya dibujada de la ruta. */
  function paintTrail(drawn) {
    const gradient = [
      'step',
      ['line-progress'],
      integrated() ? gold : ivory,
      drawn,
      'rgba(0,0,0,0)',
    ];
    map.setPaintProperty(ROUTE_LAYER, 'line-gradient', gradient);
    map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-gradient', gradient);
  }

  /** @param {number} opacity */
  function paintOpacity(opacity) {
    map.setPaintProperty(ROUTE_LAYER, 'line-opacity', opacity);
    map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-opacity', opacity * 0.45);
  }

  /**
   * Dibuja la conexión en el encuadre completo de un mapa de poca altura.
   * @param {RoutePath} path
   * @param {Camera} from
   * @param {Camera} target
   * @param {number} previousOpacity
   * @param {() => void} onArrival - Qué hacer cuando la línea llega al destino.
   */
  function drawIntegrated(path, from, target, previousOpacity, onArrival) {
    const fade = previousOpacity > 0 ? INTEGRATED_FADE_MS : 0;
    const start = performance.now();
    let started = false;
    animating = true;

    /** @param {number} timestamp */
    function tick(timestamp) {
      const elapsed = timestamp - start;
      if (elapsed < fade) {
        paintOpacity(previousOpacity * (1 - ease(elapsed / fade)));
      } else {
        if (!started) {
          setGeometry(path.coordinates);
          paintOpacity(1);
          started = true;
        }
        const progress = Math.min(1, (elapsed - fade) / INTEGRATED_DRAW_MS);
        paintTrail(ease(progress));
        const cameraProgress = Math.min(1, (elapsed - fade) / INTEGRATED_CAMERA_MS);
        if (cameraProgress < 1 || settledCamera !== target) {
          place(
            cameraProgress < 1 ? mixCamera(from, target, ease(cameraProgress)) : target
          );
        }
        if (progress === 1) {
          const settled = activeId ? routes.get(activeId) : null;
          if (settled) place(framing(settled));
          onArrival();
          animating = false;
          return;
        }
      }
      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);
  }

  /** Atenúa los marcadores del recorrido general mientras se explora una ruta. */
  function dimGeneralPins() {
    if (savedPinOpacity.size > 0) return;
    touringWasOn = host.classList.contains('entorno__map--touring');
    host.classList.add('entorno__map--touring');
    for (const pin of generalPins) {
      savedPinOpacity.set(pin.id, pin.element.style.getPropertyValue('--tour-opacity'));
      pin.element.style.setProperty('--tour-opacity', pin.id === 'portofino' ? '1' : '0');
    }
  }

  /** Devuelve los marcadores generales al estado en que estaban. */
  function restoreGeneralPins() {
    for (const pin of generalPins) {
      const saved = savedPinOpacity.get(pin.id);
      if (saved) pin.element.style.setProperty('--tour-opacity', saved);
      else pin.element.style.removeProperty('--tour-opacity');
    }
    savedPinOpacity.clear();
    if (!touringWasOn) host.classList.remove('entorno__map--touring');
  }

  /**
   * Dibuja una ruta y ejecuta su secuencia de cámara.
   * @param {string} id - Identificador del destino.
   * @returns {void}
   */
  function show(id) {
    const route = routes.get(id);
    if (!route) return;
    const { path } = route;
    const integratedLayout = integrated();
    if (integratedLayout && open && activeId === id) return;
    const previousOpacity = open
      ? Number(map.getPaintProperty(ROUTE_LAYER, 'line-opacity'))
      : 0;
    cancelAnimationFrame(frameId);
    // Cambio rápido de destino: la cifra anterior se retira y su recorrido se
    // cancela antes de empezar el siguiente. Nunca se acumulan dos.
    monument.hide();
    measure();
    dimGeneralPins();
    host.classList.add('entorno__map--exploring');

    // El marcador del destino anterior se apaga; el nuevo espera a que la línea
    // llegue hasta él.
    for (const [markerId, entry] of markers) {
      if (markerId !== id) entry.element.style.setProperty('--tour-opacity', '0');
    }
    const destinationPin = markerFor(id);
    destinationPin?.style.setProperty('--tour-opacity', integratedLayout ? '1' : '0');

    activeId = id;
    open = true;
    // Los márgenes del mapa se ponen al día con el panel ANTES de medir, para
    // que el encuadre que devuelve `framing` sea el que de verdad se aplica.
    const from = {
      ...((integratedLayout && !phoneLayout ? null : settledCamera) ?? readCamera(map)),
      pad: trackingPad(),
    };
    place(from);

    const target = framing(route);
    const reduced = prefersReducedMotion();
    /** Saca la cifra protagonista sobre el final de la ruta. */
    const revealMonument = () => {
      const destination = travelDestinations.find((item) => item.id === id);
      if (destination) monument.show(destination, route.end);
    };
    tip.style.opacity = '0';
    // En el teléfono apaisado, la vista integrada dibuja la ruta de una pieza.
    if (integratedLayout && !phoneLayout && !reduced) {
      drawIntegrated(path, from, target, previousOpacity, revealMonument);
      return;
    }
    setGeometry(path.coordinates);
    paintTrail(0);
    if (reduced) {
      // Sin movimiento: la conexión completa y su encuadre, de una vez.
      paintTrail(1);
      map.setPaintProperty(ROUTE_LAYER, 'line-opacity', 1);
      map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-opacity', 0.5);
      destinationPin?.style.setProperty('--tour-opacity', '1');
      place(target);
      revealMonument();
      animating = false;
      return;
    }

    // La coordenada va antes de montar el marcador: MapLibre la necesita ya.
    tipMarker.setLngLat(path.pointAt(0));
    if (!tipAttached) {
      tipMarker.addTo(map);
      tipAttached = true;
    }

    const drawMs = Math.min(
      DRAW_MAX_MS,
      Math.max(DRAW_MIN_MS, DRAW_MIN_MS + route.kilometres * DRAW_PER_KM_MS)
    );
    const totalMs = PREP_MS + drawMs + PULL_MS;
    const drawEnd = (PREP_MS + drawMs) / totalMs;
    const prepEnd = PREP_MS / totalMs;
    const zoom = followZoom(path);

    /** @type {Camera} */
    const origin = {
      center: park,
      zoom: Math.min(zoom + 1.4, compact ? 13.6 : 14.4),
      pitch: compact ? 24 : 32,
      bearing: -10,
      pad: trackingPad(),
    };

    /** @param {number} p @returns {Camera} */
    function track(p) {
      const ahead = mixCoordinates(path.pointAt(p + 0.03), path.pointAt(p + 0.09), 0.5);
      return {
        center: mixCoordinates(path.pointAt(p - 0.015), ahead, 0.62),
        zoom,
        pitch: compact ? 24 : 32,
        bearing: -10,
        pad: trackingPad(),
      };
    }

    const start = performance.now();
    let previous = start;
    let trail = 0;
    let arrived = false;
    animating = true;

    /** @param {number} timestamp */
    function tick(timestamp) {
      const delta = Math.min(64, timestamp - previous);
      previous = timestamp;
      const progress = Math.min(1, (timestamp - start) / totalMs);
      const run = phase(progress, prepEnd, drawEnd);
      const drawn = ease(run);
      if (drawn > trail) {
        trail = drawn;
        paintTrail(trail);
        tipMarker.setLngLat(path.pointAt(trail));
      }
      const opacity = ease(phase(progress, 0, prepEnd * 0.8));
      map.setPaintProperty(ROUTE_LAYER, 'line-opacity', opacity);
      map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-opacity', opacity * 0.45);
      tip.style.opacity = String(
        ease(phase(run, 0, 0.08)) * (1 - ease(phase(run, 0.9, 1)))
      );
      destinationPin?.style.setProperty(
        '--tour-opacity',
        String(ease(phase(run, 0.88, 1)))
      );
      if (run >= 1 && !arrived) {
        arrived = true;
        revealMonument();
      }

      if (progress < prepEnd) {
        place(mixCamera(from, origin, easeOut(phase(progress, 0, prepEnd))));
      } else if (progress < drawEnd) {
        follow(track(drawn), delta);
      } else {
        // Etapa E: alejamiento hasta la conexión completa. Al llegar, la cámara
        // se detiene: no hay acercamiento posterior ni reinicio.
        place(mixCamera(track(1), target, easeOut(phase(progress, drawEnd, 1))));
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        animating = false;
        tip.style.opacity = '0';
      }
    }

    frameId = requestAnimationFrame(tick);
  }

  /**
   * Retira la ruta individual y devuelve el mapa a la composición general.
   * @returns {void}
   */
  function hide(returnCamera = true) {
    cancelAnimationFrame(frameId);
    open = false;
    animating = false;
    activeId = null;
    tip.style.opacity = '0';
    monument.hide();
    map.setPaintProperty(ROUTE_LAYER, 'line-opacity', 0);
    map.setPaintProperty(ROUTE_GLOW_LAYER, 'line-opacity', 0);
    for (const entry of markers.values()) {
      entry.element.style.setProperty('--tour-opacity', '0');
    }
    host.classList.remove('entorno__map--exploring');
    restoreGeneralPins();
    if (!returnCamera) {
      settledCamera = null;
      return;
    }
    // Vuelta a la composición con la que cierra el recorrido general: Portofino
    // de cerca. Se recupera, no se reinicia la animación.
    /** @type {Camera} */
    const general = {
      center: park,
      zoom: compact ? 16.4 : 17.1,
      pitch: 0,
      bearing: 0,
      pad: trackingPad(),
    };
    const from = settledCamera ?? readCamera(map);
    const start = performance.now();
    settledCamera = from;
    /** @param {number} timestamp */
    function back(timestamp) {
      const progress = Math.min(1, (timestamp - start) / PULL_MS);
      place(mixCamera(from, general, easeOut(progress)));
      if (progress < 1 && !open) frameId = requestAnimationFrame(back);
    }
    if (prefersReducedMotion()) place(general);
    else frameId = requestAnimationFrame(back);
  }

  // Al cambiar el tamaño no se repite la animación: se vuelve a calcular el
  // encuadre de la ruta activa, que es lo único que depende del viewport.
  function resize() {
    measure();
    const route = activeId ? routes.get(activeId) : null;
    if (open && !animating && route) {
      paintTrail(1);
      place(framing(route));
    }
  }
  map.on('resize', resize);

  return {
    show,
    hide,
    suspendReturn() {
      if (open) return;
      cancelAnimationFrame(frameId);
      settledCamera = null;
    },
    destroy() {
      cancelAnimationFrame(frameId);
      map.off('resize', resize);
      tipMarker.remove();
      for (const entry of markers.values()) entry.marker.remove();
      markers.clear();
      restoreGeneralPins();
      host.classList.remove('entorno__map--exploring');
      if (map.getLayer(ROUTE_LAYER)) map.removeLayer(ROUTE_LAYER);
      if (map.getLayer(ROUTE_GLOW_LAYER)) map.removeLayer(ROUTE_GLOW_LAYER);
      if (map.getSource(ROUTE_SOURCE)) map.removeSource(ROUTE_SOURCE);
    },
  };
}
