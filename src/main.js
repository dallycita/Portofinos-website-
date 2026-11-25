// @ts-check

/**
 * main.js — Punto de entrada de la aplicación.
 *
 * Su única responsabilidad es inicializar el sitio: importar los estilos y, en
 * fases posteriores, montar cada sección. No contiene lógica de negocio; esa
 * vive en los módulos de `sections/`, `components/`, `state/` y `three/`.
 *
 * @module main
 */

import './styles/main.css';
import { createSiteHeader } from './components/site-header.js';
import { createHeroSection } from './sections/hero.js';
import { createStatsSection } from './sections/stats.js';
import { query } from './utils/dom.js';

/**
 * Inicializa el sitio: monta el menú antes del contenido y las secciones de la
 * primera pantalla dentro de `<main>`. Las secciones siguientes se agregan en
 * las fases posteriores.
 * @returns {void}
 */
function initSite() {
  const main = query('#contenido');
  if (!main) {
    // El punto de montaje debe existir en index.html; si falta, es un error de build.
    throw new Error('No se encontró el contenedor principal #contenido.');
  }

  document.body.prepend(createSiteHeader());
  main.append(createHeroSection(), createStatsSection());
}

initSite();
