// @ts-check

/**
 * travel-time-cascade.js — Cascada tipográfica del tiempo de traslado.
 *
 * Al cambiar de destino, las cifras del tiempo no se sustituyen de golpe: las
 * anteriores suben y se esconden tras su propia máscara mientras las nuevas
 * entran desde abajo, cada una con un pequeño desfase. Es una transición entre
 * dos valores completos, no un contador: nunca se ve una cifra intermedia que
 * no corresponda a ningún destino.
 *
 * Si falla, la sección sigue funcionando: quien la usa puede escribir el valor
 * directamente (ver `sections/nearby.js`).
 *
 * @module animations/travel-time-cascade
 */

import { prefersReducedMotion } from '../utils/environment.js';

/** Salida de las cifras anteriores. */
const OUT_MS = 320;
const OUT_STAGGER_MS = 35;
const OUT_EASE = 'cubic-bezier(0.55, 0, 0.4, 1)';
/** Entrada de las nuevas: más larga, para que aterricen sin brusquedad. */
const IN_MS = 690;
const IN_STAGGER_MS = 56;
const IN_DELAY_MS = 70;
const IN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Desplazamiento de salida y de entrada, en porcentaje de la propia altura. */
const OUT_SHIFT = '-110%';
const IN_SHIFT = '105%';
/** Margen sobre el final de la salida antes de retirar las cifras viejas. */
const CLEANUP_MARGIN_MS = 80;

/**
 * @typedef {object} TimePart
 * @property {string} value - Cifra (por ejemplo `20`).
 * @property {string} unit - Unidad que la acompaña (`h`, `min.`).
 */

/**
 * @typedef {object} CascadeLine
 * @property {HTMLElement} line - Fila completa de un valor.
 * @property {HTMLElement[]} characters - Piezas animables, en orden de lectura.
 */

/**
 * Crea una pieza del tiempo dentro de su máscara.
 * @param {string} text - Texto de la pieza (una cifra o una unidad).
 * @param {boolean} isUnit - `true` si es una unidad de tiempo.
 * @returns {{ cell: HTMLElement, character: HTMLElement }} Máscara y pieza.
 */
function createCell(text, isUnit) {
  const cell = document.createElement('span');
  cell.className = `entorno-times__cell${isUnit ? ' entorno-times__cell--unit' : ''}`;
  const character = document.createElement('span');
  character.className = 'entorno-times__char';
  character.textContent = text;
  cell.append(character);
  return { cell, character };
}

/**
 * Compone la fila de un valor: cada cifra por separado y su unidad entera.
 * @param {TimePart[]} parts - Piezas del tiempo.
 * @returns {CascadeLine} Fila lista para insertar.
 */
function buildLine(parts) {
  const line = document.createElement('span');
  line.className = 'entorno-times__line';
  /** @type {HTMLElement[]} */
  const characters = [];
  for (const { value, unit } of parts) {
    for (const digit of value) {
      const { cell, character } = createCell(digit, false);
      line.append(cell);
      characters.push(character);
    }
    const { cell, character } = createCell(unit, true);
    line.append(cell);
    characters.push(character);
  }
  return { line, characters };
}

/**
 * Compone la fila de un tiempo, lista para insertar sin animación.
 *
 * Es la misma estructura que anima la cascada, de modo que el primer valor que
 * se pinta y los que llegan después son exactamente el mismo tipo de pieza.
 * @param {TimePart[]} parts - Piezas del tiempo.
 * @returns {HTMLElement} Fila del valor.
 * @example
 * value.append(createTimeLine([{ value: '20', unit: 'min.' }]));
 */
export function createTimeLine(parts) {
  return buildLine(parts).line;
}

/**
 * Prepara la cascada sobre el elemento que muestra el tiempo.
 * @param {HTMLElement} host - Contenedor del tiempo (`.entorno-times__value`).
 * @returns {{ set: (parts: TimePart[]) => void, destroy: () => void }} Mandos.
 * @example
 * const cascade = createTimeCascade(value);
 * cascade.set([{ value: '20', unit: 'min.' }]);
 */
export function createTimeCascade(host) {
  // El primer valor ya está escrito en el HTML de la sección: la cascada lo
  // adopta en vez de volver a pintarlo, para no parpadear al abrirse.
  const painted = host.querySelector('.entorno-times__line');
  /** @type {CascadeLine | null} */
  let current = painted
    ? {
        line: /** @type {HTMLElement} */ (painted),
        characters: /** @type {HTMLElement[]} */ ([
          ...painted.querySelectorAll('.entorno-times__char'),
        ]),
      }
    : null;
  /** @type {Set<ReturnType<typeof setTimeout>>} */
  const timers = new Set();

  /** Retira de golpe cualquier valor que todavía estuviera saliendo. */
  function dropLeaving() {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    for (const line of host.querySelectorAll('.entorno-times__line--leaving')) {
      line.remove();
    }
  }

  /** @param {TimePart[]} parts */
  function set(parts) {
    dropLeaving();
    const previous = current;
    const next = buildLine(parts);
    current = next;

    if (prefersReducedMotion()) {
      previous?.line.remove();
      host.append(next.line);
      return;
    }

    for (const character of next.characters) {
      character.style.transform = `translateY(${IN_SHIFT})`;
      character.style.opacity = '0';
    }
    host.append(next.line);

    if (previous) {
      // La fila que se va sale del flujo: así la nueva define el ancho y nada
      // se desplaza mientras las dos conviven.
      previous.line.classList.add('entorno-times__line--leaving');
      previous.line.setAttribute('aria-hidden', 'true');
      previous.characters.forEach((character, index) => {
        const delay = index * OUT_STAGGER_MS;
        character.style.transition =
          `transform ${OUT_MS}ms ${OUT_EASE} ${delay}ms,` +
          ` opacity ${OUT_MS}ms ${OUT_EASE} ${delay}ms`;
        character.style.transform = `translateY(${OUT_SHIFT})`;
        character.style.opacity = '0';
      });
      const total =
        OUT_MS + previous.characters.length * OUT_STAGGER_MS + CLEANUP_MARGIN_MS;
      const timer = setTimeout(() => {
        previous.line.remove();
        timers.delete(timer);
      }, total);
      timers.add(timer);
    }

    // Un fotograma de margen para que el navegador registre la posición de
    // partida; sin él, la transición no tendría de dónde salir.
    requestAnimationFrame(() => {
      next.characters.forEach((character, index) => {
        const delay = IN_DELAY_MS + index * IN_STAGGER_MS;
        character.style.transition =
          `transform ${IN_MS}ms ${IN_EASE} ${delay}ms,` +
          ` opacity ${IN_MS}ms ${IN_EASE} ${delay}ms`;
        character.style.transform = 'translateY(0)';
        character.style.opacity = '1';
      });
    });
  }

  return {
    set,
    destroy() {
      dropLeaving();
      current?.line.remove();
      current = null;
    },
  };
}
