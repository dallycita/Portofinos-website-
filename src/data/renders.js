// @ts-check

/**
 * renders.js — Catálogo de vistas (renders) del parque para la galería.
 *
 * Imágenes oficiales del cliente (renders Enscape y plano de conjunto), ya
 * entregadas y optimizadas a WebP en `public/images`. La V-01 (vista de la calle
 * de servicio) es la portada y no va en la galería. El plano de conjunto se marca
 * con `wide` para mostrarse completo (sin recorte).
 *
 * @module data/renders
 */

/**
 * Una vista renderizada del parque.
 * @typedef {object} RenderView
 * @property {string} id - Identificador estable.
 * @property {string} code - Código de la vista ("V-02".."V-07").
 * @property {string} title - Título de la vista.
 * @property {string} caption - Qué transmite la vista.
 * @property {string | null} image - Ruta de la imagen en `public/images`, o `null`.
 * @property {string} alt - Texto alternativo de la imagen.
 * @property {boolean} [wide] - Mostrar la imagen completa (contain), no recortada.
 */

/**
 * Vistas de la galería "El parque en imágenes".
 * @type {RenderView[]}
 */
export const galleryViews = [
  {
    id: 'calle-servicio',
    code: 'V-02',
    title: 'Calle de servicio · bodegas en operación',
    caption:
      'La vía interna de doble sentido, con un camión en el portón y la fila de bodegas al fondo.',
    image: '/images/galeria-calle-servicio.webp',
    alt: 'Calle de servicio del parque con un camión frente al portón de la Bodega 02.',
  },
  {
    id: 'patio',
    code: 'V-03',
    title: 'Patio de maniobras · ingreso a Fase 2',
    caption:
      'Amplitud para el giro de camiones y la conexión entre la fase existente y la Fase 2.',
    image: '/images/galeria-patio-maniobras.webp',
    alt: 'Patio de maniobras con un camión y un montacargas frente a la Bodega 02.',
  },
  {
    id: 'bodega-02',
    code: 'V-04',
    title: 'Bodega 02 · operación de carga',
    caption: 'Numeración grande, portón con alero y acceso a trailer a nivel de piso.',
    image: '/images/galeria-bodega-02-operacion.webp',
    alt: 'Fachada de la Bodega 02 con un camión cargando y personal en el patio.',
  },
  {
    id: 'bodega-01',
    code: 'V-05',
    title: 'Bodega 01 · acceso y parqueo',
    caption:
      'Portón de carga, parqueo frente a la bodega y el paisaje del occidente al fondo.',
    image: '/images/galeria-bodega-01-parqueo.webp',
    alt: 'Fachada de la Bodega 01 con vehículos en el parqueo al atardecer.',
  },
  {
    id: 'isometrico',
    code: 'V-06',
    title: 'Isométrico de la Fase 2 · cuatro bodegas',
    caption:
      'El bloque completo de la Fase 2: los cuatro portones y la calle de servicio.',
    image: '/images/galeria-isometrico-fase2.webp',
    alt: 'Vista isométrica de las cuatro bodegas de la Fase 2 y su calle de servicio.',
  },
  {
    id: 'planta',
    code: 'V-07',
    title: 'Planta de conjunto',
    caption:
      'La distribución del parque: bodegas, vía interna, patio de maniobras, garita y acceso a la autopista.',
    image: '/images/galeria-planta-conjunto.webp',
    alt: 'Plano de conjunto del Parque Industrial Portofino con las cuatro bodegas, la vía interna y el acceso a la Autopista Los Altos.',
    wide: true,
  },
];
