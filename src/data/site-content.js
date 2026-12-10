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
  { label: 'Ubicación', targetId: 'que-hay-cerca' },
  { label: 'Seguridad', targetId: 'seguridad' },
  { label: 'Bodegas', targetId: 'bodegas' },
  { label: 'Recorrido', targetId: 'recorrido' },
  { label: 'Galería', targetId: 'galeria' },
  { label: 'Contacto', targetId: 'contacto' },
];

/**
 * Un capítulo de la narrativa del sitio (menú a pantalla completa y progreso).
 * @typedef {object} Chapter
 * @property {string} number - Número de capítulo de dos dígitos ("01".."05").
 * @property {string} label - Título del capítulo.
 * @property {string} targetId - Id de la sección de destino (sin '#').
 */

/**
 * Capítulos numerados 01–05, en orden de recorrido (ver BRIEF §4.2).
 * @type {Chapter[]}
 */
export const chapters = [
  { number: '01', label: 'Ubicación', targetId: 'que-hay-cerca' },
  { number: '02', label: 'Seguridad', targetId: 'seguridad' },
  { number: '03', label: 'Bodegas', targetId: 'bodegas' },
  { number: '04', label: 'Recorrido', targetId: 'recorrido' },
  { number: '05', label: 'Visita', targetId: 'contacto' },
];

/**
 * Idiomas disponibles. El contenido en inglés se agrega después; por ahora solo
 * se deja lista la estructura del selector (ver BRIEF §4.2).
 * @type {Array<{ code: string, label: string, available: boolean }>}
 */
export const languages = [
  { code: 'es', label: 'ES', available: true },
  { code: 'en', label: 'EN', available: false },
];

/**
 * Textos de la barra superior.
 * @type {{ menuOpen: string, menuClose: string, scheduleVisit: string }}
 */
export const topBar = {
  menuOpen: 'Menú',
  menuClose: 'Cerrar',
  scheduleVisit: 'Agendar visita',
};

/**
 * Una etapa del recorrido 3D guiado por scroll ("De la autopista a su andén").
 * El `key` enlaza con un punto de referencia del modelo 3D (ver `journey.js`).
 * @typedef {object} JourneyStage
 * @property {'autopista' | 'acceso' | 'garita' | 'patio' | 'via' | 'bodegas'} key - Punto de referencia.
 * @property {string} title - Título breve de la etapa.
 * @property {string} text - Texto corto que cuenta conectividad y seguridad.
 */

/**
 * Etapas del recorrido 3D, en orden: de la autopista hasta el andén.
 * @type {JourneyStage[]}
 */
export const journeyStages = [
  {
    key: 'autopista',
    title: 'Sobre la Autopista Los Altos',
    text: 'El parque conecta directo con la Autopista Los Altos, con salidas hacia Quetzaltenango y Cuatro Caminos.',
  },
  {
    key: 'acceso',
    title: 'Un solo ingreso',
    text: 'Entrada y salida controladas desde la autopista, sin cruzar zonas residenciales.',
  },
  {
    key: 'garita',
    title: 'Garita con control de acceso',
    text: 'Cada vehículo y visitante pasa por un punto de control antes de entrar.',
  },
  {
    key: 'patio',
    title: 'Patio de maniobras',
    text: 'Espacio dimensionado para el giro y acomodo de camiones de carga.',
  },
  {
    key: 'via',
    title: 'Vía interna de doble sentido',
    text: 'Dos carriles de circulación que evitan cuellos de botella entre bodegas.',
  },
  {
    key: 'bodegas',
    title: 'Hasta su andén',
    text: 'El recorrido termina frente a las bodegas, listas para operar.',
  },
];

/**
 * Sección de misión: foto del parque, cita de marca a dos tonos y cifras clave
 * (al estilo de la referencia). Todo el texto es confirmado.
 * @type {{ eyebrow: string, label: string, text: string, textAccent: string, supporting: string, image: string, imageAlt: string }}
 */
export const brandStatement = {
  eyebrow: 'Parque Industrial Portofino',
  label: 'Misión',
  text: 'Un parque pensado para operaciones que no pueden detenerse: conectado a la autopista, cerrado y vigilado,',
  textAccent: 'listo para crecer.',
  supporting:
    'Conexión directa a la CA-1, patio de maniobras amplio, control de acceso perimetral y 5.00 m de altura libre. Cada detalle está pensado para que la operación fluya desde el primer metro.',
  image: '/images/mision-parque.webp',
  imageAlt:
    'Patio de maniobras del Parque Industrial Portofino con tráileres en los andenes de carga y las bodegas numeradas al fondo.',
};

