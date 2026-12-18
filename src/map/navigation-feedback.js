// @ts-check

/**
 * navigation-feedback.js — Respuesta táctil de los controles del mapa.
 *
 * El barrido dorado de los botones de zoom y brújula se dibuja con CSS, que
 * ya cubre cursor y teclado. En una pantalla táctil no hay `:hover`, así que
 * el dedo no obtendría respuesta alguna: este módulo marca el botón pulsado
 * mientras dura el toque para que el relleno aparezca también ahí.
 *
 * @module map/navigation-feedback
 */

/** Tiempo que el relleno sigue visible tras levantar el dedo, en ms. */
const RELEASE_MS = 140;

/**
 * Marca los controles de navegación del mapa mientras se tocan.
 *
 * No hace nada si MapLibre todavía no montó sus controles dentro de `host`.
 *
 * @param {HTMLElement} host - Contenedor del mapa.
 * @returns {void}
 * @example
 * map.addControl(new maplibregl.NavigationControl(), 'top-right');
 * enableNavigationFeedback(host);
 */
export function enableNavigationFeedback(host) {
  const group = host.querySelector('.maplibregl-ctrl-top-right .maplibregl-ctrl-group');
  if (!group?.querySelector('.maplibregl-ctrl-compass')) return;
  group.classList.add('entorno-navigation');

  for (const button of group.querySelectorAll('button')) {
    let release = 0;
    let touchPress = false;
    button.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      window.clearTimeout(release);
      touchPress = true;
      button.setAttribute('data-pressed', '');
    });
    button.addEventListener('pointerup', () => {
      if (!touchPress) return;
      touchPress = false;
      release = window.setTimeout(
        () => button.removeAttribute('data-pressed'),
        RELEASE_MS
      );
    });
    button.addEventListener('pointercancel', () => {
      touchPress = false;
      window.clearTimeout(release);
      button.removeAttribute('data-pressed');
    });
  }
}
