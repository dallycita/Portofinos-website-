// @ts-check

/**
 * Mapa interactivo del entorno y secuencia de llegada a Portofino.
 * La cámara se acerca al valle cuando el mapa entra en pantalla y los
 * marcadores aparecen desde el parque hacia los destinos cercanos.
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
import { prepareRoadReveal } from './road-reveal.js';
import { computeWaveDelays, LABEL_REVEAL_DELAY_MS } from './pin-reveal.js';
import { playConnectivityTour } from './connectivity-tour.js';
import { createRouteExplorer } from './route-explorer.js';
import { createPin } from './place-pin.js';
import { createLocationCamera, readLocationView } from './location-camera.js';
import { enableNavigationFeedback } from './navigation-feedback.js';

const COMPACT_LABELS_VIEW =
  '(max-width: 40rem), (max-width: 48rem) and (max-height: 31rem) and (orientation: landscape)';
const START_ZOOM = 7.5;
const ENTRANCE_MS = 3600;
const REVEAL_ZOOM_PROGRESS = 0.86;
const LABELS_LAYER_ID = 'entorno-etiquetas';
/** Radio (en grados) alrededor del parque para considerar un destino «cercano». */
const NEAR_RADIUS_DEG = 0.3;
/** Tamaño del tiempo de viaje frente al nombre del destino: acompaña, no compite. */
const TIME_FONT_SCALE = 0.78;

/**
 * Espera a que se vea el mapa y sincroniza los pines con el zoom de la cámara.
 *
 * Es la etapa 01 del recorrido: el acercamiento a la región mientras se dibujan
 * las vías. Cuando hay recorrido de conectividad, esta función no enciende las
 * etiquetas ni los pines: de eso se encarga el trazado dorado al alcanzarlos.
 * @param {import('maplibre-gl').Map} map
 * @param {HTMLElement} host
 * @param {[number, number]} center
 * @param {ReturnType<typeof prepareRoadReveal> | null} revealRoads
 * @param {(() => void) | null} [startTour] - Arranca la etapa 02 al terminar el vuelo.
 * @param {(() => void) | null} [onSettled] - Avisa, una sola vez, de que la
 *   cámara de llegada ya no manda: lo que esperaba su turno puede empezar.
 */
function playEntrance(
  map,
  host,
  center,
  revealRoads,
  startTour = null,
  onSettled = null
) {
  let cancelled = false;
  let finished = false;
  let roadsStarted = false;
  let settled = false;

  /** Cede el mando de la cámara, pase lo que pase con el vuelo. */
  function settle() {
    if (settled) return;
    settled = true;
    onSettled?.();
  }

  function startRoadReveal() {
    if (roadsStarted) return;
    roadsStarted = true;
    revealRoads?.(map);
  }

  // `reveal` corre a mitad del vuelo (al alcanzar el zoom), así que no puede
  // soltar el `moveend`: es el que encadena el recorrido al terminar.
  function reveal() {
    map.off('move', revealAtZoom);
    host.classList.add('entorno__map--revealed');
    if (!startTour || cancelled) {
      map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity', 1);
    }
  }

  /** Fin del vuelo de entrada: encadena el recorrido sin corte. */
  function finish() {
    finished = true;
    reveal();
    settle();
    if (!cancelled) {
      startTour?.();
    }
  }

  /** Un gesto del visitante manda: se abandona el recorrido automático. */
  function cancelTour() {
    cancelled = true;
    host.classList.remove('entorno__map--touring');
    map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity', 1);
  }

  function getTarget() {
    const compact = Boolean(host.closest('.entorno--integrated'));
    return {
      center,
      zoom: compact ? 10.35 : 11,
      pitch: compact ? 28 : 38,
      bearing: -12,
      offset: /** @type {[number, number]} */ ([
        compact ? 0 : host.clientWidth * 0.22,
        0,
      ]),
    };
  }

  let revealZoom = 0;
  function revealAtZoom() {
    if (map.getZoom() >= revealZoom) {
      reveal();
    }
  }

  function stopWaiting() {
    observer?.disconnect();
    map.off('movestart', onManualMove);
    map.off('remove', stopWaiting);
  }

  /** @param {import('maplibre-gl').MapLibreEvent} event */
  function onManualMove(event) {
    if ('originalEvent' in event) {
      finished = true;
      stopWaiting();
      cancelTour();
      host.classList.add('entorno__map--live');
      startRoadReveal();
      reveal();
      settle();
    }
  }

  function start() {
    stopWaiting();
    const target = getTarget();
    host.classList.add('entorno__map--live');
    if (prefersReducedMotion()) {
      finished = true;
      map.easeTo({ ...target, duration: 0 });
      startRoadReveal();
      cancelTour();
      reveal();
      settle();
      return;
    }

    revealZoom = START_ZOOM + (target.zoom - START_ZOOM) * REVEAL_ZOOM_PROGRESS;
    map.on('move', revealAtZoom);
    // Si un gesto interrumpe la cámara, los marcadores también quedan disponibles.
    map.once('moveend', finish);
    map.easeTo({
      ...target,
      duration: ENTRANCE_MS,
      easing: (t) => t * t * (3 - 2 * t),
    });
    startRoadReveal();
  }

  const observer =
    typeof IntersectionObserver === 'undefined' || prefersReducedMotion()
      ? null
      : new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.intersectionRatio >= 0.22)) {
              start();
            }
          },
          { threshold: 0.22 }
        );

  if (observer) {
    map.on('movestart', onManualMove);
    map.once('remove', stopWaiting);
    observer.observe(host);
  } else {
    start();
  }

  return () => {
    if (finished) {
      settle();
      return;
    }
    finished = true;
    stopWaiting();
    map.off('moveend', finish);
    cancelTour();
    map.stop();
    host.classList.add('entorno__map--live');
    reveal();
    startRoadReveal();
    settle();
  };
}