/**
 * Contenido de la portada (primera pantalla).
 * `image` es la ruta de la foto de portada en `public/images`. Mientras el
 * cliente no entregue la foto se deja en `null`: el panel se apoya sobre el
 * verde de marca. NUNCA se pone una foto inventada.
 * @type {{ eyebrow: string, eyebrowAlt: string, title: string, titleAccent: string, lead: string, primaryCta: string, secondaryCta: string, image: string | null, imageAlt: string }}
 */
export const hero = {
  eyebrow: 'Parque Industrial · Fase 2',
  eyebrowAlt: 'Salcajá · Quetzaltenango',
  title: 'Donde el occidente',
  titleAccent: 'se conecta',
  lead: 'Bodegas Logistic en renta sobre el Km 192.5 de la Autopista Los Altos, con conexión directa a la Interamericana (CA-1) y control de acceso perimetral.',
  primaryCta: 'Ver bodegas',
  secondaryCta: 'Agendar visita',
  image: '/images/hero-parque.webp',
  imageAlt:
    'Bodega del Parque Industrial Portofino con portón numerado y un tráiler cargando contenedor en el patio de maniobras, bajo cielo despejado.',
};

/**
 * Datos clave de la portada: lo esencial que un interesado necesita ver de
 * inmediato (dónde, cuánto, modalidad, acceso). Solo datos confirmados.
 * @type {Array<{ label: string, value: string }>}
 */
export const heroFacts = [
  { label: 'Ubicación', value: 'Km 192.5 Autopista Los Altos, Salcajá' },
  { label: 'Fase 2 · Logistic', value: '4 bodegas · 4,960.50 m²' },
  { label: 'Modalidad', value: 'Renta · entrega 2027' },
  { label: 'Acceso', value: 'Directo a la CA-1 (Interamericana)' },
];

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
  { value: '5.00', label: 'Metros de altura libre' },
  { value: '2027', label: 'Entrega estimada' },
];

/**
 * Una línea de producto del parque (fase + tipo de bodega).
 * @typedef {object} ProductLine
 * @property {string} id - Identificador estable.
 * @property {string} phase - Fase a la que pertenece ("Fase 1").
 * @property {string} name - Nombre del tipo de bodega ("Sells").
 * @property {string} area - Metraje destacado (cifra grande).
 * @property {string} areaNote - Aclaración breve bajo la cifra.
 * @property {string} sizes - Rango de metrajes.
 * @property {string} status - Estado comercial o de obra.
 * @property {string[]} points - Características clave confirmadas.
 * @property {string} idealFor - Para qué operación es ideal.
 */

/**
 * Las dos líneas de producto del parque (información oficial, dic. 2026).
 * @type {ProductLine[]}
 */
export const productLines = [
  {
    id: 'sells',
    phase: 'Fase 1',
    name: 'Sells',
    area: '335 m²',
    areaNote: 'por bodega · módulos combinables',
    sizes: 'Bodegas de 335 m²',
    status: '1 disponible',
    points: [
      'Altura libre al hombro 6.00 m',
      'Opción de unir módulos',
      'Acceso a trailer a nivel de piso',
      'Adaptable para oficina o sala de ventas',
      'Servicios sanitarios',
      'Parqueo para clientes',
    ],
    idealFor: 'Operaciones ágiles y empresas en crecimiento.',
  },
  {
    id: 'logistic',
    phase: 'Fase 2',
    name: 'Logistic',
    area: '4,960.50 m²',
    areaNote: 'hasta · modular desde 1,146.50 m²',
    sizes: 'Desde 1,146.50 hasta 4,960.50 m²',
    status: 'En construcción · entrega 2027',
    points: [
      'Altura libre al hombro 5.00 m',
      'Capacidad de almacenamiento en altura',
      'Diseño modular para unir bodegas',
      'Acceso a trailer a nivel de piso',
      'Adaptable para oficina o sala de ventas',
      'Servicios sanitarios',
      'Calles de maniobra y parqueo',
    ],
    idealFor: 'Centros de distribución y almacenamiento de alto volumen.',
  },
];

/**
 * Un punto de infraestructura de seguridad y operación.
 * @typedef {object} SecurityFeature
 * @property {string} title - Nombre de la característica.
 * @property {string} description - Explicación breve orientada al cliente.
 * @property {import('../components/security-icons.js').SecurityIconName} icon -
 *   Icono de línea que la acompaña.
 */

