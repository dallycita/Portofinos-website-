// @ts-check

import gsap from 'gsap';
import { getActiveLenis } from '../animations/smooth-scroll.js';
import { createElement } from '../utils/dom.js';

const SWEEP_SECONDS = 0.55;
const EXPAND_SECONDS = 0.7;
const EASE = 'power3.inOut';

/** Crea el control de la ficha con una sola etiqueta accesible. */
export function createIntegratedEdge() {
  const edge = createElement('span', {
    className: 'logistic-edge__color',
    attrs: { 'aria-hidden': 'true' },
  });
  const arrow = createElement('span', {
    className: 'logistic-edge__arrow',
    attrs: { 'aria-hidden': 'true' },
  });
  arrow.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg>';
  return createElement('button', {
    className: 'logistic-edge',
    attrs: {
      type: 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      'aria-controls': 'logistic-technical-sheet',
    },
    children: [
      createElement('span', {
        className: 'logistic-edge__text',
        text: 'Ver ficha técnica',
      }),
      edge,
      createElement('span', {
        className: 'logistic-edge__text logistic-edge__text--swept',
        text: 'Ver ficha técnica',
        attrs: { 'aria-hidden': 'true' },
      }),
      arrow,
    ],
  });
}

/**
 * Abre la ficha nativa y transforma una superficie entre la geometría del
 * botón y la del contenido. El texto de la ficha queda fuera de la escala.
 * @param {HTMLButtonElement} trigger
 * @param {HTMLElement} list Lista original de características.
 * @returns {() => void} Limpieza de la ficha y devolución de la lista.
 */