/**
 * Adapta un tiempo de viaje al mapa quitándole el signo «≈».
 *
 * La tipografía de las teselas no trae ese glifo y lo dibuja como «=», que diría
 * justo lo contrario. La ficha «Tiempos aproximados en vehículo» ya advierte que
 * son estimados, así que en el mapa basta la cifra.
 * @param {string} time - Tiempo tal como vive en `data/` (por ejemplo `≈ 15 min`).
 * @returns {string} Tiempo sin el signo (por ejemplo `15 min`).
 * @example
 * toMapTime('≈ 15 min'); // '15 min'
 */
function toMapTime(time) {
  return time.replace('≈', '').trim();
}

/**
 * Añade una capa de etiquetas con los nombres de los lugares importantes.
 *
 * Es una capa `symbol` de MapLibre (no etiquetas en el DOM) para aprovechar su
 * detección de colisiones: coloca cada nombre alrededor de su punto y oculta los
 * que no caben, de modo que el racimo de destinos no se amontona. Solo nombra el
 * parque y sus destinos; el resto del mapa queda sin texto.
 *
 * Bajo el nombre del destino va su tiempo aproximado en vehículo, en una
 * segunda línea más pequeña. Los destinos cuyo tiempo el cliente aún no
 * confirma se quedan solo con el nombre: no se inventa un tiempo.
 * @param {import('maplibre-gl').Map} map - Mapa ya cargado.
 * @param {Array<{ id: string, name: string, kind: string, time: string, lngLat: [number, number] }>} places - Lugares.
 * @returns {void}
 */
