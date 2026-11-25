// @ts-check

/**
 * site-header.js — Menú principal fijo en verde profundo.
 *
 * Construye el encabezado del sitio: marca a la izquierda y navegación a la
 * derecha. En pantallas pequeñas la navegación se colapsa tras un botón con
 * `aria-expanded`/`aria-controls`, y se puede cerrar con Escape o al elegir un
 * enlace. Lee los ítems desde `data/site-content.js`.
 *
 * @module components/site-header
 */

import { createElement } from '../utils/dom.js';
import { navItems, hero } from '../data/site-content.js';

/** Id del panel de navegación, compartido entre el botón y la lista (aria). */
const NAV_PANEL_ID = 'navegacion-principal';

/**
 * Crea la marca (wordmark) que enlaza al inicio de la página.
 * @returns {HTMLAnchorElement} Enlace de la marca.
 */
function createBrand() {
  const name = createElement('span', {
    className: 'site-header__brand-name',
    text: 'Portofino',
  });
  const kicker = createElement('span', {
    className: 'site-header__brand-kicker',
    text: 'Parque Industrial',
  });

  return createElement('a', {
    className: 'site-header__brand',
    attrs: { href: '#contenido', 'aria-label': hero.eyebrow },
    children: [name, kicker],
  });
}

/**
 * Crea la lista de enlaces de navegación.
 * @param {() => void} onNavigate - Se llama al activar un enlace (para cerrar en móvil).
 * @returns {HTMLUListElement} Lista de navegación.
 */
function createNavList(onNavigate) {
  const items = navItems.map((item) => {
    const link = createElement('a', {
      className: 'site-header__link',
      text: item.label,
      attrs: { href: `#${item.targetId}` },
    });
    link.addEventListener('click', onNavigate);
    return createElement('li', { className: 'site-header__item', children: [link] });
  });

  return createElement('ul', {
    className: 'site-header__list',
    attrs: { id: NAV_PANEL_ID },
    children: items,
  });
}

/**
 * Crea el encabezado completo y conecta el comportamiento del menú móvil.
 * @returns {HTMLElement} El elemento `<header>` listo para insertarse en el documento.
 * @example
 * document.body.prepend(createSiteHeader());
 */
export function createSiteHeader() {
  const toggle = createElement('button', {
    className: 'site-header__toggle',
    attrs: {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': NAV_PANEL_ID,
      'aria-label': 'Abrir menú',
    },
  });
  // Tres barras decorativas del ícono de menú (ocultas a lectores de pantalla).
  for (let index = 0; index < 3; index += 1) {
    toggle.append(createElement('span', { attrs: { 'aria-hidden': 'true' } }));
  }

  /**
   * Cierra el menú móvil y actualiza los atributos de accesibilidad.
   * @returns {void}
   */
  function closeMenu() {
    header.classList.remove('site-header--open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  }

  /**
   * Alterna la apertura del menú móvil.
   * @returns {void}
   */
  function toggleMenu() {
    const isOpen = header.classList.toggle('site-header--open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  }

  toggle.addEventListener('click', toggleMenu);

  const nav = createElement('nav', {
    className: 'site-header__nav',
    attrs: { 'aria-label': 'Navegación principal' },
    children: [createNavList(closeMenu)],
  });

  const inner = createElement('div', {
    className: 'site-header__inner container',
    children: [createBrand(), toggle, nav],
  });

  const header = createElement('header', {
    className: 'site-header',
    children: [inner],
  });

  // Cerrar con Escape mejora la navegación con teclado en móvil.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
    }
  });

  return header;
}
