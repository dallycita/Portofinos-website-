// @ts-check

import gsap from 'gsap';
import { createElement } from '../utils/dom.js';
import { benefits } from '../data/site-content.js';
import { createBenefitIcon } from '../components/benefit-icons.js';
import { createBenefitDrawing, sealRatio } from '../components/benefit-drawings.js';
import { prepareBenefitIllustration } from './benefits-illustrations.js';

const EASE = 'power3.out';
const OPEN_SECONDS = 0.72;
const ICON_SECONDS = 0.85;
const CLOSE_SECONDS = 0.55;
const GALLERY_VIEW =
  '(min-width: 75rem) and (orientation: landscape) and (pointer: fine) and (hover: hover)';
const SPLIT_VIEW = '(min-width: 43rem)';
const SHORT_TOUCH_VIEW =
  '(orientation: landscape) and (pointer: coarse) and (max-height: 31rem)';

/**
 * @typedef {object} BenefitPanel
 * @property {string} kind
 * @property {HTMLElement} entry
 * @property {HTMLButtonElement} trigger
 * @property {HTMLElement} icon
 * @property {HTMLElement} title
 * @property {HTMLElement} panel
 * @property {HTMLElement} content
 * @property {HTMLElement} figure
 * @property {HTMLElement} seal
 * @property {HTMLElement} label
 * @property {HTMLElement} text
 * @property {SVGSVGElement | null} drawing
 * @property {gsap.core.Timeline | null} sketch
 * @property {(() => void) | null} revertSketch
 */

/** @param {BenefitPanel} item */
function openPose(item) {
  const trigger = item.trigger.getBoundingClientRect();
  const anchor = item.seal.getBoundingClientRect();
  const icon = item.icon;
  return {
    x: anchor.left - trigger.left,
    y: anchor.top - trigger.top - (trigger.height - icon.offsetHeight) / 2,
    scale: anchor.width / (icon.offsetWidth || 1),
    titleX: -parseFloat(getComputedStyle(item.title).marginInlineStart),
  };
}

/** @param {HTMLElement} icon @param {HTMLElement} target @param {DOMRect} origin */
function dockIcon(icon, target, origin) {
  target.prepend(icon);
  gsap.set(icon, { clearProps: 'transform,transformOrigin' });
  const destination = icon.getBoundingClientRect();
  gsap.set(icon, {
    x: origin.x - destination.x,
    y: origin.y - destination.y,
    scale: origin.width / (destination.width || 1),
    transformOrigin: 'left top',
  });
}

/** @returns {HTMLElement} Lámina neutra del escenario de escritorio. */
function createGalleryReference() {
  const reference = createElement('div', {
    className: 'benefits__gallery-reference',
    attrs: { 'aria-hidden': 'true' },
  });
  reference.innerHTML = `<svg viewBox="0 0 320 165" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
    <path d="M25 119 151 56 295 112 168 153ZM68 97l141 57M108 77l142 55M69 137 201 74m-81 77 125-59" opacity=".46"/>
    <path d="M104 99V65l58-28 63 24v35l-61 27Zm0-34 60 23 61-27m-61 27v35"/>
    <path d="m104 65-18-7m76-21V20m63 41 23-10m-84 72v13" opacity=".65"/>
  </svg>`;
  return reference;
}

