// @ts-check

/**
 * site-header.js — Barra superior y menú a pantalla completa.
 *
 * La barra superior (verde profundo) lleva la marca, el
 * botón "Agendar visita" siempre visible y el botón que abre el menú. El menú es
 * una superposición a pantalla completa con los ocho destinos del recorrido,
 * accesible: foco atrapado, cierre con Escape y fondo inerte. El comportamiento
 * inteligente (ocultarse al bajar, translúcido con desenfoque) se activa aparte
 * con `setupSmartHeader`. Todo el contenido viene de `data/site-content.js`.
 *
 * @module components/site-header
 */

import { applyButtonLayers } from './button.js';
import { createBrandSymbol } from './brand-symbol.js';
import { createElement } from '../utils/dom.js';
import { editorialMenu, topBar, contact } from '../data/site-content.js';
import { getActiveLenis, scrollToTarget } from '../animations/smooth-scroll.js';
import { pushPageInert, popPageInert } from '../utils/page-inert.js';
import { isPending } from '../data/warehouses.js';

/** Id del menú a pantalla completa, compartido con el botón (aria). */
const MENU_ID = 'menu-principal';

/** Ícono de hamburguesa para el botón del menú. */
const MENU_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path class="site-header__menu-line site-header__menu-line--top" d="M3 7h18"/><path class="site-header__menu-line site-header__menu-line--middle" d="M3 12h18"/><path class="site-header__menu-line site-header__menu-line--bottom" d="M3 17h18"/></svg>';

/**
 * Logotipo oficial de WhatsApp (glifo de Simple Icons, CC0).
 *
 * Es la marca auténtica, no un bocadillo genérico: el auricular va calado
 * dentro de la burbuja y la cola apunta abajo a la izquierda. Hereda el color
 * del contenedor, así que el dorado lo pone el CSS, nunca el SVG.
 */
const WHATSAPP_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

/** Selector de elementos enfocables dentro del menú. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Crea la marca (wordmark) que enlaza al inicio.
 *
 * El monograma dorado y el nombre son piezas separadas: la palabra se escribe
 * completa, con su propia P en la tipografía corporativa, para que el símbolo
 * nunca haga de primera letra. Un filete dorado separa ambos elementos.
 * @param {() => void} onNavigate - Antes de ir al inicio.
 * @returns {HTMLAnchorElement} Enlace de la marca.
 */
function createBrand(onNavigate) {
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
        className: 'site-header__brand-divider',
        attrs: { 'aria-hidden': 'true' },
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
    onNavigate();
    const lenis = getActiveLenis();
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0 });
  });
  return brand;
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
 * Crea la barra de utilidad fina (ubicación · reloj local · WhatsApp),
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

  const bar = createElement('div', {
    className: 'site-header__utility',
    children: [left, right],
  });
  return { bar, clock };
}

