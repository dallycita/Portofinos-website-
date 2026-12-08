// @ts-check

/**
 * site-header.js — Barra superior y menú a pantalla completa.
 *
 * La barra superior (verde profundo) lleva la marca, el selector de idioma, el
 * botón "Agendar visita" siempre visible y el botón que abre el menú. El menú es
 * una superposición a pantalla completa con los capítulos numerados (01–05),
 * accesible: foco atrapado, cierre con Escape y fondo inerte. El comportamiento
 * inteligente (ocultarse al bajar, translúcido con desenfoque) se activa aparte
 * con `setupSmartHeader`. Todo el contenido viene de `data/site-content.js`.
 *
 * @module components/site-header
 */

import { createElement } from '../utils/dom.js';
import { chapters, languages, topBar, hero } from '../data/site-content.js';
import { scrollToTarget } from '../animations/smooth-scroll.js';
import { pushPageInert, popPageInert } from '../utils/page-inert.js';

/** Id del menú a pantalla completa, compartido con el botón (aria). */
const MENU_ID = 'menu-principal';

/** Selector de elementos enfocables dentro del menú. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Crea la marca (wordmark) que enlaza al inicio.
 * @returns {HTMLAnchorElement} Enlace de la marca.
 */
function createBrand() {
  const name = createElement('span', {
    className: 'site-header__brand-name',
    text: 'Portofino',
  });
  const kicker = createElement('span', {
    className: 'site-header__brand-kicker',
    text: 'Parque Industrial y Logístico',
  });
  return createElement('a', {
    className: 'site-header__brand',
    attrs: { href: '#inicio', 'aria-label': hero.eyebrow },
    children: [name, kicker],
  });
}

/**
 * Crea el selector de idioma ES / EN (EN queda deshabilitado hasta tener el
 * contenido traducido; su estructura ya queda lista).
 * @returns {HTMLDivElement} Selector de idioma.
 */
function createLanguageToggle() {
  const buttons = languages.map((language) => {
    const button = createElement('button', {
      className: 'site-header__lang',
      text: language.label,
      attrs: {
        type: 'button',
        'aria-pressed': String(language.available && language.code === 'es'),
      },
    });
    if (!language.available) {
      button.disabled = true;
      button.title = 'Disponible próximamente';
    }
    return button;
  });

  return createElement('div', {
    className: 'site-header__langs',
    attrs: { role: 'group', 'aria-label': 'Idioma' },
    children: buttons,
  });
}

/**
 * Crea la lista de capítulos numerados del menú.
 * @param {() => void} onNavigate - Se llama al activar un enlace (cierra el menú).
 * @returns {HTMLOListElement} Lista ordenada de capítulos.
 */
function createChapterList(onNavigate) {
  const items = chapters.map((chapter) => {
    const number = createElement('span', {
      className: 'site-menu__number data-figure--condensed',
      text: chapter.number,
      attrs: { 'aria-hidden': 'true' },
    });
    const label = createElement('span', {
      className: 'site-menu__label',
      text: chapter.label,
    });
    const link = createElement('a', {
      className: 'site-menu__link',
      attrs: { href: `#${chapter.targetId}` },
      children: [number, label],
    });
    link.addEventListener('click', (event) => {
      event.preventDefault();
      onNavigate();
      scrollToTarget(`#${chapter.targetId}`, -headerHeight());
    });
    return createElement('li', { className: 'site-menu__item', children: [link] });
  });

  return createElement('ol', { className: 'site-menu__list', children: items });
}

/**
 * Alto actual de la barra superior, para compensar el desplazamiento a anclas.
 * @returns {number} Alto en píxeles.
 */
function headerHeight() {
  const header = document.querySelector('.site-header');
  return header instanceof HTMLElement ? header.offsetHeight : 0;
}

/**
 * Crea la barra superior y el menú a pantalla completa, con su comportamiento.
 * @returns {HTMLElement} El elemento `<header>` (el menú se agrega al `<body>`).
 * @example
 * document.body.prepend(createSiteHeader());
 */
export function createSiteHeader() {
  // --- Menú a pantalla completa (se agrega al body, fuera del header) ---
  const closeButton = createElement('button', {
    className: 'site-menu__close',
    text: topBar.menuClose,
    attrs: { type: 'button' },
  });

  const menu = createElement('nav', {
    className: 'site-menu',
    attrs: { id: MENU_ID, 'aria-label': 'Menú principal', 'aria-hidden': 'true' },
    children: [
      createElement('div', {
        className: 'site-menu__inner container',
        children: [
          createElement('p', {
            className: 'eyebrow site-menu__eyebrow',
            text: 'Capítulos',
          }),
          createChapterList(() => closeMenu()),
          closeButton,
        ],
      }),
    ],
  });

  let lastFocusedElement = /** @type {HTMLElement | null} */ (null);

  /**
   * Abre el menú a pantalla completa e inerta el fondo.
   * @returns {void}
   */
  function openMenu() {
    lastFocusedElement = /** @type {HTMLElement | null} */ (document.activeElement);
    menu.classList.add('site-menu--open');
    menu.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    pushPageInert();
    closeButton.focus();
  }

  /**
   * Cierra el menú y devuelve el foco al botón que lo abrió.
   * @returns {void}
   */
  function closeMenu() {
    if (!menu.classList.contains('site-menu--open')) {
      return;
    }
    menu.classList.remove('site-menu--open');
    menu.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    popPageInert();
    if (lastFocusedElement) {
      lastFocusedElement.focus();
    }
  }

  closeButton.addEventListener('click', closeMenu);
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const focusable = /** @type {HTMLElement[]} */ (
      Array.from(menu.querySelectorAll(FOCUSABLE_SELECTOR))
    );
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.body.append(menu);

  // --- Barra superior ---
  const scheduleButton = createElement('a', {
    className: 'button button--primary site-header__schedule',
    text: topBar.scheduleVisit,
    attrs: { href: '#contacto' },
  });
  scheduleButton.addEventListener('click', (event) => {
    event.preventDefault();
    scrollToTarget('#contacto', -headerHeight());
  });

  const menuToggle = createElement('button', {
    className: 'site-header__menu-toggle',
    text: topBar.menuOpen,
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': MENU_ID },
  });
  menuToggle.addEventListener('click', openMenu);

  const tools = createElement('div', {
    className: 'site-header__tools',
    children: [createLanguageToggle(), scheduleButton, menuToggle],
  });

  const bar = createElement('div', {
    className: 'site-header__bar container',
    children: [createBrand(), tools],
  });

  return createElement('header', {
    className: 'site-header',
    children: [bar],
  });
}
