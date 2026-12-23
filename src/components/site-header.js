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

import { applyButtonLayers } from './button.js';
import { createBrandSymbol } from './brand-symbol.js';
import { createElement } from '../utils/dom.js';
import { chapters, languages, topBar, contact } from '../data/site-content.js';
import { getActiveLenis, scrollToTarget } from '../animations/smooth-scroll.js';
import { pushPageInert, popPageInert } from '../utils/page-inert.js';
import { isPending } from '../data/warehouses.js';

/** Id del menú a pantalla completa, compartido con el botón (aria). */
const MENU_ID = 'menu-principal';

/** Ícono de hamburguesa para el botón del menú. */
const MENU_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>';

/** Ícono de WhatsApp para la barra de utilidad. */
const WHATSAPP_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.5A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.9.9-2.8-.2-.3A8 8 0 1 1 12 20zm4.5-5.9c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.2-2.8c-.1-.2 0-.4.1-.5l.4-.5.2-.4v-.4l-.8-1.8c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3a2.8 2.8 0 0 0-.9 2.1c0 1.2.9 2.4 1 2.6.1.2 1.8 2.8 4.3 3.8 1.6.6 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.3-.2z"/></svg>';

/** Ícono de cierre: la hamburguesa se convierte en aspa con el menú abierto. */
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

/** Ancho a partir del cual la barra deja de ser la de teléfono. */
const PHONE_VIEWPORT = '(max-width: 40rem)';

/** Selector de elementos enfocables dentro del menú. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Crea la marca (wordmark) que enlaza al inicio.
 *
 * El monograma dorado y el nombre son piezas separadas: la palabra se escribe
 * completa, con su propia P en la tipografía corporativa, para que el símbolo
 * nunca haga de primera letra. En la portada cinematográfica el monograma se
 * apila sobre el nombre y se retira al bajar (ver `site-header.css`); fuera de
 * ella la marca es solo el nombre.
 * @returns {HTMLAnchorElement} Enlace de la marca.
 */
function createBrand() {
  const name = createElement('span', {
    className: 'site-header__brand-name',
    text: 'Portofino',
  });
  const kicker = createElement('span', {
    className: 'site-header__brand-kicker',
    text: 'Parque Logístico',
  });
  const brand = createElement('a', {
    className: 'site-header__brand',
    attrs: { href: '#inicio', 'aria-label': 'Portofino — Inicio' },
    children: [
      createElement('span', {
        className: 'site-header__brand-mark',
        children: [createBrandSymbol()],
      }),
      createElement('span', {
        className: 'site-header__brand-text',
        children: [name, kicker],
      }),
    ],
  });
  brand.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // La coordenada del hero fijado es la del viewport, no su comienzo en el documento.
    event.preventDefault();
    const lenis = getActiveLenis();
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0 });
  });
  return brand;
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
 * Hora local de Guatemala "HH:MM:SS", para el reloj de la barra de utilidad.
 * @returns {string} Hora formateada.
 */
