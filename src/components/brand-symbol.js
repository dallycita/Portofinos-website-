// @ts-check

/**
 * brand-symbol.js — Isotipo dorado de la navegación y la firma de entrada.
 * @module components/brand-symbol
 */

/** Arte maestro utilizado por el resto de la firma de entrada. */
export const BRAND_LOGO_SOURCE = `${import.meta.env.BASE_URL}images/logo-portofino.webp`;

/** El dibujo del favicon corporativo, separado de su fondo verde. */
const BRAND_SYMBOL = `${import.meta.env.BASE_URL}images/portofino-isotipo.svg`;
const BRAND_SYMBOL_SOURCE = `${import.meta.env.BASE_URL}images/logo-portofino-p.webp`;

/**
 * Crea el isotipo de Portofino con su fondo transparente.
 * @returns {HTMLImageElement} Imagen decorativa junto al nombre de marca.
 * @example
 * brandMark.append(createBrandSymbol());
 */
export function createBrandSymbol() {
  const image = document.createElement('img');
  image.className = 'brand-symbol brand-symbol--standalone';
  image.width = 152;
  image.height = 119;
  image.alt = '';
  image.fetchPriority = 'high';
  image.addEventListener(
    'error',
    () => {
      image.src = BRAND_SYMBOL_SOURCE;
    },
    { once: true }
  );
  image.src = BRAND_SYMBOL;
  return image;
}