/**
 * Infraestructura de seguridad y operación (datos confirmados del brief §3).
 * @type {SecurityFeature[]}
 */
export const securityFeatures = [
  {
    title: 'Parque cerrado',
    icon: 'enclosure',
    description:
      'El complejo opera como un recinto cerrado, separado de las zonas residenciales del entorno.',
  },
  {
    title: 'Control de acceso en garita',
    icon: 'gate',
    description:
      'Un solo ingreso sobre la autopista: cada vehículo y visitante pasa por un punto de control antes de entrar.',
  },
  {
    title: 'Perímetro y parqueo controlados',
    icon: 'perimeter',
    description:
      'El estacionamiento de visitantes y personal queda dentro del área controlada del parque.',
  },
];

/**
 * Perfil de empresa para la sección "Ideal para".
 * @typedef {object} IdealProfile
 * @property {string} title - Tipo de empresa o uso.
 * @property {string} description - Por qué Portofino le conviene.
 * @property {string} image - Render asociado (se muestra flotante al pasar el cursor).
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
    image: '/images/galeria-bodega-02-operacion.webp',
  },
  {
    title: 'Multinacionales con estándares de seguridad',
    description:
      'Compañías que exigen control de acceso y perímetro definido para auditar su cadena de suministro.',
    image: '/images/galeria-calle-servicio.webp',
  },
  {
    title: 'Manufactura y almacenamiento regional',
    description:
      'Operaciones que atienden el occidente del país desde un punto conectado a Quetzaltenango y Cuatro Caminos.',
    image: '/images/galeria-bodega-01-parqueo.webp',
  },
];

/**
 * Datos de conectividad. Tiempos en vehículo aproximados (verificar).
 * @type {{ description: string, routes: Array<{ destination: string, time: string }> }}
 */
export const connectivity = {
  description:
    'Portofino está sobre el Km 192.5 de la Autopista Los Altos y conecta directo con la Interamericana (CA-1) en Cuatro Caminos, el eje que une todo el occidente.',
  routes: [
    { destination: 'Cuatro Caminos (CA-1)', time: '≈ 15 min' },
    { destination: 'Quetzaltenango (centro)', time: '≈ 20 min' },
    { destination: 'Totonicapán', time: '≈ 30 min' },
    { destination: 'Frontera con México (Tecún Umán)', time: '≈ 2 h 30 min' },
    { destination: 'Ciudad de Guatemala', time: '≈ 3 h 30 min' },
  ],
};

/**
 * Sección de respaldo: la fase existente ya en operación.
 * Los puntos son características confirmadas de la fase existente (memoria de
 * visualización): frente comercial, sala de ventas e infraestructura probada.
 * @type {{ title: string, titleAccent: string, description: string, points: string[] }}
 */
export const backing = {
  title: 'Respaldo de una fase ya en',
  titleAccent: 'operación',
  description:
    'La Fase 2 se desarrolla sobre un parque con una fase anterior en funcionamiento, con infraestructura y operación probadas.',
  points: [
    'Frente comercial sobre la vía',
    'Sala de ventas en el acceso',
    'Infraestructura y operación probadas',
  ],
};

/**
 * Un documento descargable del proyecto.
 * @typedef {object} ProjectDocument
 * @property {string} title - Nombre del documento.
 * @property {string | null} url - Ruta del archivo, o `null` si aún no existe.
 */

/**
 * Documentos del proyecto (no por bodega). Las fichas técnicas por bodega se
 * generan a partir de `warehouses`. Son los documentos que el proveedor está
 * preparando (memoria de visualización §08). Todos sin archivo todavía
 * (`url: null`): para una multinacional, poder descargarlos genera confianza,
 * pero no se inventan.
 * @type {ProjectDocument[]}
 */
export const projectDocuments = [
  { title: 'Plano de localización', url: null },
  { title: 'Plano de ubicación (planta de conjunto acotada)', url: null },
  { title: 'Planta por bodega con cotas', url: null },
  { title: 'Vistas interiores', url: null },
  { title: 'Recorrido virtual', url: null },
];

/**
 * Datos de contacto del parque (confirmados por el cliente, dic. 2026).
 * El correo con dominio propio queda pendiente (hoy es de Gmail).
 * @type {{ phone: string, whatsapp: string, email: string, addressLine: string, mapsUrl: string }}
 */
export const contact = {
  phone: '+502 5599 8846',
  whatsapp: '+502 5599 8846',
  email: 'parquesindustrialesportofino@gmail.com',
  addressLine: 'Km 192.5 Autopista Los Altos, Salcajá, Quetzaltenango',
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
