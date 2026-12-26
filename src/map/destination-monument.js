// @ts-check

/**
 * destination-monument.js — Cifra protagonista del destino dentro del mapa.
 *
 * Cuando la ruta termina de dibujarse, el tiempo del destino aparece junto a su
 * marcador: la cifra grande en blanco, la unidad en dorado y cursiva, una línea
 * fina debajo y el nombre del destino. La cifra no se escribe de golpe, sube
 * hasta su valor en un recorrido breve.
 *
 * La pieza se coloca sola: sigue al marcador cuando el mapa se mueve o cambia
 * de zoom, y elige el lado con sitio para no tapar el marcador, la ruta, el
 * panel de la izquierda ni los controles del mapa.
 *
 * @module map/destination-monument
 */

import { splitTravelTime } from '../data/travel-times.js';
import { createTimeLine } from '../animations/travel-time-cascade.js';
import { prefersReducedMotion } from '../utils/environment.js';

/** Duración del recorrido de la cifra, en milisegundos. */
const COUNT_MS = 620;
/** Separación entre el marcador y la pieza, en píxeles. */
const GAP = 18;
/** Aire mínimo contra cualquier borde útil del mapa, en píxeles. */
const EDGE = 12;
/** Alto del marcador de llegada: la pieza nunca invade esa franja. */
const MARKER_HEIGHT = 46;
/** Ancho reservado a los controles de zoom en la esquina superior derecha. */
const CONTROLS = { width: 46, height: 108 };

/**
 * @typedef {'above' | 'right' | 'left' | 'below'} Placement
 */

/**
 * Ordena los lados del marcador: primero el que queda al otro lado del parque.
 *
 * La ruta llega desde Portofino, así que el lado que mira al parque es justo
 * por donde pasa la línea recién dibujada. La pieza se va al contrario.
 * @param {number} dx - Distancia horizontal desde el parque, en píxeles.
 * @param {number} dy - Distancia vertical desde el parque, en píxeles.
 * @returns {Placement[]} Lados candidatos, del mejor al peor.
 */
function placementOrder(dx, dy) {
  /** @type {Placement} */
  const horizontal = dx < 0 ? 'left' : 'right';
  /** @type {Placement} */
  const vertical = dy < 0 ? 'above' : 'below';
  /** @type {Placement} */
  const oppositeHorizontal = dx < 0 ? 'right' : 'left';
  /** @type {Placement} */
  const oppositeVertical = dy < 0 ? 'below' : 'above';
  return Math.abs(dx) >= Math.abs(dy)
    ? [horizontal, vertical, oppositeVertical, oppositeHorizontal]
    : [vertical, horizontal, oppositeHorizontal, oppositeVertical];
}

/**
 * Curva de salida del contador: rápido al principio, suave al llegar.
 * @param {number} t - Avance entre 0 y 1.
 * @returns {number} Avance suavizado.
 */
function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * Crea la cifra protagonista de un destino dentro del mapa.
 * @param {object} options - Dependencias.
 * @param {import('maplibre-gl').Map} options.map - Mapa sobre el que se coloca.
 * @param {HTMLElement} options.host - Contenedor del mapa.
 * @param {() => number} [options.reservedLeft] - Ancho ocupado por el panel.
 * @param {() => number} [options.reservedTop] - Alto tapado por la cabecera.
 * @param {[number, number]} options.park - Punto de salida de todas las rutas.
 * @param {boolean} [options.animated] - `false` escribe la cifra sin recorrido.
 * @returns {{ show: (destination: import('../data/travel-times.js').TravelDestination, at: [number, number]) => void, hide: () => void, reposition: () => void, destroy: () => void }}
 *   Mandos de la pieza.
 * @example
 * const monument = createDestinationMonument({ map, host });
 * monument.show(destination, route.end);
 */