export function mountTechnicalSheet(trigger, list) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const originalListPosition = document.createComment('logistic-features');
  list.before(originalListPosition);

  const close = createElement('button', {
    className: 'logistic-sheet__close',
    attrs: { type: 'button', 'aria-label': 'Cerrar ficha técnica', autofocus: '' },
  });
  close.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';
  const scroll = createElement('div', {
    className: 'logistic-sheet__scroll',
    attrs: {
      tabindex: '0',
      'aria-label': 'Características constructivas',
      'data-lenis-prevent': '',
    },
    children: [list],
  });
  const sheet = createElement('div', {
    className: 'logistic-sheet__paper',
    children: [
      createElement('header', {
        className: 'logistic-sheet__header',
        children: [
          createElement('p', {
            className: 'logistic__label',
            text: 'Portofino / Logistic · Fase 02',
          }),
          createElement('h2', {
            attrs: { id: 'logistic-technical-title' },
            text: 'Características constructivas.',
          }),
          close,
        ],
      }),
      scroll,
    ],
  });
  const scrim = createElement('div', {
    className: 'logistic-sheet__scrim',
    attrs: { 'aria-hidden': 'true' },
  });
  const surface = createElement('div', {
    className: 'logistic-sheet__surface',
    attrs: { 'aria-hidden': 'true' },
  });
  const dialog = createElement('dialog', {
    className: 'logistic-sheet',
    attrs: {
      id: 'logistic-technical-sheet',
      'aria-labelledby': 'logistic-technical-title',
      'aria-modal': 'true',
    },
    children: [scrim, surface, sheet],
  });
  document.body.append(dialog);

  const arrow = trigger.querySelector('.logistic-edge__arrow');
  /** @type {gsap.core.Timeline | null} */
  let sequence = null;
  /** @type {ReturnType<typeof getActiveLenis>} */
  let lenis = null;
  let resumeLenis = false;
  let scrollY = 0;
  let scrollX = 0;
  let closing = false;
  let resizeFrame = 0;

  function restore() {
    if (!dialog.open) return;
    sequence?.kill();
    sequence = null;
    closing = false;
    dialog.close();
    trigger.setAttribute('aria-expanded', 'false');
    gsap.set(trigger, { clearProps: 'opacity' });
    trigger.style.removeProperty('--edge-sweep');
    if (arrow) gsap.set(arrow, { clearProps: 'transform,opacity' });
    document.documentElement.classList.remove('logistic-sheet-open');
    if (resumeLenis) lenis?.start();
    window.scrollTo({ top: scrollY, left: scrollX, behavior: 'instant' });
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function prepare() {
    sequence?.kill();
    const from = trigger.getBoundingClientRect();
    const to = sheet.getBoundingClientRect();
    const screen = dialog.getBoundingClientRect();
    const colors = getComputedStyle(dialog);
    const ivory = colors.getPropertyValue('--tone-warm').trim();
    const green = colors.getPropertyValue('--color-green').trim();
    gsap.set(surface, {
      left: to.left - screen.left,
      top: to.top - screen.top,
      width: to.width,
      height: to.height,
      transformOrigin: 'left top',
      x: from.left - to.left,
      y: from.top - to.top,
      scaleX: from.width / to.width,
      scaleY: from.height / to.height,
      backgroundColor: green,
      borderRadius: '0px 17px 0px 0px',
      autoAlpha: 0,
    });
    gsap.set(trigger, { '--edge-sweep': '0%', opacity: 1 });
    gsap.set(sheet, { opacity: 0 });
    gsap.set(scrim, { opacity: 0 });
    if (arrow) gsap.set(arrow, { x: 0, y: 0, opacity: 1 });

    const timeline = gsap.timeline({ paused: true, onReverseComplete: restore });
    timeline
      .to(trigger, { '--edge-sweep': '105%', duration: SWEEP_SECONDS, ease: EASE }, 0)
      .set(surface, { autoAlpha: 1 }, SWEEP_SECONDS)
      .set(trigger, { opacity: 0 }, SWEEP_SECONDS)
      .to(
        surface,
        {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          backgroundColor: ivory,
          borderRadius: '20px 20px 0px 0px',
          duration: EXPAND_SECONDS,
          ease: EASE,
        },
        SWEEP_SECONDS
      )
      .to(scrim, { opacity: 1, duration: 0.45, ease: 'sine.out' }, SWEEP_SECONDS + 0.06)
      .to(sheet, { opacity: 1, duration: 0.32, ease: 'sine.out' }, SWEEP_SECONDS + 0.36);
    if (arrow) {
      timeline
        .to(arrow, { x: 7, y: -7, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.07)
        .set(arrow, { x: -6, y: 6 }, 0.27)
        .to(arrow, { x: 0, y: 0, opacity: 1, duration: 0.23, ease: 'power2.out' }, 0.27);
    }
    sequence = timeline;
    return timeline;
  }

  function open() {
    if (dialog.open) return;
    ({ scrollY, scrollX } = window);
    lenis = getActiveLenis();
    resumeLenis = Boolean(lenis && !lenis.isStopped);
    if (resumeLenis) lenis?.stop();
    document.documentElement.classList.add('logistic-sheet-open');
    trigger.setAttribute('aria-expanded', 'true');
    scroll.scrollTop = 0;
    dialog.showModal();
    close.focus({ preventScroll: true });
    const timeline = prepare();
    if (motion.matches) timeline.progress(1, true);
    else timeline.play();
  }

  function requestClose() {
    if (!dialog.open || closing) return;
    closing = true;
    if (motion.matches || !sequence || sequence.time() < 0.01) restore();
    else sequence.timeScale(1.09).reverse();
  }

  function reframe() {
    if (!dialog.open || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (!dialog.open) return;
      if (closing) restore();
      else prepare().progress(1, true);
    });
  }

  trigger.addEventListener('click', open, options);
  close.addEventListener('click', requestClose, options);
  scrim.addEventListener('click', requestClose, options);
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      requestClose();
    },
    options
  );
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Tab') return;
      if (
        event.shiftKey
          ? document.activeElement === close
          : document.activeElement === scroll
      ) {
        event.preventDefault();
        (event.shiftKey ? scroll : close).focus({ preventScroll: true });
      }
    },
    options
  );
  window.addEventListener('resize', reframe, options);
  window.visualViewport?.addEventListener('resize', reframe, options);
  motion.addEventListener('change', reframe, options);

  return () => {
    listeners.abort();
    cancelAnimationFrame(resizeFrame);
    restore();
    originalListPosition.replaceWith(list);
    dialog.remove();
  };
}
