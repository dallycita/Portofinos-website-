// @ts-check

/**
 * site-content.js — Textos y datos de contacto del sitio de Portofino.
 *
 * ÚNICA fuente de verdad para los textos del sitio, que se presentan en español.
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
export const legalNotice = 'Imágenes ilustrativas. Áreas sujetas a cambios finales.';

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
 * Capítulos numerados 01–04, en orden de recorrido (ver BRIEF §4.2).
 * @type {Chapter[]}
 */
export const chapters = [
  { number: '01', label: 'Ubicación', targetId: 'que-hay-cerca' },
  { number: '02', label: 'Seguridad', targetId: 'seguridad' },
  { number: '03', label: 'Bodegas', targetId: 'bodegas' },
  { number: '04', label: 'Visita', targetId: 'contacto' },
];

/** Destinos editoriales del menú, en el orden real del recorrido. */
export const editorialMenu = {
  eyebrow: 'Descubre Portofino',
  spaces: 'Nuestros espacios',
  city: 'Salcajá, Quetzaltenango',
  country: 'Guatemala',
  photo: {
    src: `${import.meta.env.BASE_URL}images/portofino-masterplan-2400.webp`,
    srcset: [960, 1600, 2400, 3840]
      .map(
        (width) =>
          `${import.meta.env.BASE_URL}images/portofino-masterplan-${width}.webp ${width}w`
      )
      .join(', '),
    sizes: '(max-width: 40rem) 65vh, (orientation: portrait) 120vh, 100vw',
  },
  links: [
    { label: 'Inicio', targetId: 'inicio' },
    { label: 'Ubicación estratégica', targetId: 'que-hay-cerca' },
    { label: 'Ventajas estratégicas', targetId: 'seguridad' },
    { label: 'Beneficios', targetId: 'beneficios' },
    { label: 'Bodegas Sells', targetId: 'lineas' },
    { label: 'Bodegas Logistic', targetId: 'bodegas' },
    { label: 'Contacto', targetId: 'contacto' },
  ],
};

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

const heroVideoFullHd = `${import.meta.env.BASE_URL}videos/portofino-clip-4-1080p.mp4`;

/**
 * Contenido de la portada (primera pantalla).
 * `image` muestra el primer fotograma del recorrido y sirve de respaldo estático.
 * `video` mantiene la vista aérea del parque en bucle.
 * @type {{ eyebrow: string, eyebrowAlt: string, title: string, titleAccent: string, lead: string, primaryCta: string, secondaryCta: string, image: string | null, imageAlt: string, video: string | null, videoTablet: string, videoMobile: string }}
 */