function addPlaceLabels(map, places) {
  const viewport = window.matchMedia(COMPACT_LABELS_VIEW);
  /** @returns {import('maplibre-gl').ExpressionSpecification} Anclajes de las etiquetas. */
  const anchorOffsets = () => [
    'match',
    ['get', 'kind'],
    'park',
    ['literal', ['top', [0, 0.75], 'right', [-1.5, 0]]],
    [
      'literal',
      viewport.matches
        ? ['top', [0, 1], 'left', [1.5, 0], 'right', [-1.5, 0]]
        : ['left', [1.5, 0], 'right', [-1.5, 0], 'top', [0, 1]],
    ],
  ];
  map.addSource('entorno-lugares', {
    type: 'geojson',
    // `promoteId` convierte el identificador del lugar en el id de la entidad,
    // que es lo que el recorrido usa para encender su nombre al llegar.
    promoteId: 'id',
    data: {
      type: 'FeatureCollection',
      features: places.map((place) => ({
        type: 'Feature',
        properties: {
          id: place.id,
          name: place.name,
          kind: place.kind,
          time: place.time,
        },
        geometry: { type: 'Point', coordinates: place.lngLat },
      })),
    },
  });
  map.addLayer({
    id: 'entorno-etiquetas',
    type: 'symbol',
    source: 'entorno-lugares',
    layout: {
      'text-field': [
        'case',
        ['==', ['get', 'time'], ''],
        ['format', ['get', 'name'], {}],
        [
          'format',
          ['get', 'name'],
          {},
          '\n',
          {},
          ['get', 'time'],
          { 'font-scale': TIME_FONT_SCALE },
        ],
      ],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-max-width': viewport.matches ? 7 : 10,
      'text-transform': 'uppercase',
      'text-letter-spacing': 0.06,
      // El nombre de Portofino se coloca primero debajo de su propio pin.
      'text-variable-anchor-offset': anchorOffsets(),
      'text-justify': 'auto',
      'symbol-sort-key': ['match', ['get', 'kind'], 'park', 0, 1],
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': ['match', ['get', 'kind'], 'park', '#c8b08a', '#ffffff'],
      'text-halo-color': '#061c16',
      'text-halo-width': 1.4,
      // Ocultas durante el vuelo: entran con los pines, no antes.
      'text-opacity': 0,
    },
  });
  const resizeLabels = () => {
    map.setLayoutProperty(LABELS_LAYER_ID, 'text-max-width', viewport.matches ? 7 : 10);
    map.setLayoutProperty(
      LABELS_LAYER_ID,
      'text-variable-anchor-offset',
      anchorOffsets()
    );
  };
  viewport.addEventListener('change', resizeLabels);
  map.once('remove', () => viewport.removeEventListener('change', resizeLabels));
  if (!prefersReducedMotion()) {
    map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity-transition', {
      duration: 520,
      delay: LABEL_REVEAL_DELAY_MS,
    });
  }
}

