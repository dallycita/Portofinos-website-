// @ts-check

import { MASTERPLAN_IMAGE, MASTERPLAN_PHASES } from '../data/masterplan.js';
import { createElement } from '../utils/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Envuelve una línea o grupo de datos en su máscara editorial.
 * @param {HTMLElement} element
 */
function revealLine(element) {
  element.classList.add('masterplan__reveal');
  return createElement('div', { className: 'masterplan__mask', children: [element] });
}

/**
 * @param {{ eyebrow: string, title: [string, string], description: string, phase?: 'one' | 'two' }} content
 */
function createChapter({ eyebrow, title, description, phase }) {
  const heading = createElement(phase ? 'h3' : 'h2', {
    className: 'masterplan__heading',
    children: title.map((text, index) =>
      createElement('span', {
        className: 'masterplan__mask',
        children: [
          createElement('span', {
            className: `masterplan__reveal${index ? ' masterplan__accent' : ''}`,
            text,
          }),
        ],
      })
    ),
  });
  const children = [
    revealLine(createElement('p', { className: 'masterplan__eyebrow', text: eyebrow })),
  ];

  if (phase === 'two') {
    children.push(
      revealLine(
        createElement('p', { className: 'masterplan__status', text: 'En construcción' })
      )
    );
  }

  children.push(
    heading,
    revealLine(
      createElement('p', {
        className: 'masterplan__description',
        text: description,
      })
    )
  );

  if (phase === 'two') {
    const facts = createElement('dl', {
      className: 'masterplan__facts',
      children: [
        ['Entrega estimada', '2027'],
        ['Modalidad', 'Renta'],
      ].map(([label, value]) =>
        createElement('div', {
          children: [
            createElement('dt', { text: label }),
            createElement('dd', { text: value }),
          ],
        })
      ),
    });

    children.push(
      revealLine(facts),
      revealLine(
        createElement('a', {
          className: 'masterplan__link',
          text: 'Explorar bodegas',
          attrs: { href: '#bodegas' },
          children: [
            createElement('span', { text: '↗', attrs: { 'aria-hidden': 'true' } }),
          ],
        })
      )
    );
  }

  return createElement('div', {
    className: `masterplan__chapter masterplan__chapter--${phase ?? 'overview'}`,
    children,
  });
}

function createOutlines() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add('masterplan__outlines');
  svg.setAttribute('viewBox', `0 0 ${MASTERPLAN_IMAGE.width} ${MASTERPLAN_IMAGE.height}`);

  for (const { points } of MASTERPLAN_PHASES) {
    const group = document.createElementNS(SVG_NS, 'g');
    group.classList.add('masterplan__outline');
    for (const className of ['masterplan__stroke-back', 'masterplan__stroke']) {
      const polygon = document.createElementNS(SVG_NS, 'polygon');
      polygon.classList.add(className);
      polygon.setAttribute('points', points);
      polygon.setAttribute('pathLength', '1');
      polygon.setAttribute('vector-effect', 'non-scaling-stroke');
      group.append(polygon);
    }
    svg.append(group);
  }
  return svg;
}

function createLeaders() {
  const { frameLeft, frameWidth, frameHeight } = MASTERPLAN_IMAGE;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add('masterplan__leaders');
  svg.setAttribute('viewBox', `${frameLeft} 0 ${frameWidth} ${frameHeight}`);

  for (const { anchor, label: defaultLabel, staticLabel } of MASTERPLAN_PHASES) {
    const label = staticLabel ?? defaultLabel;
    const group = document.createElementNS(SVG_NS, 'g');
    group.classList.add('masterplan__leader');
    const points = `${anchor.x},${anchor.y} ${label.x - 28},${label.y} ${label.x},${label.y}`;

    for (const className of ['masterplan__leader-back', 'masterplan__leader-line']) {
      const line = document.createElementNS(SVG_NS, 'polyline');
      line.classList.add(className);
      line.setAttribute('points', points);
      line.setAttribute('pathLength', '1');
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      group.append(line);
    }

    const point = document.createElementNS(SVG_NS, 'circle');
    point.classList.add('masterplan__anchor');
    point.setAttribute('cx', String(anchor.x));
    point.setAttribute('cy', String(anchor.y));
    point.setAttribute('r', '4.25');
    point.setAttribute('vector-effect', 'non-scaling-stroke');
    group.append(point);
    svg.append(group);
  }
  return svg;
}