export const hero = {
  eyebrow: 'Parque Industrial · Fase 2',
  eyebrowAlt: 'Salcajá · Quetzaltenango',
  title: 'Donde el occidente',
  titleAccent: 'se conecta',
  lead: 'Bodegas Logistic en renta sobre el Km 192.5 de la Autopista Los Altos, con conexión directa a la Interamericana (CA-1) y control de acceso perimetral.',
  primaryCta: 'Ver bodegas',
  secondaryCta: 'Agendar visita',
  image: `${import.meta.env.BASE_URL}images/portofino-clip-4-poster.webp`,
  imageAlt:
    'Vista aérea del Parque Industrial Portofino sobre la Autopista Los Altos: las naves de bodegas, el showroom de Castelli Cerámicas y el valle al fondo.',
  video: heroVideoFullHd,
  videoTablet: heroVideoFullHd,
  videoMobile: heroVideoFullHd,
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
 * @property {string} area - Metraje destacado, sin unidad.
 * @property {string} areaLabel - Etiqueta del metraje.
 * @property {string} areaNote - Aclaración breve bajo la cifra.
 * @property {string} status - Estado comercial o de obra.
 * @property {string[]} points - Especificaciones de la presentación general.
 * @property {string} idealFor - Uso recomendado.
 * @property {GalleryPhoto} photo - Vista original (la primera de la galería).
 * @property {GalleryPhoto[]} [gallery] - Vistas adicionales, en orden de recorrido.
 * @property {{label: string, href: string}} action - Destino comercial.
 */

/**
 * Una fotografía del panorama de una tipología.
 * @typedef {object} GalleryPhoto
 * @property {string} src - Ruta pública del archivo.
 * @property {string} alt - Texto alternativo.
 * @property {number} width - Ancho real en píxeles.
 * @property {number} height - Alto real en píxeles.
 * @property {{src: string, width: number, height: number}} [full] - La misma toma completa, para la vista ampliada.
 */

/** Textos comunes de la presentación general de bodegas. */
export const productLinesContent = {
  eyebrow: 'Nuestros espacios',
  title: 'El espacio que necesitas.',
  titleAccent: 'La dimensión que buscas.',
  category: 'Bodegas',
  areaUnit: 'm²',
  specifications: 'Especificaciones',
  ideal: 'Ideal para',
};

/**
 * Las dos líneas de producto del parque.
 * @type {ProductLine[]}
 */
export const productLines = [
  {
    id: 'sells',
    phase: 'Fase 1',
    name: 'Sells',
    area: '335',
    areaLabel: 'Superficie por bodega',
    areaNote: 'Módulos combinables.',
    status: '1 bodega disponible',
    points: [
      'Altura libre al hombro de 6.00 m.',
      'Opción de unir módulos.',
      'Acceso a tráiler a nivel de piso.',
      'Adaptable para oficina o sala de ventas.',
      'Servicios sanitarios.',
      'Parqueo para clientes.',
    ],
    idealFor: 'Operaciones ágiles y empresas en crecimiento.',
    photo: {
      src: '/images/IMG_1122.jpeg',
      alt: 'Fachada de Bodegas Sells con portón metálico, dos ventanales y puertas peatonales',
      width: 5712,
      height: 4284,
    },
    action: { label: 'Consultar Sells', href: '#contacto' },
  },
  {
    id: 'logistic',
    phase: 'Fase 2',
    name: 'Logistic',
    area: '4,960.50',
    areaLabel: 'Superficie hasta',
    areaNote: 'Modular desde 1,146.50 m².',
    status: 'En construcción · entrega 2027',
    points: [
      'Altura libre al hombro de 5.00 m.',
      'Capacidad de almacenamiento en altura.',
      'Diseño modular para unir bodegas.',
      'Acceso a tráiler a nivel de piso.',
      'Adaptable para oficina o sala de ventas.',
      'Servicios sanitarios.',
      'Calles de maniobra y parqueo.',
    ],
    idealFor: 'Centros de distribución y almacenamiento de alto volumen.',
    photo: {
      src: '/images/galeria-bodega-02-operacion.webp',
      alt: 'Fachada de bodega en Portofino con acceso para tráiler',
      width: 1600,
      height: 901,
    },
    action: { label: 'Explorar Logistic', href: '#bodegas' },
  },
];

/**
 * Una ventaja estratégica del entorno de Portofino.
 * @typedef {object} SecurityFeature
 * @property {string} title - Nombre de la característica.
 * @property {string} description - Explicación breve orientada al cliente.
 * @property {string} short - Nombre corto, el del índice del recorrido en teléfono.
 * @property {import('../components/security-icons.js').SecurityIconName} icon -
 *   Icono de línea que la acompaña.
 */

/**
 * Una fase del parque en la lámina de obra.
 * @typedef {object} ProjectPhase
 * @property {string} title - Rótulo visible de la fase.
 * @property {GalleryPhoto} photo - Fotografía de la fase, con sus medidas reales.
 */

/**
 * Las dos fases del parque, en orden, para la lámina posterior a las
 * tipologías. Solo se ven los rótulos: la fotografía cuenta el resto.
 * @type {ProjectPhase[]}
 */
export const projectPhases = [
  {
    title: 'Fase 1',
    photo: {
      src: `${import.meta.env.BASE_URL}images/fase-01-entrada-complejo.webp`,
      alt: 'Entrada del parque Portofino con tráileres estacionados junto a las bodegas y el valle al fondo.',
      width: 1672,
      height: 941,
    },
  },
  {
    title: 'Fase 2',
    photo: {
      src: `${import.meta.env.BASE_URL}images/fase-02-complejo-camion.webp`,
      alt: 'Calle interior de Portofino con un tráiler cargando un contenedor en el andén de la bodega 01.',
      width: 1672,
      height: 941,
    },
  },
];

/**
 * Textos de la lámina de distribución arquitectónica de la Fase 2.
 *
 * Los metrajes y los nombres NO viven aquí: salen de `data/warehouses.js`, que
 * sigue siendo la única fuente de los datos de bodega. Esto es solo lo que
 * rotula el dibujo. `highlightedWarehouseId` y su rótulo "Disponible" vienen
 * del plano que entregó el cliente, donde la bodega 04 es la única marcada.
 * @type {{
 *   phaseLabel: string,
 *   countLabel: string,
 *   availabilityLabel: string,
 *   highlightedWarehouseId: string,
 *   legendDivision: string,
 *   legendAvailable: string,
 *   description: string,
 * }}
 */
export const warehousePlan = {
  phaseLabel: 'Fase 02',
  countLabel: 'bodegas',
  availabilityLabel: 'Disponible',
  highlightedWarehouseId: 'bodega-04',
  legendDivision: 'Límite entre bodegas',
  legendAvailable: 'Bodega disponible',
  description:
    'Distribución de la Fase 2: una nave continua de cuatro bodegas vista en diagonal, con sus andenes, el parqueo al frente y la bodega 04 resaltada.',
};

/**
 * Ventajas estratégicas de ubicación, talento y conectividad.
 * @type {SecurityFeature[]}
 */
export const securityFeatures = [
  {
    title: 'Entorno industrial en crecimiento',
    short: 'Industria',
    icon: 'factory',
    description:
      'Zona con alta proyección de expansión, que se consolida como el nuevo núcleo industrial del occidente.',
  },
  {
    title: 'Fuerza laboral calificada',
    short: 'Talento',
    icon: 'people',
    description:
      'Ubicación privilegiada con acceso inmediato a la fuerza laboral de todo el occidente.',
  },
  {
    title: 'Accesibilidad óptima',
    short: 'Acceso',
    icon: 'truck',
    description:
      'Acceso directo para transporte pesado, con visibilidad en ambas direcciones de la autopista.',
  },
  {
    title: 'Mercado regional',
    short: 'Mercado',
    icon: 'network',
    description:
      'Punto de distribución hacia Quetzaltenango, San Marcos, Totonicapán, Huehuetenango, Sololá, Retalhuleu y la frontera con México.',
  },
];

/**
 * Un beneficio del parque, tal como se lee en su ficha.
 * @typedef {object} Benefit
 * @property {string} name - Nombre corto, el del botón del selector.
 * @property {string} title - Titular de la ficha.
 * @property {string[]} text - Párrafo partido en tramos. Los impares se
 *   destacan en negrita y los pares son texto corriente: así el dato no
 *   necesita llevar HTML dentro.
 * @property {import('../components/benefit-icons.js').BenefitIconName} icon -
 *   Icono de línea del beneficio, el mismo cerrado y abierto.
 * @property {string} label - Etiqueta editorial de su lámina desplegada.
 */

/**
 * Beneficios del parque, en el orden del selector.
 *
 * Los metrajes salen del cuadro de bodegas del cliente. El aviso legal
 * ("Imágenes ilustrativas. Áreas sujetas a cambios finales.") los acompaña en
 * la sección de bodegas y en el pie.
 * @type {Benefit[]}
 */
export const benefits = [
  {
    name: 'Seguridad',
    icon: 'shield',
    label: 'Control y protección',
    title: 'Seguridad',
    text: [
      'Área de amortiguación logística, que optimiza el ',
      'flujo de transporte pesado',
      ' y evita acumulaciones. Diseño estratégico que facilita el tránsito eficiente de camiones y plataformas. Control de acceso, garita y vigilancia.',
    ],
  },
  {
    name: 'Parque logístico',
    icon: 'racks',
    label: 'Capacidad operativa',
    title: 'Parque logístico',
    text: [
      'Optimizado para ',
      'almacenamiento en racks',
      ' y operaciones de alto volumen. Manejo eficiente de plataformas de cualquier tamaño. Espacios diseñados para empresas logísticas y centros de distribución.',
    ],
  },
  {
    name: 'Infraestructura eficiente',
    icon: 'performance',
    label: 'Optimización operativa',
    title: 'Infraestructura eficiente',
    text: [
      'Diseño ',
      'modular',
      ' para unir bodegas según sus necesidades operativas. Calles amplias para maniobras y parqueos.',
    ],
  },
];

/**
 * Texto de conectividad de la sección del entorno, aprobado por el cliente.
 *
 * Los destinos y sus tiempos ya no viven aquí: son la fuente del explorador de
 * tiempos y están en `data/travel-times.js`, en un solo lugar.
 * @type {{ eyebrow: string, description: string, phoneEyebrow: string, phoneDescription: string }}
 */
export const connectivity = {
  eyebrow: 'El entorno del parque',
  description:
    'El punto ideal que conecta al país. Desde una ubicación estratégica sobre la Autopista Los Altos, Portofino facilita el acceso a los principales mercados y corredores comerciales, optimizando la distribución logística y potenciando el crecimiento de tu negocio.',
  // En teléfono la sección se lee de un vistazo, antes del selector y del mapa:
  // el mismo mensaje, en una sola frase.
  phoneEyebrow: 'Ubicación estratégica',
  phoneDescription:
    'Conectamos tu operación con los principales destinos comerciales e industriales del occidente de Guatemala.',
};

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
 * Libreta de consultas: la hoja de cálculo donde se apunta cada formulario.
 *
 * `endpoint` es la dirección que devuelve Google al publicar el Apps Script
 * de `scripts/apps-script-consultas.gs` como aplicación web (ver
 * `docs/HOJA-DE-CONSULTAS.md`). Mientras siga pendiente, el formulario abre
 * WhatsApp igual pero no apunta nada: nunca se finge que quedó registrado.
 * @type {{ endpoint: string }}
 */
export const leadsInbox = {
  endpoint: TBD,
};

/**
 * Un campo del formulario de contacto.
 * @typedef {object} ContactField
 * @property {string} id - Id del control y nombre del dato.
 * @property {string} label - Etiqueta visible sobre el campo.
 * @property {string} type - Tipo del control (`text`, `tel`, `email`, `textarea`).
 * @property {string} placeholder - Texto de ejemplo dentro del campo.
 * @property {string} [autocomplete] - Valor de `autocomplete` del navegador.
 * @property {boolean} [required] - `true` si el campo es obligatorio.
 * @property {boolean} [wide] - `true` si ocupa todo el ancho del formulario.
 * @property {string} [errorRequired] - Mensaje cuando falta el dato.
 * @property {string} [errorFormat] - Mensaje cuando el formato no es válido.
 */

/**
 * Campos del formulario de contacto, en el orden en que se muestran.
 *
 * Teléfono y correo comparten fila en escritorio y tablet (no llevan `wide`).
 * @type {ContactField[]}
 */
export const contactFields = [
  {
    id: 'nombre',
    label: 'Nombre completo',
    type: 'text',
    placeholder: 'Nombre y apellido',
    autocomplete: 'name',
    required: true,
    wide: true,
    errorRequired: 'Escribe tu nombre completo.',
  },
  {
    id: 'telefono',
    label: 'Teléfono',
    type: 'tel',
    placeholder: '+502',
    autocomplete: 'tel',
    required: true,
    errorRequired: 'Escribe un teléfono donde podamos llamarte.',
    errorFormat:
      'Revisa el teléfono: usa entre 8 y 15 dígitos, con código de país si es internacional.',
  },
  {
    id: 'correo',
    label: 'Correo electrónico',
    type: 'email',
    placeholder: 'Tu correo',
    autocomplete: 'email',
    required: true,
    errorRequired: 'Escribe tu correo electrónico.',
    errorFormat: 'Revisa el correo: debe tener la forma nombre@empresa.com.',
  },
  {
    id: 'mensaje',
    label: 'Mensaje (opcional)',
    type: 'textarea',
    placeholder: '¿Cómo podemos ayudarte?',
    wide: true,
  },
];

/**
 * Textos de la sección "Contacto" (encabezado editorial y formulario).
 *
 * El formulario abre WhatsApp con la consulta ya escrita: por eso ningún texto
 * afirma que la consulta fue recibida, solo que quedó lista para enviarse.
 * @type {{
 *   eyebrow: string,
 *   titleLead: string,
 *   titleAccent: string,
 *   lead: string,
 *   formHeading: string,
 *   submitLabel: string,
 *   note: string,
 *   messageGreeting: string,
 *   messageIntro: string,
 *   messageEmailLabel: string,
 *   messageQueryLabel: string,
 *   privacyNote: string,
 *   statusInvalid: string,
 *   statusOpened: string,
 *   statusBlocked: string,
 *   statusBlockedLink: string,
 *   statusPending: string,
 * }}
 */
export const contactSection = {
  eyebrow: 'Contacto',
  titleLead: 'Aquí comienza',
  titleAccent: 'tu próxima gran operación.',
  lead: 'Encontremos el espacio que tu empresa necesita.',
  formHeading: 'Tus datos',
  submitLabel: 'Enviar consulta',
  note: 'Continuaremos la conversación por WhatsApp.',
  privacyNote: 'Tus datos se utilizan únicamente para atender esta consulta.',
  messageGreeting: 'Buen día. Mi nombre es',
  messageIntro:
    'Escribo desde el sitio de Parque Industrial Portofino para consultar por las bodegas en renta de la Fase 2 (Logistic).',
  messageEmailLabel: 'Correo',
  messageQueryLabel: 'Consulta',
  statusInvalid: 'Revisa los datos marcados para continuar.',
  statusOpened:
    'Abrimos WhatsApp con tu consulta escrita. Revísala y envíala para que nos llegue.',
  statusBlocked: 'El navegador bloqueó la ventana de WhatsApp.',
  statusBlockedLink: 'Abrir WhatsApp con mi consulta',
  statusPending:
    'El canal de contacto está en configuración. En breve quedará activo el envío directo.',
};

/**
 * La dirección postal partida en líneas, como se imprime en el pie.
 *
 * Es el mismo dato de `contact.addressLine`, solo que maquetado: el pie la
 * necesita en tres renglones y ningún archivo de presentación debe escribirla.
 * @type {string[]}
 */
export const addressLines = [
  'Km 192.5, Autopista Los Altos',
  'Salcajá, Quetzaltenango',
  'Guatemala',
];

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
 * Textos y datos del pie de página institucional.
 *
 * El año se calcula al cargar la página para no tener que actualizarlo a mano
 * cada enero. `holder` es la denominación legal del proyecto, que no cambia
 * aunque la marca se escriba corta en la cabecera.
 *
 * @type {{
 *   brandName: string,
 *   brandKicker: string,
 *   holder: string,
 *   locationHeading: string,
 *   contactHeading: string,
 *   directionsLabel: string,
 *   whatsappLabel: string,
 *   developerLabel: string,
 *   developer: string,
 *   year: number,
 * }}
 */
export const footer = {
  brandName: 'Portofino',
  brandKicker: 'Parque Logístico',
  holder: 'Parque Industrial Portofino',
  locationHeading: 'Ubicación',
  contactHeading: 'Contacto',
  directionsLabel: 'Cómo llegar',
  whatsappLabel: 'WhatsApp',
  developerLabel: 'Desarrolla:',
  developer: 'Cerámicas Castelli',
  year: new Date().getFullYear(),
};
