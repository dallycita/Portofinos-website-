// @ts-check

/**
 * benefits.js — Sección «Beneficios», con selector y fichas.
 *
 * Cuatro beneficios comparten un mismo espacio: se elige uno en la columna de
 * la izquierda y su ficha entra escrita línea por línea. El texto vive en
 * `data/site-content.js`; aquí solo está la composición y el movimiento.
 *
 * Con `prefers-reduced-motion` las fichas se cambian sin animación, y el
 * cambio se anuncia siempre por un `role="status"` aparte.
 *
 * @module sections/benefits
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DURATIONS, EASES, prefersReducedMotion } from '../animations/motion-tokens.js';
import { createElement } from '../utils/dom.js';
import { benefits as BENEFITS } from '../data/site-content.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Dibuja el puntero que acompaña a la invitación a elegir un beneficio.
 * @returns {SVGSVGElement} Icono decorativo.
 */
function cursorIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'm4 3 15 9-7 1.5L8 20 4 3Z M12 13.5l3.5 6');
  icon.append(path);
  return icon;
}

/**
 * Crea la sección de beneficios con su selector y sus fichas.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createBenefitsSection());
 */
export function createBenefitsSection() {
  const header = createElement('header', {
    className: 'benefits__header',
    children: [
      createElement('p', { className: 'benefits__label', text: 'Beneficios' }),
      createElement('h2', {
        className: 'benefits__title',
        attrs: { id: 'beneficios-title' },
        children: [
          'Todo lo que tu operación necesita. ',
          createElement('em', { text: 'En un mismo lugar.' }),
        ],
      }),
    ],
  });
  const options = createElement('div', {
    className: 'benefits__options',
    attrs: { role: 'group', 'aria-label': 'Selecciona un beneficio' },
    children: BENEFITS.map(({ name }, index) =>
      createElement('button', {
        className: 'benefits__option',
        attrs: {
          type: 'button',
          'aria-pressed': String(index === 0),
          'aria-controls': 'beneficios-texto',
        },
        children: [createElement('span', { text: `${name}.` })],
      })
    ),
  });
  const descriptions = createElement('div', {
    className: 'benefits__descriptions',
    attrs: { id: 'beneficios-texto' },
    children: BENEFITS.map(({ title, text }, index) =>
      createElement('div', {
        className: 'benefits__description',
        attrs: { 'aria-hidden': String(index !== 0) },
        children: [
          createElement('h3', { className: 'benefits__label', text: title }),
          createElement('p', {
            children: text.map((part, partIndex) =>
              partIndex % 2 ? createElement('strong', { text: part }) : part
            ),
          }),
        ],
      })
    ),
  });
  const chooser = createElement('div', {
    className: 'benefits__chooser',
    children: [
      createElement('div', {
        className: 'benefits__columns',
        children: [options, descriptions],
      }),
      createElement('p', {
        className: 'benefits__hint',
        children: [cursorIcon(), 'Selecciona un beneficio para conocer más.'],
      }),
    ],
  });

  return createElement('section', {
    className: 'benefits',
    attrs: { id: 'beneficios', 'aria-labelledby': 'beneficios-title' },
    children: [
      createElement('div', { className: 'container', children: [header, chooser] }),
      createElement('p', {
        className: 'visually-hidden benefits__status',
        attrs: { role: 'status' },
      }),
    ],
  });
}

/**
 * Conecta el selector de beneficios: cambio de ficha, entrada por líneas y
 * aviso para lectores de pantalla.
 *
 * No hace nada si la sección no está montada, de modo que su falla nunca
 * arrastra al resto del sitio.
 *
 * @returns {void}
 * @example
 * setupBenefits();
 */
export function setupBenefits() {
  const section = document.querySelector('#beneficios');
  const status = section?.querySelector('.benefits__status');
  if (!section || !status) return;

  const buttons = [...section.querySelectorAll('.benefits__option')];
  const panels = [...section.querySelectorAll('.benefits__description')];
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from(section, {
      backgroundColor: getComputedStyle(section)
        .getPropertyValue('--color-green-deep')
        .trim(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'top bottom-=84',
        scrub: true,
      },
    });
    gsap.from(section.querySelectorAll('.benefits__header, .benefits__chooser'), {
      y: 14,
      opacity: 0,
      duration: 0.74,
      stagger: 0.06,
      ease: EASES.reveal,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: section, start: 'top bottom-=100', once: true },
    });
  });

  let selected = 0;
  let visible = 0;
  /** @type {gsap.core.Timeline | undefined} */
  let transition;
  /** @type {SplitText | undefined} */
  let split;

  /**
   * Deja a la vista la ficha indicada y retira la anterior.
   * @param {number} index - Posición del beneficio.
   * @returns {void}
   */
  function show(index) {
    panels[visible].setAttribute('aria-hidden', 'true');
    gsap.set(panels[visible], { clearProps: 'opacity,transform' });
    panels[index].setAttribute('aria-hidden', 'false');
    visible = index;
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (selected === index) return;
      buttons[selected].setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      selected = index;
      const { title, text } = BENEFITS[index];
      status.textContent = `${title}. ${text.join('')}`;

      transition?.kill();
      split?.revert();
      split = undefined;
      gsap.set(section.querySelectorAll('.benefits__description h3'), {
        clearProps: 'opacity,transform',
      });
      const next = panels[index];
      const paragraph = next.querySelector('p');
      if (prefersReducedMotion() || !paragraph) {
        show(index);
        return;
      }

      const previous = panels[visible];
      transition = gsap.timeline();
      if (visible === index) {
        transition.to(previous, {
          y: 0,
          opacity: 1,
          duration: 0.2,
          clearProps: 'opacity,transform',
        });
        return;
      }

      split = SplitText.create(paragraph, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'benefits__line',
      });
      transition
        .to(previous, { y: -8, opacity: 0, duration: 0.2, ease: EASES.standard })
        .add(() => show(index))
        .from(
          next.querySelector('h3'),
          {
            y: 6,
            opacity: 0,
            duration: 0.36,
            ease: EASES.reveal,
            clearProps: 'opacity,transform',
            immediateRender: false,
          },
          0.2
        )
        .from(
          split.lines,
          {
            y: 14,
            opacity: 0,
            duration: DURATIONS.slow,
            stagger: 0.018,
            ease: EASES.reveal,
            immediateRender: false,
          },
          0.2
        )
        .add(() => {
          split?.revert();
          split = undefined;
        });
    });
  });
}
