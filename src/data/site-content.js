// @ts-check

/**
 * site-content.js — Textos y datos de contacto del sitio de Portofino.
 *
 * ÚNICA fuente de verdad para los textos. Mantener aquí todo el contenido deja
 * el sitio listo para una futura versión en inglés (bastaría con un segundo
 * objeto) y evita textos sueltos en el HTML.
 *
 * NUNCA se inventan datos. Teléfono, WhatsApp, correo, coordenadas y el nombre
 * del desarrollador están pendientes y se marcan con `TBD`. La capa de
 * presentación debe mostrar el marcador en vez de un valor ficticio.
 *
 * @module data/site-content
 */

import { TBD } from './warehouses.js';

/**
 * Aviso legal obligatorio. Debe mostrarse junto a los metrajes y en el pie.
 * @type {string}
 */
export const legalNotice = 'Imágenes ilustrativas. Áreas sujetas a planos finales.';

/**
 * Un ítem de navegación del menú principal.
 * @typedef {object} NavItem
 * @property {string} label - Texto visible del enlace.
 * @property {string} targetId - Id del ancla de destino (sin '#').
 */

/**
 * Ítems del menú principal, en orden de aparición en la página.
 * @type {NavItem[]}
 */
export const navItems = [
  { label: 'Seguridad', targetId: 'seguridad' },
  { label: 'Conectividad', targetId: 'conectividad' },
  { label: 'Bodegas', targetId: 'bodegas' },
  { label: 'Mapa 3D', targetId: 'mapa-3d' },
  { label: 'Ideal para', targetId: 'ideal-para' },
  { label: 'Contacto', targetId: 'contacto' },
];

/**
 * Contenido de la portada (primera pantalla).
 * `image` es la ruta de la foto de portada en `public/images`. Mientras el
 * cliente no entregue la foto se deja en `null`: el panel se apoya sobre el
 * verde de marca. NUNCA se pone una foto inventada.
 * @type {{ eyebrow: string, title: string, lead: string, primaryCta: string, secondaryCta: string, image: string | null, imageAlt: string }}
 */
export const hero = {
  eyebrow: 'Parque Industrial Portofino',
  title: 'Bodegas corporativas sobre la Autopista Los Altos',
  lead: 'Un parque industrial en Salcajá, Quetzaltenango, con acceso directo a la autopista y control de acceso perimetral, pensado para empresas que no negocian la seguridad ni la logística.',
  primaryCta: 'Ver bodega disponible',
  secondaryCta: 'Solicitar información',
  image: null,
  imageAlt:
    'Vista del Parque Industrial Portofino con sus bodegas junto a la Autopista Los Altos.',
};

/**
 * Una cifra clave para la banda de estadísticas.
 * @typedef {object} KeyFigure
 * @property {string} value - Valor a destacar (texto, puede incluir unidades).
 * @property {string} label - Descripción corta de la cifra.
 */

/**
 * Cifras clave de la banda bajo la portada. Solo datos confirmados.
 * @type {KeyFigure[]}
 */
export const keyFigures = [
  { value: '4', label: 'Bodegas en Fase 2' },
  { value: '4,960.50', label: 'Metros cuadrados totales' },
  { value: '1', label: 'Bodega disponible ahora' },
  { value: 'Directo', label: 'Acceso a Autopista Los Altos' },
];

/**
 * Un punto de infraestructura de seguridad y operación.
 * @typedef {object} SecurityFeature
 * @property {string} title - Nombre de la característica.
 * @property {string} description - Explicación breve orientada al cliente.
 */

/**
 * Infraestructura de seguridad y operación (datos confirmados del brief §3).
 * @type {SecurityFeature[]}
 */
export const securityFeatures = [
  {
    title: 'Garita con control de acceso',
    description:
      'Ingreso filtrado en la entrada del parque: cada vehículo y visitante pasa por un punto de control.',
  },
  {
    title: 'Acceso vehicular de ingreso y salida',
    description:
      'Entrada y salida directas por la Autopista Los Altos, sin cruzar zonas residenciales.',
  },
  {
    title: 'Patio de maniobras',
    description:
      'Espacio dimensionado para el giro y acomodo de camiones de carga dentro del parque.',
  },
  {
    title: 'Vía interna de doble sentido',
    description:
      'Circulación interna de dos carriles que evita cuellos de botella entre bodegas.',
  },
  {
    title: 'Parqueo de clientes',
    description:
      'Estacionamiento para visitantes y personal dentro del perímetro controlado.',
  },
];

/**
 * Perfil de empresa para la sección "Ideal para".
 * @typedef {object} IdealProfile
 * @property {string} title - Tipo de empresa o uso.
 * @property {string} description - Por qué Portofino le conviene.
 */

/**
 * Perfiles objetivo del parque.
 * @type {IdealProfile[]}
 */
export const idealProfiles = [
  {
    title: 'Operaciones de distribución',
    description:
      'Empresas que mueven producto a diario y necesitan entrada y salida rápidas a la autopista.',
  },
  {
    title: 'Multinacionales con estándares de seguridad',
    description:
      'Compañías que exigen control de acceso y perímetro definido para auditar su cadena de suministro.',
  },
  {
    title: 'Manufactura y almacenamiento regional',
    description:
      'Operaciones que atienden el occidente del país desde un punto conectado a Quetzaltenango y Cuatro Caminos.',
  },
];

/**
 * Datos de conectividad. Los tiempos de traslado están pendientes.
 * @type {{ description: string, routes: Array<{ destination: string, time: string }> }}
 */
export const connectivity = {
  description:
    'Portofino conecta directamente con la Autopista Los Altos, con salidas hacia Quetzaltenango y hacia Cuatro Caminos.',
  routes: [
    { destination: 'Quetzaltenango (centro)', time: TBD },
    { destination: 'Cuatro Caminos', time: TBD },
    { destination: 'Ciudad de Guatemala', time: TBD },
  ],
};

/**
 * Sección de respaldo: la fase existente ya en operación.
 * @type {{ title: string, description: string }}
 */
export const backing = {
  title: 'Respaldo de una fase ya en operación',
  description:
    'La Fase 2 se desarrolla sobre un parque con una fase anterior en funcionamiento, con infraestructura y operación probadas.',
};

/**
 * Datos de contacto del parque. Todos pendientes de confirmación.
 * @type {{ phone: string, whatsapp: string, email: string, addressLine: string, mapsUrl: string }}
 */
export const contact = {
  phone: TBD,
  whatsapp: TBD,
  email: TBD,
  addressLine: 'Salcajá, Quetzaltenango, Guatemala',
  mapsUrl: TBD,
};

/**
 * Ubicación del parque para mapas y mapa 3D.
 * Coordenadas pendientes de confirmación.
 * @type {{ locality: string, latitude: string, longitude: string }}
 */
export const location = {
  locality: 'Salcajá, Quetzaltenango',
  latitude: TBD,
  longitude: TBD,
};

/**
 * Datos del pie de página. Desarrollador y año.
 * @type {{ developer: string, year: number }}
 */
export const footer = {
  developer: TBD,
  year: new Date().getFullYear(),
};
