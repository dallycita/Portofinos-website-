// @ts-check

/**
 * renders.js — Catálogo de vistas (renders) del parque para la galería.
 *
 * Los títulos y descripciones provienen de la memoria de visualización (vistas
 * V-01 a V-09, Enscape). Las imágenes aún no se han entregado, por lo que `image`
 * es `null` y la galería muestra un marcador con el código de la vista; cuando
 * lleguen los archivos (carpeta `03_WEB`, WebP 2560 px) se colocan en
 * `public/images` y se enlazan aquí. La V-01 es la portada y no va en la galería.
 *
 * @module data/renders
 */

/**
 * Una vista renderizada del parque.
 * @typedef {object} RenderView
 * @property {string} id - Identificador estable.
 * @property {string} code - Código de la vista ("V-02".."V-09").
 * @property {string} title - Título de la vista.
 * @property {string} caption - Qué transmite la vista (texto del documento).
 * @property {string | null} image - Ruta de la imagen en `public/images`, o `null`.
 * @property {string} alt - Texto alternativo para la imagen cuando exista.
 */

/**
 * Vistas de la galería "El parque en imágenes" (V-02 a V-09). La V-01 es la
 * portada. Las imágenes están pendientes de entrega.
 * @type {RenderView[]}
 */
export const galleryViews = [
  {
    id: 'v02',
    code: 'V-02',
    title: 'Calle de servicio · bodegas en operación',
    caption:
      'Movimiento: camión en el portón, montacargas, personal y la fila de bodegas al fondo.',
    image: null,
    alt: 'Calle de servicio del parque con un camión en el portón de una bodega.',
  },
  {
    id: 'v03',
    code: 'V-03',
    title: 'Patio de maniobras · ingreso a Fase 2',
    caption: 'Amplitud para camiones y conexión entre la fase existente y la Fase 2.',
    image: null,
    alt: 'Patio de maniobras con camiones en el ingreso a la Fase 2.',
  },
  {
    id: 'v04',
    code: 'V-04',
    title: 'Bodega 02 · numeración y portón',
    caption:
      'Orden y facilidad para ubicarse: rotulación grande, portón con alero y muro perimetral.',
    image: null,
    alt: 'Fachada de la Bodega 02 con su número grande y portón con alero.',
  },
  {
    id: 'v05',
    code: 'V-05',
    title: 'Fachada frontal Bodega 02',
    caption: 'Vista limpia y de frente de la bodega.',
    image: null,
    alt: 'Vista frontal de la Bodega 02.',
  },
  {
    id: 'v06',
    code: 'V-06',
    title: 'Isométrico Fase 2 · 4 bodegas',
    caption: 'El bloque completo de la Fase 2: portones y calle de servicio.',
    image: null,
    alt: 'Vista isométrica de las cuatro bodegas de la Fase 2.',
  },
  {
    id: 'v07',
    code: 'V-07',
    title: 'Planta de conjunto',
    caption: 'Forma del terreno, recorridos y frente a la vía.',
    image: null,
    alt: 'Vista en planta del conjunto del parque.',
  },
  {
    id: 'v08',
    code: 'V-08',
    title: 'Isométrico del conjunto',
    caption: 'Todo el parque: frente comercial, fase existente y Fase 2.',
    image: null,
    alt: 'Vista isométrica del conjunto completo del parque.',
  },
  {
    id: 'v09',
    code: 'V-09',
    title: 'Isométrico · vista posterior',
    caption: 'La Fase 2 en primer plano y su acceso por la calle interna.',
    image: null,
    alt: 'Vista isométrica posterior con la Fase 2 en primer plano.',
  },
];