function guatemalaTime() {
  return new Intl.DateTimeFormat('es-GT', {
    timeZone: 'America/Guatemala',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}

/**
 * Crea el acceso directo a WhatsApp, si el número ya está confirmado.
 *
 * Devuelve `null` cuando el dato sigue pendiente: antes que un enlace falso,
 * ninguno.
 *
 * @param {string} [extraClass] - Clase adicional para distinguir su lugar.
 * @returns {HTMLAnchorElement | null} El enlace, o `null`.
 */
function createWhatsAppLink(extraClass = '') {
  if (isPending(contact.whatsapp)) return null;
  const link = createElement('a', {
    className: `site-header__social${extraClass ? ` ${extraClass}` : ''}`,
    attrs: {
      href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`,
      target: '_blank',
      rel: 'noopener',
      'aria-label': 'WhatsApp',
    },
  });
  link.innerHTML = WHATSAPP_ICON;
  return link;
}

/**
 * Crea la barra de utilidad fina (ubicación · reloj local · WhatsApp · idioma),
 * al estilo editorial de la referencia.
 * @returns {{ bar: HTMLDivElement, clock: HTMLElement }} La barra y su reloj.
 */
function createUtilityBar() {
  const place = createElement('span', {
    className: 'site-header__place',
    text: 'Salcajá · Quetzaltenango',
  });
  const left = createElement('div', {
    className: 'site-header__utility-left',
    children: [place],
  });

  const clock = createElement('span', {
    className: 'site-header__clock',
    attrs: { 'aria-hidden': 'true' },
  });
  const right = createElement('div', {
    className: 'site-header__utility-right',
    children: [clock],
  });

  // WhatsApp solo si el número está confirmado (nunca un enlace falso).
  const whatsapp = createWhatsAppLink();
  if (whatsapp) right.append(whatsapp);
  right.append(createLanguageToggle());

  const bar = createElement('div', {
    className: 'site-header__utility',
    children: [left, right],
  });
  return { bar, clock };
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

  // En teléfono no hay doble barra: lo que vivía en la barra de utilidad
  // —agendar visita, idioma, lugar y hora— baja al pie del menú.
  const menuSchedule = applyButtonLayers(
    createElement('a', {
      className: 'button button--primary site-menu__schedule',
      attrs: { href: '#contacto' },
    }),
    topBar.scheduleVisit
  );
  menuSchedule.addEventListener('click', (event) => {
    event.preventDefault();
    closeMenu();
    scrollToTarget('#contacto', -headerHeight());
  });

  const menuClock = createElement('span', {
    className: 'site-header__clock site-menu__clock',
    attrs: { 'aria-hidden': 'true' },
  });
  const menuWhatsApp = createWhatsAppLink('site-menu__social');

  const menuUtility = createElement('div', {
    className: 'site-menu__utility',
    children: [
      menuSchedule,
      createElement('div', {
        className: 'site-menu__meta',
        children: [
          createElement('span', {
            className: 'site-header__place',
            text: 'Salcajá · Quetzaltenango',
          }),
          menuClock,
        ],
      }),
      createElement('div', {
        className: 'site-menu__tools',
        children: [createLanguageToggle(), ...(menuWhatsApp ? [menuWhatsApp] : [])],
      }),
    ],
  });

  const menu = createElement('nav', {
    className: 'site-menu',
    attrs: {
      id: MENU_ID,
      'aria-label': 'Menú principal',
      'aria-hidden': 'true',
      'data-lenis-prevent': '',
      inert: '',
    },
    children: [
      createElement('div', {
        className: 'site-menu__inner container',
        children: [
          createElement('p', {
            className: 'eyebrow site-menu__eyebrow',
            text: 'Capítulos',
          }),
          createChapterList(() => closeMenu()),
          menuUtility,
          closeButton,
        ],
      }),
    ],
  });

  /**
   * Abre el menú a pantalla completa e inerta el fondo.
   * @returns {void}
   */
  function openMenu() {
    const phone = window.matchMedia(PHONE_VIEWPORT).matches;
    menu.classList.add('site-menu--open');
    menu.inert = false;
    menu.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', topBar.menuClose);
    document.documentElement.classList.add('menu-open');
    // El aspa vive en la barra: inertarla dejaría el menú sin salida.
    pushPageInert(phone ? { keep: ['.site-header'] } : undefined);
    const first = phone ? menu.querySelector(FOCUSABLE_SELECTOR) : closeButton;
    if (first instanceof HTMLElement) first.focus({ preventScroll: true });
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
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', topBar.menuOpen);
    document.documentElement.classList.remove('menu-open');
    popPageInert();
    menuToggle.focus({ preventScroll: true });
    menu.inert = true;
    menu.setAttribute('aria-hidden', 'true');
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
  const scheduleButton = applyButtonLayers(
    createElement('a', {
      className: 'button button--primary site-header__schedule',
      attrs: { href: '#contacto' },
    }),
    topBar.scheduleVisit
  );
  scheduleButton.addEventListener('click', (event) => {
    event.preventDefault();
    scrollToTarget('#contacto', -headerHeight());
  });

  const menuToggle = createElement('button', {
    className: 'site-header__menu-toggle',
    attrs: {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': MENU_ID,
      'aria-label': topBar.menuOpen,
    },
  });
  // Las dos siluetas viajan juntas y el CSS muestra una según el estado: el
  // cambio es un fundido, no un reemplazo de marcado a mitad de animación.
  const menuIcon = createElement('span', {
    className: 'site-header__menu-icon',
    attrs: { 'aria-hidden': 'true' },
  });
  menuIcon.innerHTML = `<span class="site-header__menu-glyph site-header__menu-glyph--open">${MENU_ICON}</span><span class="site-header__menu-glyph site-header__menu-glyph--close">${CLOSE_ICON}</span>`;
  const menuLabel = createElement('span', {
    className: 'site-header__menu-label',
    text: topBar.menuOpen,
    attrs: { 'aria-hidden': 'true' },
  });
  menuToggle.append(menuLabel, menuIcon);
  menuToggle.addEventListener('click', () => {
    if (menuToggle.getAttribute('aria-expanded') === 'true') closeMenu();
    else openMenu();
  });

  // Orden como en la referencia: primero el menú, y el botón de acción al
  // extremo. En teléfono el acceso a WhatsApp se queda en la barra, entre la
  // marca y el menú, porque la barra de utilidad no existe ahí.
  const barWhatsApp = createWhatsAppLink('site-header__social--bar');
  const tools = createElement('div', {
    className: 'site-header__tools',
    children: [...(barWhatsApp ? [barWhatsApp] : []), menuToggle, scheduleButton],
  });

  // Header flotante (pastilla de vidrio) con la marca y las herramientas.
  const bar = createElement('div', {
    className: 'site-header__bar',
    children: [createBrand(), tools],
  });

  // Barra de utilidad con el reloj local en vivo.
  const { bar: utilityBar, clock } = createUtilityBar();
  const clocks = [clock, menuClock];
  const updateClock = () => {
    const now = `Guatemala · ${guatemalaTime()}`;
    for (const node of clocks) node.textContent = now;
  };
  updateClock();
  window.setInterval(updateClock, 1000);

  return createElement('header', {
    className: 'site-header',
    children: [utilityBar, bar],
  });
}