/** Crea la navegación editorial y su composición inferior. */
function createEditorialMenu() {
  const links = editorialMenu.links.map(({ label, targetId }, index) =>
    createElement('a', {
      className: 'site-menu__link',
      attrs: { href: `#${targetId}` },
      children: [
        createElement('span', {
          className: 'site-menu__number',
          attrs: { 'aria-hidden': 'true' },
          text: String(index + 1).padStart(2, '0'),
        }),
        createElement('span', { className: 'site-menu__label', text: label }),
      ],
    })
  );
  links.forEach((link, index) => {
    link.style.setProperty('--menu-delay', `${160 + index * 55}ms`);
  });

  /** @param {HTMLAnchorElement[]} items @param {number} start @param {string} [extraClass] */
  const group = (items, start, extraClass = '') =>
    createElement('ol', {
      className: `site-menu__list ${extraClass}`.trim(),
      attrs: { start: String(start) },
      children: items.map((link) => createElement('li', { children: [link] })),
    });

  const locationIcon = createElement('span', {
    className: 'site-menu__location-icon',
    attrs: { 'aria-hidden': 'true' },
  });
  locationIcon.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/></svg>';

  const whatsApp = createWhatsAppLink('site-menu__whatsapp');
  if (whatsApp) {
    whatsApp.append(createElement('span', { text: 'WhatsApp' }));
  }

  const direct = createElement('div', {
    className: 'site-menu__direct',
    children: [
      createElement('div', {
        className: 'site-menu__location',
        children: [
          locationIcon,
          createElement('div', {
            children: [
              createElement('span', {
                className: 'site-menu__city',
                text: editorialMenu.city,
              }),
              createElement('span', {
                className: 'site-menu__country',
                text: editorialMenu.country,
              }),
            ],
          }),
        ],
      }),
      // El separador es una pieza propia entre los dos grupos, no un adorno
      // superpuesto: así nunca puede caer encima de la ubicación.
      ...(whatsApp
        ? [
            createElement('span', {
              className: 'site-menu__divider',
              attrs: { 'aria-hidden': 'true' },
            }),
            whatsApp,
          ]
        : []),
    ],
  });

  const photo = createElement('img', {
    className: 'site-menu__image',
    attrs: {
      sizes: editorialMenu.photo.sizes,
      srcset: editorialMenu.photo.srcset,
      src: editorialMenu.photo.src,
      alt: '',
      decoding: 'async',
      fetchpriority: 'low',
    },
  });
  const scroll = createElement('div', {
    className: 'site-menu__scroll',
    attrs: { 'data-lenis-prevent': '' },
    children: [
      createElement('div', {
        className: 'site-menu__inner container',
        children: [
          createElement('p', {
            className: 'site-menu__eyebrow',
            text: editorialMenu.eyebrow,
          }),
          group(links.slice(0, 5), 1),
          createElement('p', {
            className: 'site-menu__spaces',
            text: editorialMenu.spaces,
          }),
          group(links.slice(5, 7), 6),
          group(links.slice(7), 8, 'site-menu__list--contact'),
          direct,
        ],
      }),
    ],
  });
  const menu = createElement('nav', {
    className: 'site-menu',
    attrs: {
      id: MENU_ID,
      'aria-label': 'Menú principal',
      'aria-hidden': 'true',
      inert: '',
    },
    children: [
      createElement('div', {
        className: 'site-menu__media',
        attrs: { 'aria-hidden': 'true' },
        children: [photo],
      }),
      scroll,
    ],
  });
  return { menu, photo, scroll, links };
}

/**
 * Crea el navbar y conecta el menú editorial en todos los tamaños de pantalla.
 * @returns {HTMLElement}
 */