/** @param {HTMLElement} section */
function mount(section) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const galleryView = matchMedia(GALLERY_VIEW);
  const touchInput = matchMedia('(any-pointer: coarse)');
  const splitView = matchMedia(SPLIT_VIEW);
  const shortTouch = matchMedia(SHORT_TOUCH_VIEW);
  const foundEntries = section.querySelector('.benefits__entries');
  if (!(foundEntries instanceof HTMLElement)) return;
  const entries = foundEntries;
  const gallery = createElement('div', {
    className: 'benefits__gallery',
    children: [createGalleryReference()],
  });
  entries.replaceWith(
    createElement('div', { className: 'benefits__body', children: [gallery] })
  );
  gallery.before(entries);
  gallery.hidden = true;
  /** @type {BenefitPanel[]} */
  const panels = [];
  /** @type {gsap.core.Timeline | null} */
  let motion = null;
  let selected = -1;
  let width = section.clientWidth;
  let mode = 'phone';
  let started = false;
  const entrance = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting || entry.intersectionRatio < 0.17 || mode === 'phone')
        return;
      started = true;
      entrance.disconnect();
      select(0);
    },
    { threshold: 0.17 }
  );

  /** @param {BenefitPanel} item */
  function configureSketch(item) {
    item.revertSketch?.();
    item.revertSketch = null;
    item.sketch = null;
    const drawing = item.drawing;
    if (reduced.matches || !drawing) return;
    const context = gsap.context(() => {
      item.sketch = prepareBenefitIllustration(item.kind, drawing);
    }, drawing);
    item.revertSketch = () => context.revert();
  }

  for (const [index, entry] of [
    ...section.querySelectorAll('.benefits__entry'),
  ].entries()) {
    const heading = entry.querySelector('.benefits__name');
    const title = heading?.querySelector('.benefits__title-content');
    const panel = entry.querySelector('.benefits__panel');
    const text = panel?.querySelector('.benefits__text');
    if (
      !(entry instanceof HTMLElement) ||
      !heading ||
      !(title instanceof HTMLElement) ||
      !(panel instanceof HTMLElement) ||
      !(text instanceof HTMLElement)
    )
      continue;

    const benefit = benefits[index];
    const glyph = createBenefitIcon(benefit.icon);
    const icon = createElement('span', {
      className: 'benefits__icon',
      attrs: { 'aria-hidden': 'true' },
      children: glyph ? [glyph] : [],
    });
    const trigger = createElement('button', {
      className: 'benefits__trigger',
      attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': panel.id },
      children: [
        icon,
        title,
        createElement('span', {
          className: 'benefits__sign',
          attrs: { 'aria-hidden': 'true' },
        }),
      ],
    });
    heading.append(trigger);

    const seal = createElement('span', {
      className: 'benefits__seal',
      attrs: { 'aria-hidden': 'true' },
    });
    seal.style.setProperty('--benefits-seal-ratio', String(sealRatio(benefit.icon)));
    const drawing = createBenefitDrawing(benefit.icon);
    const label = createElement('p', {
      className: 'benefits__figure-label',
      text: benefit.label,
    });
    const figure = createElement('div', {
      className: 'benefits__figure',
      children: [
        label,
        createElement('div', {
          className: 'benefits__plate',
          children: drawing ? [seal, drawing] : [seal],
        }),
      ],
    });
    const content = createElement('div', {
      className: 'benefits__panel-content',
      children: [figure, text],
    });
    panel.append(content);
    const slot = panels.length;
    /** @type {BenefitPanel} */
    const item = {
      kind: benefit.icon,
      entry,
      trigger,
      icon,
      title,
      panel,
      content,
      figure,
      seal,
      label,
      text,
      drawing,
      sketch: null,
      revertSketch: null,
    };
    configureSketch(item);
    panel.hidden = true;
    panel.inert = true;
    panels.push(item);
    trigger.addEventListener('click', () => {
      started = true;
      entrance.disconnect();
      select(selected === slot ? -1 : slot);
    });
  }

  /** @param {BenefitPanel} item */
  function settleClosed(item) {
    item.panel.hidden = true;
    item.figure.hidden = mode === 'gallery';
    item.figure.inert = mode === 'gallery';
    item.sketch?.pause(0);
    gsap.set([item.panel, item.icon, item.title, item.label, item.text], {
      clearProps: 'height,opacity,transform,transformOrigin',
    });
    if (item.drawing) gsap.set(item.drawing, { clearProps: 'opacity' });
  }

  /** @param {number} index @param {boolean} [immediate] */
  function select(index, immediate = false) {
    motion?.kill();
    selected = index;
    const next = panels[index];
    const inGallery = mode === 'gallery';
    gallery.classList.toggle('benefits__gallery--active', Boolean(next));

    for (const item of panels) {
      const open = item === next;
      item.entry.classList.toggle('benefits__entry--open', open);
      item.trigger.setAttribute('aria-expanded', String(open));
      item.panel.inert = !open;
      item.figure.inert = inGallery && !open;
      if (!open) item.sketch?.pause();
    }

    if (next?.panel.hidden) {
      gsap.set(next.panel, { height: 0, opacity: 0 });
      gsap.set(next.label, { opacity: 0, y: 5 });
      gsap.set(next.text, { opacity: 0, y: 6 });
      next.panel.hidden = false;
    }

    const pose = next ? openPose(next) : null;
    const endHeight = next?.content.getBoundingClientRect().height;
    const closing = panels.filter((item) => item !== next && !item.panel.hidden);
    if (inGallery) {
      // Anclar el mismo icono a su destino antes de animarlo. Al regresar, la
      // fila puede seguir moviéndose debajo de él sin volver a medir su posición.
      for (const item of closing) {
        if (item.icon.parentElement === item.seal)
          dockIcon(item.icon, item.trigger, item.icon.getBoundingClientRect());
      }
      if (next) {
        if (next.figure.hidden) {
          if (next.drawing) gsap.set(next.drawing, { opacity: 0 });
          next.figure.hidden = false;
        }
        if (next.icon.parentElement !== next.seal)
          dockIcon(next.icon, next.seal, next.icon.getBoundingClientRect());
      }
    }
    if (reduced.matches || immediate) {
      motion = null;
      closing.forEach(settleClosed);
      if (next && pose) {
        gsap.set(next.panel, { height: 'auto', opacity: 1 });
        if (next.drawing) gsap.set(next.drawing, { opacity: 1 });
        const settled = inGallery ? { x: 0, y: 0, scale: 1 } : openPose(next);
        gsap.set(next.icon, { ...settled, transformOrigin: 'left top' });
        gsap.set(next.title, { x: pose.titleX });
        gsap.set([next.label, next.text], { opacity: 1, y: 0 });
        next.sketch?.play();
      }
      return;
    }

    const sequence = gsap.timeline({
      defaults: { ease: EASE },
      onComplete: () => {
        closing.forEach(settleClosed);
        if (next) {
          gsap.set(next.panel, { height: 'auto' });
          if (!inGallery) {
            const final = openPose(next);
            gsap.set(next.icon, { x: final.x, y: final.y, scale: final.scale });
            gsap.set(next.title, { x: final.titleX });
          }
        }
      },
    });
    motion = sequence;
    for (const item of closing) {
      sequence
        .to(item.panel, { height: 0, duration: CLOSE_SECONDS }, 0)
        .to(item.panel, { opacity: 0, duration: 0.28 }, 0)
        .to(item.icon, { x: 0, y: 0, scale: 1, duration: CLOSE_SECONDS }, 0)
        .to(item.title, { x: 0, duration: CLOSE_SECONDS }, 0);
      if (inGallery) {
        sequence.to(item.label, { opacity: 0, duration: 0.22 }, 0);
        if (item.drawing) sequence.to(item.drawing, { opacity: 0, duration: 0.22 }, 0);
      }
    }

    if (next && pose && endHeight !== undefined) {
      if (inGallery) {
        if (next.drawing) sequence.to(next.drawing, { opacity: 1, duration: 0.24 }, 0.18);
        sequence.call(
          () => {
            next.sketch?.play();
          },
          [],
          0.46
        );
      } else {
        next.sketch?.play();
      }
      const destination = inGallery ? { x: 0, y: 0, scale: 1 } : pose;
      sequence
        .to(next.panel, { height: endHeight, opacity: 1, duration: OPEN_SECONDS }, 0)
        .to(
          next.icon,
          {
            x: destination.x,
            y: destination.y,
            scale: destination.scale,
            transformOrigin: 'left top',
            duration: ICON_SECONDS,
          },
          0
        )
        .to(next.title, { x: pose.titleX, duration: OPEN_SECONDS }, 0)
        .to(next.label, { opacity: 1, y: 0, duration: 0.46 }, 0.16)
        .to(next.text, { opacity: 1, y: 0, duration: 0.48 }, 0.24);
    }
  }

  function updateComposition() {
    const nextMode =
      galleryView.matches && !touchInput.matches
        ? 'gallery'
        : splitView.matches && !shortTouch.matches
          ? 'split'
          : 'phone';
    if (nextMode === mode) return;
    mode = nextMode;
    const inGallery = mode === 'gallery';
    section.dataset.benefitsLayout = mode;
    gallery.hidden = !inGallery;
    for (const [index, item] of panels.entries()) {
      item.trigger.prepend(item.icon);
      if (inGallery) gallery.append(item.figure);
      else item.content.prepend(item.figure);
      item.figure.hidden = inGallery && index !== selected && item.panel.hidden;
    }
    select(selected, true);
    if (!started) {
      entrance.disconnect();
      if (mode !== 'phone') entrance.observe(entries);
    }
  }

  section.dataset.benefitsLayout = mode;
  updateComposition();
  for (const query of [galleryView, touchInput, splitView, shortTouch]) {
    query.addEventListener('change', updateComposition);
  }
  reduced.addEventListener('change', () => {
    panels.forEach(configureSketch);
    select(selected, true);
  });
  window.addEventListener('resize', () => {
    updateComposition();
    const nextWidth = section.clientWidth;
    if (nextWidth === width) return;
    width = nextWidth;
    if (motion?.isActive()) {
      select(selected);
      return;
    }
    const item = panels[selected];
    if (!item || mode === 'gallery') return;
    const pose = openPose(item);
    gsap.set(item.icon, { x: pose.x, y: pose.y, scale: pose.scale });
    gsap.set(item.title, { x: pose.titleX });
  });
}

/** Monta el acordeón compartido por todas las composiciones responsive. */
export function setupBenefitsArchitecture() {
  const section = document.querySelector('#beneficios');
  if (
    !(section instanceof HTMLElement) ||
    section.classList.contains('benefits--architecture')
  )
    return;
  section.classList.add('benefits--architecture');
  mount(section);
}
