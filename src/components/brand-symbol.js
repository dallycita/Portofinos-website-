// @ts-check

/**
 * brand-symbol.js — Isotipo dorado de la navegación y la firma de entrada.
 * @module components/brand-symbol
 */

/** Recurso maestro del que sale la P que viaja hasta la navegación. */
export const BRAND_LOGO_SOURCE = `${import.meta.env.BASE_URL}images/logo-portofino.webp`;

/** Isotipo independiente, disponible si falla la descarga del recurso maestro. */
const BRAND_SYMBOL_SOURCE = `${import.meta.env.BASE_URL}images/logo-portofino-p.webp`;

/**
 * Crea el isotipo sobre el mismo arte que se usa en el logotipo completo.
 * @returns {HTMLImageElement} Imagen decorativa junto al nombre de marca.
 * @example
 * brandMark.append(createBrandSymbol());
 */
export function createBrandSymbol() {
  const image = document.createElement('img');
  image.className = 'brand-symbol';
  image.alt = '';
  image.fetchPriority = 'high';
  image.addEventListener(
    'error',
    () => {
      image.classList.add('brand-symbol--standalone');
      image.src = BRAND_SYMBOL_SOURCE;
    },
    { once: true }
  );
  image.src = BRAND_LOGO_SOURCE;
  return image;
}