export function createSiteHeader() {
  const { menu, photo, scroll, links } = createEditorialMenu();
  document.body.append(menu);
  // La imagen se revela cuando está decodificada. La navegación abre aunque siga cargando.
  const preparePhoto = () => {
    if (menu.classList.contains('site-menu--photo-ready')) return;
    void photo.decode().then(
      () => menu.classList.add('site-menu--photo-ready'),
      () => {}
    );
  };
  photo.addEventListener('load', preparePhoto);
  if (photo.complete && photo.naturalWidth > 0) preparePhoto();

  const menuToggle = createElement('button', {
    className: 'site-header__menu-toggle',
    attrs: {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': MENU_ID,
      'aria-label': topBar.menuOpen,
    },
  });
  const menuIcon = createElement('span', {
    className: 'site-header__menu-icon',
    attrs: { 'aria-hidden': 'true' },
  });
  menuIcon.innerHTML = MENU_ICON;
  menuToggle.append(
    createElement('span', {
      className: 'site-header__menu-label',
      text: topBar.menuOpen,
      attrs: { 'aria-hidden': 'true' },
    }),
    menuIcon
  );

  const scheduleButton = applyButtonLayers(
    createElement('a', {
      className: 'button button--primary site-header__schedule',
      attrs: { href: '#contacto' },
    }),
    topBar.scheduleVisit
  );
  scheduleButton.addEventListener('click', (event) => {
    event.preventDefault();
    closeMenu();
    scrollToTarget('#contacto', -headerHeight());
  });

  const barWhatsApp = createWhatsAppLink('site-header__social--bar');
  const tools = createElement('div', {
    className: 'site-header__tools',
    children: [...(barWhatsApp ? [barWhatsApp] : []), menuToggle, scheduleButton],
  });
  const bar = createElement('div', {
    className: 'site-header__bar',
    children: [createBrand(() => closeMenu()), tools],
  });
  const { bar: utilityBar, clock } = createUtilityBar();
  const header = createElement('header', {
    className: 'site-header',
    children: [utilityBar, bar],
  });
  const updateClock = () => {
    clock.textContent = `Guatemala · ${guatemalaTime()}`;
  };
  updateClock();
  window.setInterval(updateClock, 1000);

  let isOpen = false;
  let scrollOrigin = 0;
  let resumeLenis = false;
  let activeIndex = -1;
  let scrollFrame = 0;

  /** @param {number} index */
  function setActive(index) {
    if (index === activeIndex) return;
    links[activeIndex]?.removeAttribute('aria-current');
    links[index]?.setAttribute('aria-current', 'location');
    activeIndex = index;
  }

  function syncActive() {
    const threshold = Math.max(header.offsetHeight + 24, window.innerHeight * 0.23);
    let index = 0;
    for (const [position, { targetId }] of editorialMenu.links.entries()) {
      const target = document.getElementById(targetId);
      if (target && target.getBoundingClientRect().top <= threshold) index = position;
    }
    setActive(index);
  }

  function measureHeader() {
    menu.style.setProperty('--menu-header-height', `${header.offsetHeight}px`);
  }

  function openMenu() {
    syncActive();
    isOpen = true;
    scrollOrigin = window.scrollY;
    const lenis = getActiveLenis();
    resumeLenis = Boolean(lenis && !lenis.isStopped);
    if (resumeLenis) lenis?.stop();
    document.documentElement.classList.add('menu-open');
    header.classList.remove('site-header--hidden');
    pushPageInert({ keep: ['.site-header'] });
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', topBar.menuClose);
    measureHeader();

    menu.classList.add('site-menu--open');
    menu.inert = false;
    menu.setAttribute('aria-hidden', 'false');
    scroll.scrollTop = 0;

    const current = links[activeIndex];
    const visible =
      current.getBoundingClientRect().bottom <= scroll.getBoundingClientRect().bottom;
    (visible ? current : links[0]).focus({ preventScroll: true });
  }

  function closeMenu() {
    if (!isOpen) return;
    isOpen = false;
    menu.classList.remove('site-menu--open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', topBar.menuOpen);
    document.documentElement.classList.remove('menu-open');
    popPageInert();
    if (resumeLenis) getActiveLenis()?.start();
    if (window.scrollY !== scrollOrigin)
      window.scrollTo({ top: scrollOrigin, behavior: 'instant' });
    menuToggle.focus({ preventScroll: true });
    menu.inert = true;
    menu.setAttribute('aria-hidden', 'true');
  }

  menuToggle.addEventListener('click', () => {
    if (isOpen) closeMenu();
    else openMenu();
  });

  for (const [index, link] of links.entries()) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setActive(index);
      closeMenu();
      scrollToTarget(link.hash, -headerHeight());
    });
  }

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [
      menuToggle,
      ...Array.from(menu.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (node) => node instanceof HTMLElement && node.getClientRects().length > 0
      ),
    ];
    const focusedIndex = focusable.findIndex((node) => node === document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    const nextIndex =
      focusedIndex < 0
        ? event.shiftKey
          ? focusable.length - 1
          : 0
        : (focusedIndex + step + focusable.length) % focusable.length;
    const next = focusable[nextIndex];
    if (!(next instanceof HTMLElement)) return;
    event.preventDefault();
    next.focus();
  });
  window.addEventListener(
    'scroll',
    () => {
      if (isOpen || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (!isOpen) syncActive();
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    if (isOpen) measureHeader();
    else syncActive();
  });
  requestAnimationFrame(syncActive);
  return header;
}