export function createDestinationMonument({
  map,
  host,
  reservedLeft = () => 0,
  reservedTop = () => 0,
  park,
  animated = true,
}) {
  const element = document.createElement('div');
  element.className = 'entorno-monument';
  element.setAttribute('aria-hidden', 'true');

  const time = document.createElement('p');
  time.className = 'entorno-monument__time';
  const rule = document.createElement('span');
  rule.className = 'entorno-monument__rule';
  const label = document.createElement('p');
  label.className = 'entorno-monument__name';
  element.append(time, rule, label);
  host.append(element);

  /** @type {[number, number] | null} */
  let anchor = null;
  let frameId = 0;
  let visible = false;
  let shown = false;

  /**
   * Escribe un tiempo con el tratamiento editorial de la sección.
   * @param {number} minutes - Minutos que mostrar.
   * @returns {void}
   */
  function write(minutes) {
    time.replaceChildren(createTimeLine(splitTravelTime(Math.max(0, minutes))));
  }

  /**
   * Coloca la pieza junto al marcador, en el primer lado donde quepa entera.
   * @returns {void}
   */
  function place() {
    if (!anchor || !visible) return;
    const point = map.project(anchor);
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const area = {
      left: reservedLeft() + EDGE,
      top: reservedTop() + EDGE,
      right: host.clientWidth - EDGE,
      bottom: host.clientHeight - EDGE,
    };

    /** @param {Placement} side */
    const candidate = (side) => {
      if (side === 'above') {
        return { x: point.x - width / 2, y: point.y - MARKER_HEIGHT - GAP - height };
      }
      if (side === 'right') {
        return { x: point.x + GAP, y: point.y - MARKER_HEIGHT / 2 - height / 2 };
      }
      if (side === 'left') {
        return { x: point.x - GAP - width, y: point.y - MARKER_HEIGHT / 2 - height / 2 };
      }
      return { x: point.x - width / 2, y: point.y + GAP };
    };

    /** @param {{ x: number, y: number }} box */
    const fits = (box) => {
      const overControls =
        box.x + width > area.right - CONTROLS.width && box.y < area.top + CONTROLS.height;
      return (
        box.x >= area.left &&
        box.y >= area.top &&
        box.x + width <= area.right &&
        box.y + height <= area.bottom &&
        !overControls
      );
    };

    const origin = map.project(park);
    const order = placementOrder(point.x - origin.x, point.y - origin.y);
    const chosen = order.map(candidate).find(fits) ?? candidate(order[0]);
    // Si ningún lado cabe entero, al menos no se sale de la pantalla.
    const x = Math.min(Math.max(chosen.x, area.left), area.right - width);
    const y = Math.min(Math.max(chosen.y, area.top), area.bottom - height);
    element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;

    // Si el destino se sale de la parte útil del mapa, la cifra se va con él:
    // pegada al borde dejaría de señalar nada.
    const anchored =
      point.x >= area.left - GAP &&
      point.x <= area.right + GAP &&
      point.y >= area.top - MARKER_HEIGHT &&
      point.y <= area.bottom + GAP;
    element.classList.toggle('entorno-monument--visible', shown && anchored);
  }

  const onMove = () => place();
  map.on('move', onMove);
  map.on('zoom', onMove);
  map.on('resize', onMove);

  return {
    show(destination, at) {
      cancelAnimationFrame(frameId);
      anchor = at;
      visible = true;
      shown = false;
      label.textContent = destination.name;

      if (!animated || prefersReducedMotion()) {
        write(destination.minutes);
        shown = true;
        place();
        return;
      }

      // Se escribe primero la cifra final y se fija ese ancho: mientras el
      // número sube cambia de dígitos, y sin este tope la pieza se encogería y
      // crecería a cada cuadro junto al marcador.
      write(destination.minutes);
      time.style.minInlineSize = '';
      time.style.minInlineSize = `${time.offsetWidth}px`;
      place();
      // La cifra final solo sirvió para medir: se borra antes de que la pieza
      // aparezca, para que nadie vea el resultado antes de que el número suba.
      write(0);
      shown = true;
      place();
      const start = performance.now();
      /** @param {number} timestamp */
      const run = (timestamp) => {
        const progress = Math.min(1, (timestamp - start) / COUNT_MS);
        write(Math.round(destination.minutes * easeOut(progress)));
        if (progress < 1) {
          frameId = requestAnimationFrame(run);
        } else {
          write(destination.minutes);
        }
      };
      frameId = requestAnimationFrame(run);
    },
    hide() {
      cancelAnimationFrame(frameId);
      visible = false;
      shown = false;
      anchor = null;
      element.classList.remove('entorno-monument--visible');
    },
    reposition: place,
    destroy() {
      cancelAnimationFrame(frameId);
      map.off('move', onMove);
      map.off('zoom', onMove);
      map.off('resize', onMove);
      element.remove();
    },
  };
}