/**
 * Inicializa el mapa interactivo del entorno dentro de `host`.
 * @param {object} options - Opciones.
 * @param {HTMLElement} options.host - Contenedor del mapa.
 * @returns {Promise<{ map: import('maplibre-gl').Map, showRoute: (id: string) => void, hideRoute: () => void, showLocation: () => void, hideLocation: () => void }>}
 *   El mapa ya cargado y los mandos del explorador de tiempos.
 * @example
 * const { showRoute } = await createEntornoMap({ host });
 * showRoute('totonicapan');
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

  const reducedMotion = prefersReducedMotion();
  const style = createGreenStyle();
  const revealRoads = reducedMotion ? null : prepareRoadReveal(style);
  const map = new maplibregl.Map({
    container: host,
    style,
    center: park,
    zoom: START_ZOOM,
    pitch: 8,
    bearing: 5,
    attributionControl: { compact: true },
    locale: {
      'AttributionControl.ToggleAttribution': 'Mostrar u ocultar las atribuciones',
      'AttributionControl.MapFeedback': 'Enviar comentarios sobre el mapa',
      'Map.Title': 'Mapa',
      'Marker.Title': 'Marcador del mapa',
      'NavigationControl.ResetBearing': 'Orientar el mapa hacia el norte',
      'NavigationControl.ZoomIn': 'Acercar',
      'NavigationControl.ZoomOut': 'Alejar',
      'Popup.Close': 'Cerrar ventana',
    },
    fadeDuration: reducedMotion ? 0 : 460,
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
  enableNavigationFeedback(host);

  await map.once('load');

  // Marcador del parque (origen), con su etiqueta.
  const parkPopup = new maplibregl.Popup({
    offset: [0, -44],
    closeButton: false,
  }).setHTML(
    `<strong>Parque Industrial Portofino</strong><span>Km 192.5 · Autopista Los Altos${
      parkLocationIsApproximate ? ' · ubicación aproximada' : ''
    }</span>`
  );
  const parkPin = createPin('park', 'Parque Industrial Portofino');
  new maplibregl.Marker({
    element: parkPin,
    subpixelPositioning: true,
    anchor: 'bottom',
  })
    .setLngLat(park)
    .setPopup(parkPopup)
    .addTo(map);

  /**
   * Pines en el orden que el recorrido necesita: identificador, coordenada y el
   * elemento que se enciende cuando el trazado dorado llega.
   * @type {Array<{ id: string, coordinate: [number, number], element: HTMLElement }>}
   */
  const tourPins = [{ id: 'portofino', coordinate: park, element: parkPin }];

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
    const element = createPin('dest', place.name, delays[index]);
    /** @type {[number, number]} */
    const coordinate = [place.coordinates.longitude, place.coordinates.latitude];
    new maplibregl.Marker({ element, anchor: 'bottom', subpixelPositioning: true })
      .setLngLat(coordinate)
      .setPopup(popup)
      .addTo(map);
    tourPins.push({ id: place.id, coordinate, element });
  });

  // Etiquetas de lo importante (parque + destinos cercanos), con colisiones gestionadas.
  addPlaceLabels(map, [
    { id: 'portofino', name: 'Portofino', kind: 'park', time: '', lngLat: park },
    ...nearPlaces.map((place) => ({
      id: place.id,
      name: place.name.replace(/\s+\([^)]*\)$/, ''),
      kind: 'dest',
      // Sin tiempo confirmado la etiqueta se queda solo con el nombre.
      time: isPending(place.carTime) ? '' : toMapTime(place.carTime),
      lngLat: /** @type {[number, number]} */ ([
        place.coordinates.longitude,
        place.coordinates.latitude,
      ]),
    })),
  ]);

  // Etapa 02 en adelante: el trazado dorado y su coreografía de cámara. Se marca
  // el contenedor desde ya para que los pines esperen al trazado en vez de
  // entrar en oleada con el vuelo de aproximación.
  /** @type {{ stop: () => void, settle: () => void } | null} */
  let tour = null;
  let exploring = false;
  let startTour = null;
  /** La composición de teléfono, donde el mapa y su resultado van juntos. */
  const phone = () => Boolean(host.closest('.entorno--compass'));
  let entranceSettled = false;
  /** Ruta que espera a que termine el vuelo de llegada, en teléfono. */
  /** @type {string | null} */
  let pendingRoute = null;
  if (!reducedMotion) {
    host.classList.add('entorno__map--touring');
    // El retardo de la oleada no aplica: cada nombre entra con su conexión.
    map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity-transition', {
      duration: 240,
      delay: 0,
    });
    startTour = () => {
      // Si el visitante ya abrió el explorador, el recorrido general no arranca
      // detrás de él: serían dos animaciones peleando por la misma cámara.
      if (exploring || pendingRoute) return;
      tour = playConnectivityTour(map, host, tourPins, park);
      // Si el visitante toma el mapa, el recorrido cede el control.
      map.once('dragstart', () => {
        tour?.stop();
        tour = null;
        map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity', 1);
      });
    };
  }

  const finishEntrance = playEntrance(map, host, park, revealRoads, startTour, () => {
    entranceSettled = true;
    if (!pendingRoute) return;
    const waiting = pendingRoute;
    pendingRoute = null;
    startRoute(waiting);
  });

  const explorer = createRouteExplorer({ map, host, park, generalPins: tourPins });
  const location = createLocationCamera(map, host, park);

  /**
   * Entrega la cámara al explorador y dibuja la ruta de un destino.
   * @param {string} id - Identificador del destino.
   * @returns {void}
   */
  function startRoute(id) {
    if (!exploring) {
      exploring = true;
      map.stop();
      if (tour) {
        tour.settle();
      } else {
        // El recorrido no llegó a correr (movimiento reducido, apertura muy
        // temprana o la composición de teléfono): el mapa se queda con todos
        // sus nombres y marcadores.
        map.setPaintProperty(LABELS_LAYER_ID, 'text-opacity', 1);
        for (const pin of tourPins) {
          pin.element.style.setProperty('--tour-opacity', '1');
        }
      }
    }
    explorer.show(id);
  }

  return {
    map,
    showLocation() {
      pendingRoute = null;
      const previous = readLocationView(map);
      finishEntrance();
      if (exploring && host.closest('.entorno--integrated')) {
        explorer.hide(false);
        exploring = false;
      }
      explorer.suspendReturn();
      if (tour) {
        tour.settle();
        // La composición del recorrido se estabiliza antes del siguiente render.
        map.jumpTo(previous);
      }
      location.open(previous);
    },
    hideLocation: location.close,
    /**
     * Abre el explorador sobre un destino. Antes deja el recorrido general en
     * su composición final: no se reinicia ni se destruye, se adelanta.
     * @param {string} id - Identificador del destino.
     * @returns {void}
     */
    showRoute(id) {
      // En teléfono la ruta es la continuación del vuelo de llegada, no su
      // interrupción: espera su turno y entra con la cámara ya entregada.
      if (phone() && !entranceSettled) {
        pendingRoute = id;
        return;
      }
      if (!exploring && host.closest('.entorno--integrated')) finishEntrance();
      startRoute(id);
    },
    /**
     * Cierra el explorador y recupera la composición general.
     * @returns {void}
     */
    hideRoute() {
      exploring = false;
      explorer.hide();
    },
  };
}