/** @param {'frente' | 'aereo'} view @param {number} width @param {number} height */
function createViewImage(view, width, height) {
  const base = `${import.meta.env.BASE_URL}images/portofino-masterplan-${view}-`;
  return createElement('img', {
    attrs: {
      src: `${base}${width}.webp`,
      srcset: `${base}900.webp 900w, ${base}${width}.webp ${width}w`,
      sizes: '(max-width: 48rem) 540px, 100vw',
      width: String(width),
      height: String(height),
      loading: 'lazy',
      decoding: 'async',
      fetchpriority: 'low',
      alt: '',
    },
  });
}

/** @param {{ showFront?: boolean }} [options] */
export function createMasterplanSection({ showFront = true } = {}) {
  const { frameLeft, frameWidth, frameHeight, width, height } = MASTERPLAN_IMAGE;
  const image = createViewImage('aereo', width, height);
  const video = createElement('video', {
    className: 'masterplan__video',
    attrs: {
      'data-src': `${import.meta.env.BASE_URL}videos/portofino-masterplan-aereo.mp4`,
      autoplay: '',
      muted: '',
      loop: '',
      playsinline: '',
      preload: 'none',
      'aria-hidden': 'true',
    },
  });
  video.muted = true;

  const front = showFront
    ? [
        createElement('div', {
          className: 'masterplan__front',
          attrs: { 'aria-hidden': 'true' },
          children: [createViewImage('frente', 1488, 1057)],
        }),
      ]
    : [];

  const labels = MASTERPLAN_PHASES.map(
    ({ name, status, label: defaultLabel, staticLabel }) => {
      const label = staticLabel ?? defaultLabel;
      const element = createElement('span', {
        className: 'masterplan__label',
        text: name,
        children: status ? [createElement('span', { text: status })] : [],
      });
      element.style.setProperty(
        '--label-x',
        `${((label.x - frameLeft) / frameWidth) * 100}%`
      );
      element.style.setProperty('--label-y', `${(label.y / frameHeight) * 100}%`);
      return element;
    }
  );

  const scene = createElement('div', {
    className: 'masterplan__scene',
    attrs: {
      role: 'img',
      'aria-label':
        'Vista aérea del parque. La Fase 1 está junto a la Autopista Los Altos y la Fase 2 está detrás de la primera nave.',
    },
    children: [
      createElement('div', {
        className: 'masterplan__plane',
        children: [image, video, createOutlines()],
      }),
      createLeaders(),
      ...labels,
    ],
  });

  scene.style.setProperty('--frame-ratio', `${frameWidth} / ${frameHeight}`);
  scene.style.setProperty('--frame-offset', `${(-frameLeft / frameWidth) * 100}%`);
  scene.style.setProperty('--plane-width', `${(width / frameWidth) * 100}%`);
  scene.style.setProperty('--plane-height', `${(height / frameHeight) * 100}%`);

  const chapters = createElement('div', {
    className: 'masterplan__chapters',
    children: [
      createChapter({
        eyebrow: 'Portofino / El desarrollo',
        title: ['Un proyecto.', 'Dos fases.'],
        description: 'Infraestructura que conecta el crecimiento de occidente.',
      }),
      createChapter({
        eyebrow: 'Portofino / Fase 01',
        title: ['Conexión', 'comercial.'],
        description: 'Sobre la Autopista Los Altos, Salcajá.',
        phase: 'one',
      }),
      createChapter({
        eyebrow: 'Portofino / Fase 02',
        title: ['Bodegas', 'logísticas.'],
        description: 'Una nueva etapa para el crecimiento de tu empresa.',
        phase: 'two',
      }),
    ],
  });

  const caption = createElement('p', {
    className: 'masterplan__caption',
    text: 'Visualización del proyecto',
  });

  const progress = createElement('div', {
    className: 'masterplan__progress',
    attrs: { 'aria-hidden': 'true' },
    children: [createElement('span')],
  });

  return createElement('section', {
    className: 'masterplan',
    attrs: { id: 'desarrollo', 'aria-label': 'El desarrollo de Portofino' },
    children: [
      createElement('div', {
        className: 'masterplan__stage',
        children: [scene, ...front, chapters, caption, progress],
      }),
    ],
  });
}
