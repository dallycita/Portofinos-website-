// @ts-check

/**
 * benefits.js — Sección «Beneficios», como recorrido hilado.
 *
 * Los beneficios se leen uno tras otro mientras se baja, enhebrados por una
 * línea que avanza con el scroll y marca una estación en cada uno. El texto
 * vive en `data/site-content.js`; aquí están la composición y el movimiento.
 *
 * Con `prefers-reduced-motion` el hilo no se anima y los beneficios quedan
 * legibles desde el principio.
 *
 * @module sections/benefits
 */

import { createElement } from '../utils/dom.js';
import { benefits } from '../data/site-content.js';
import { features } from '../config/features.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DURATION = 8500;

/**
 * Crea un elemento SVG con sus atributos.
 * @template {keyof SVGElementTagNameMap} T
 * @param {T} tag - Nombre del elemento.
 * @param {Record<string, string>} attrs - Atributos a poner.
 * @returns {SVGElementTagNameMap[T]} Elemento creado.
 */
function svgElement(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

/** @param {string} variant @param {string} viewBox @param {string} fill @param {string} trim */
function createEdge(variant, viewBox, fill, trim) {
  const edge = svgElement('svg', {
    class: `benefits__edge benefits__edge--${variant}`,
    viewBox,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  edge.append(
    svgElement('path', { d: fill }),
    svgElement('path', {
      class: 'benefits__edge-trim',
      d: trim,
      'vector-effect': 'non-scaling-stroke',
    })
  );
  return edge;
}

/**
 * Crea la sección de beneficios con su hilo y sus estaciones.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createBenefitsSection());
 */
export function createBenefitsSection() {
  const thread = svgElement('svg', {
    class: 'benefits__thread',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  thread.append(
    svgElement('path', { class: 'benefits__thread-base' }),
    svgElement('path', { class: 'benefits__thread-active' }),
    ...benefits.map(() =>
      svgElement('circle', { class: 'benefits__connection', r: '3' })
    ),
    svgElement('circle', { class: 'benefits__pulse', r: '3.5' })
  );

  return createElement('section', {
    className: 'benefits',
    attrs: { id: 'beneficios', 'aria-labelledby': 'beneficios-title' },
    children: [
      createElement('header', {
        className: 'benefits__header',
        children: [
          createElement('div', {
            className: 'container',
            children: [
              createElement('p', {
                className: 'benefits__label',
                text: 'Beneficios / Portofino',
              }),
              createElement('h2', {
                className: 'benefits__title',
                attrs: { id: 'beneficios-title' },
                children: [
                  'Todo lo que tu operación necesita. ',
                  createElement('em', { text: 'En un mismo lugar.' }),
                ],
              }),
            ],
          }),
          createEdge(
            'phone',
            '0 0 1000 100',
            'M0 0H1000V10C791 11 669 34 498 60S161 92 0 100Z',
            'M1000 10C791 11 669 34 498 60S161 92 0 100'
          ),
          createEdge(
            'split',
            '0 0 100 1000',
            'M0 0H43C85 159 87 294 63 475S26 727 56 1000H0Z',
            'M43 0C85 159 87 294 63 475S26 727 56 1000'
          ),
          createEdge(
            'gallery',
            '0 0 1000 100',
            'M0 0H1000V21C784 20 678 67 490 69S176 60 0 77Z',
            'M1000 21C784 20 678 67 490 69S176 60 0 77'
          ),
        ],
      }),
      createElement('div', {
        className: 'benefits__entries container',
        children: benefits.map(({ name, text }, index) =>
          createElement('div', {
            className: 'benefits__entry',
            attrs: { 'data-benefit': String(index) },
            children: [
              createElement('h3', {
                className: 'benefits__name',
                children: [
                  createElement('span', {
                    className: 'benefits__title-content',
                    children: [
                      `${name}.`,
                      createElement('span', {
                        className: 'benefits__sweep',
                        attrs: { 'aria-hidden': 'true' },
                        children: [
                          createElement('span', {
                            className: 'benefits__sweep-left',
                            children: [
                              createElement('span', {
                                className: 'benefits__sweep-right',
                                children: [
                                  createElement('span', {
                                    className: 'benefits__sweep-ink',
                                    text: `${name}.`,
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              // El contenido queda disponible también con la lámina desactivada.
              createElement('div', {
                className: 'benefits__panel',
                attrs: { id: `beneficio-panel-${index}` },
                children: [
                  createElement('p', {
                    className: 'benefits__text',
                    children: text.map((part, position) =>
                      position % 2 ? createElement('strong', { text: part }) : part
                    ),
                  }),
                ],
              }),
            ],
          })
        ),
      }),
      thread,
    ],
  });
}

/** @typedef {{ x: number, y: number }} Point */

/**
 * El hilo entra desde la cornisa y atraviesa la calle entre columnas.
 * Sus tangentes son verticales junto a cada texto para mantener el trazo continuo.
 * @param {Point[]} points @param {boolean} narrow
 * @returns {string[]}
 */
function curveSegments(points, narrow) {
  return points.slice(1).map((end, index) => {
    const start = points[index];
    const height = end.y - start.y;
    if (index === 0 && narrow) {
      const bend = end.y - 34;
      return `M${start.x} ${start.y}C${start.x - (start.x - end.x) * 0.65} ${start.y + 8} ${end.x} ${bend - 15} ${end.x} ${bend}C${end.x} ${bend + 12} ${end.x} ${end.y - 10} ${end.x} ${end.y}`;
    }
    const firstX = index === 0 ? start.x - (start.x - end.x) * 0.22 : start.x;
    const firstY = start.y + height * (index % 2 ? 0.6 : 0.46);
    const secondY = end.y - height * (index % 2 ? 0.3 : 0.5);
    return `M${start.x} ${start.y}C${firstX} ${firstY} ${end.x} ${secondY} ${end.x} ${end.y}`;
  });
}

/**
 * Conecta el recorrido: traza el hilo, lo hace avanzar con el scroll y
 * descubre cada beneficio al alcanzarlo.
 *
 * No hace nada si la sección no está montada, de modo que su falla nunca
 * arrastra al resto del sitio.
 *
 * @returns {(() => void) | undefined} Limpieza del recorrido.
 * @example
 * setupBenefits();
 */
function mountBenefitsFlow() {
  const section = document.querySelector('#beneficios');
  const header = section?.querySelector('.benefits__header');
  const edge = header?.querySelector('.benefits__edge');
  const thread = section?.querySelector('.benefits__thread');
  const base = thread?.querySelector('path');
  const active = thread?.querySelector('path.benefits__thread-active');
  const pulse = thread?.querySelector('circle.benefits__pulse');
  if (
    !section ||
    !header ||
    !edge ||
    !thread ||
    !base ||
    !(active instanceof SVGPathElement) ||
    !(pulse instanceof SVGCircleElement)
  )
    return;

  const entries = [...section.querySelectorAll('.benefits__entry')];
  const headings = [...section.querySelectorAll('.benefits__name')];
  const connections = [...thread.querySelectorAll('circle.benefits__connection')];
  const mobile = matchMedia('(max-width: 47rem)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const measurePath = svgElement('path', {});
  const states = entries.map(() => ({ entered: false, seen: false, swept: false }));
  let length = 0;
  /** @type {number[]} */
  let stations = [];
  /** @type {number[]} */
  let originalStations = [];
  /** @type {DOMPoint[]} */
  let pulsePoints = [];
  let reached = 0;
  let progress = 0;
  let started = false;
  let finished = false;
  let closed = false;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };

  const layout = () => {
    const bounds = section.getBoundingClientRect();
    const headerBounds = header.getBoundingClientRect();
    const boxes = entries.map((entry) => entry.getBoundingClientRect());
    const left = Math.max(...boxes.filter((_, i) => i % 2 === 0).map((box) => box.right));
    const right = Math.min(...boxes.filter((_, i) => i % 2 === 1).map((box) => box.left));
    const narrow = mobile.matches;
    const gutter = narrow ? boxes[0].left - 19 : (left + right) / 2;
    const anchors = headings.map((heading, i) => {
      const box = heading.getBoundingClientRect();
      return {
        x: narrow
          ? gutter + (i % 2 ? 4 : -4) - bounds.left
          : [left + 23, right - 31, left + 39, right - 23][i] - bounds.left,
        y: box.top - bounds.top + box.height * 0.53,
      };
    });
    const origin = {
      x: bounds.width - (narrow ? 23 : Math.max(50, bounds.width * 0.095)),
      y:
        headerBounds.bottom -
        bounds.top -
        edge.getBoundingClientRect().height -
        (narrow ? 0 : 9),
    };
    const end = {
      x: narrow
        ? gutter + 10 - bounds.left
        : gutter - (right - left) * 0.36 - bounds.left,
      y: bounds.height - (narrow ? 24 : 17),
    };
    const segments = curveSegments([origin, ...anchors, end], narrow);
    const d = segments
      .map((segment, i) => (i ? segment.slice(segment.indexOf('C')) : segment))
      .join('');
    thread.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    base.setAttribute('d', d);
    active.setAttribute('d', d);
    length = active.getTotalLength();
    active.setAttribute('stroke-dasharray', String(length));
    if (started && !finished) samplePulse();

    let cumulative = 0;
    const lengths = segments.map((segment) => {
      measurePath.setAttribute('d', segment);
      cumulative += measurePath.getTotalLength();
      return cumulative;
    });
    stations = [0, ...lengths.map((distance) => distance / cumulative)];

    anchors.forEach((point, index) => {
      connections[index].setAttribute('cx', String(point.x));
      connections[index].setAttribute('cy', String(point.y));
    });
    render();
  };

  const samplePulse = () => {
    const steps = Math.max(1, Math.ceil(length / 8));
    pulsePoints = Array.from({ length: steps + 1 }, (_, i) =>
      active.getPointAtLength((length * i) / steps)
    );
  };

  function sweep(/** @type {number} */ index) {
    const state = states[index];
    if (
      reduced.matches ||
      index >= reached ||
      !state.entered ||
      !state.seen ||
      state.swept
    )
      return;
    state.swept = true;
    headings[index].classList.add('benefits__name--swept');
  }

  const render = () => {
    if (!length) return;
    let position = progress;
    if (originalStations.length && originalStations !== stations && progress < 1) {
      // Conserva el tramo y su progreso relativo al cambiar el encuadre.
      const next = originalStations.findIndex((station) => station > progress);
      const previous = next - 1;
      const ratio =
        (progress - originalStations[previous]) /
        (originalStations[next] - originalStations[previous]);
      position = stations[previous] + ratio * (stations[next] - stations[previous]);
    }

    active.setAttribute('stroke-dashoffset', String((1 - position) * length));
    if (pulsePoints.length > 1) {
      const sample = position * (pulsePoints.length - 1);
      const index = Math.min(Math.floor(sample), pulsePoints.length - 2);
      const ratio = sample - index;
      const from = pulsePoints[index];
      const to = pulsePoints[index + 1];
      pulse.style.translate = `${from.x + (to.x - from.x) * ratio}px ${from.y + (to.y - from.y) * ratio}px`;
    }
    if (!started || finished) return;

    while (reached < connections.length && position >= stations[reached + 1]) {
      const index = reached++;
      connections[index].classList.add('benefits__connection--reached');
      sweep(index);
    }
  };

  function complete() {
    finished = true;
    progress = 1;
    section?.classList.remove('benefits--running');
    connections.forEach((connection) =>
      connection.classList.add('benefits__connection--reached')
    );
    render();
  }

  function play() {
    if (started || finished || !length) return;
    started = true;
    originalStations = stations;
    samplePulse();
    section?.classList.add('benefits--running');
    const start = performance.now();
    /** @param {number} now */
    function frame(now) {
      if (finished || closed) return;
      const phase = Math.min(1, (now - start) / DURATION);
      progress = (1 - Math.cos(Math.PI * phase)) / 2;
      render();
      if (phase === 1) complete();
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  layout();
  const geometry = new ResizeObserver(layout);
  geometry.observe(section);
  document.fonts.ready.then(() => {
    if (!closed) layout();
  });

  const viewport = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      viewport.disconnect();
      play();
    },
    { threshold: 0.5 }
  );

  const entrance = new IntersectionObserver(
    (changes, observer) => {
      for (const change of changes) {
        if (change.intersectionRatio < 0.15) continue;
        const index = headings.indexOf(change.target);
        if (index < 0) change.target.classList.add('benefits__entry--entering');
        else {
          states[index].seen = true;
          sweep(index);
        }
        observer.unobserve(change.target);
      }
    },
    { threshold: 0.15 }
  );

  entries.forEach((entry, index) => {
    entry.addEventListener(
      'animationend',
      (event) => {
        if (
          !(event instanceof AnimationEvent) ||
          event.animationName !== 'benefits-title-enter'
        )
          return;
        states[index].entered = true;
        sweep(index);
      },
      options
    );
    headings[index].addEventListener(
      'animationend',
      (event) => {
        if (
          event instanceof AnimationEvent &&
          event.animationName === 'benefits-ink-shift'
        )
          headings[index].classList.remove('benefits__name--swept');
      },
      options
    );
  });

  if (reduced.matches) complete();
  else {
    section.classList.add('benefits--editorial-entry');
    [...entries, ...headings].forEach((element) => entrance.observe(element));
    viewport.observe(header);
  }

  reduced.addEventListener(
    'change',
    (event) => {
      if (!event.matches) return;
      viewport.disconnect();
      entrance.disconnect();
      section.classList.remove('benefits--editorial-entry');
      headings.forEach((heading) => heading.classList.remove('benefits__name--swept'));
      complete();
    },
    options
  );

  return () => {
    closed = true;
    listeners.abort();
    geometry.disconnect();
    viewport.disconnect();
    entrance.disconnect();
    section.classList.remove('benefits--running', 'benefits--editorial-entry');
    for (const entry of entries) entry.classList.remove('benefits__entry--entering');
    for (const heading of headings) heading.classList.remove('benefits__name--swept');
    for (const connection of connections)
      connection.classList.remove('benefits__connection--reached');
    pulse.style.removeProperty('translate');
  };
}

/** Activa el hilo en las composiciones que lo utilizan. */
export function setupBenefits() {
  if (!features.benefitsArchitecture) mountBenefitsFlow();
}
