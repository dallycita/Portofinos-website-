// @ts-check

/**
 * visor.js — Visor responsive local de Portofino.
 *
 * Carga la página real dentro de un marco del tamaño exacto de la composición,
 * de modo que las medias queries y las unidades relativas responden al marco y
 * no a la ventana del navegador. Es una herramienta de revisión: vive fuera de
 * `src/` y fuera de la compilación (`vite.config.js` solo construye las dos
 * páginas del sitio), y no se publica.
 *
 * Tres composiciones, no un catálogo de teléfonos: lo que se aprueba aquí son
 * móvil, tablet y escritorio. Las medidas se pueden cambiar a mano para mirar
 * un ancho intermedio, pero el trabajo no se organiza por modelo.
 *
 * @module visor
 */

/**
 * Una composición de revisión.
 * @typedef {object} Composition
 * @property {string} id - Identificador corto.
 * @property {string} name - Nombre visible.
 * @property {number} width - Ancho del viewport en píxeles CSS.
 * @property {number} height - Alto del viewport en píxeles CSS.
 */

/** @type {Composition[]} */
const COMPOSITIONS = [
  { id: 'mobile', name: 'Móvil', width: 390, height: 844 },
  { id: 'tablet', name: 'Tablet', width: 820, height: 1180 },
  { id: 'desktop', name: 'Escritorio', width: 1440, height: 900 },
];

/**
 * Un destino del selector de secciones.
 *
 * `hash` es un identificador del documento; `selector` sirve para lo que no
 * tiene identificador propio, como la barra o el pie; `open` es el botón que
 * hay que pulsar al llegar, para las composiciones que viven dentro de otra.
 *
 * @typedef {object} Target
 * @property {string} name - Nombre visible.
 * @property {string} [hash] - Identificador de la sección.
 * @property {string} [selector] - Selector del elemento al que ir.
 * @property {string} [open] - Selector del control que hay que accionar.
 * @property {string} [note] - Aclaración para el rótulo de la vista.
 */

/** @type {Target[]} */
const TARGETS = [
  { name: 'Barra de navegación', selector: ':root' },
  { name: 'Portada', hash: 'inicio' },
  { name: 'Masterplan', hash: 'desarrollo' },
  { name: 'Conectividad estratégica', hash: 'que-hay-cerca' },
  {
    name: 'Ubicación',
    hash: 'que-hay-cerca',
    open: '[data-entorno-action="location"]',
    note: 'ficha abierta sobre el mapa',
  },
  { name: 'Ventajas estratégicas', hash: 'seguridad' },
  { name: 'Beneficios', hash: 'beneficios' },
  {
    name: 'Bodegas Sells',
    hash: 'lineas',
    note: 'las dos líneas comparten sección',
  },
  { name: 'Bodegas Logistic', hash: 'bodegas' },
  { name: 'Contacto', hash: 'contacto' },
  { name: 'Pie de página', selector: '.site-footer' },
];

/** Margen que se deja alrededor del marco al ajustarlo a la pantalla. */
const STAGE_PADDING = 56;
/** Alto que ocupan la barra, el pie y el rótulo de cada vista. */
const CHROME_HEIGHT = 200;
/** Separación entre vistas en el modo de comparación. */
const VIEW_GAP = 28;
/** Espera antes de accionar el control de una composición interna, en ms. */
const OPEN_DELAY_MS = 900;

const stage = /** @type {HTMLElement} */ (document.querySelector('#escenario'));
const modeSelect = /** @type {HTMLSelectElement} */ (document.querySelector('#modo'));
const sizeSelect = /** @type {HTMLSelectElement} */ (document.querySelector('#tamano'));
const widthInput = /** @type {HTMLInputElement} */ (document.querySelector('#ancho'));
const heightInput = /** @type {HTMLInputElement} */ (document.querySelector('#alto'));
const rotateButton = /** @type {HTMLButtonElement} */ (document.querySelector('#girar'));
const pageSelect = /** @type {HTMLSelectElement} */ (document.querySelector('#pagina'));
const sectionSelect = /** @type {HTMLSelectElement} */ (
  document.querySelector('#seccion')
);
const reloadButton = /** @type {HTMLButtonElement} */ (
  document.querySelector('#recargar')
);
const fitInput = /** @type {HTMLInputElement} */ (document.querySelector('#escalar'));
const scaleOutput = /** @type {HTMLElement} */ (document.querySelector('#escala'));

/** Estado de la herramienta. Una sola vista activa de salida. */
const state = {
  mode: 'single',
  sizeId: 'mobile',
  width: COMPOSITIONS[0].width,
  height: COMPOSITIONS[0].height,
  page: '/',
  target: 0,
};

/**
 * Busca una composición por su identificador.
 * @param {string} id - Identificador de la composición.
 * @returns {Composition} La composición, o la primera de la lista.
 */
function compositionById(id) {
  return COMPOSITIONS.find((item) => item.id === id) ?? COMPOSITIONS[0];
}

/** Llena los desplegables que no cambian. */
function fillSelects() {
  for (const item of COMPOSITIONS) {
    sizeSelect.append(
      new Option(`${item.name} · ${item.width} × ${item.height}`, item.id)
    );
  }
  sizeSelect.append(new Option('Medidas a mano', 'custom'));
  sizeSelect.value = state.sizeId;

  TARGETS.forEach((target, index) => {
    sectionSelect.append(new Option(target.name, String(index)));
  });
}

/**
 * Lleva un marco ya cargado hasta un destino del selector.
 *
 * El sitio usa scroll suave (Lenis), que se queda con `scrollIntoView`. Mover
 * el hash es lo único que el sitio atiende igual con o sin scroll suave; para
 * lo que no tiene identificador se calcula la posición y se usa `scrollTo`.
 *
 * @param {HTMLIFrameElement} frame - Marco de la vista.
 * @param {Target} target - Destino al que ir.
 * @returns {void}
 */
/**
 * Apaga el cursor personalizado y la barra de desplazamiento dentro de un marco.
 *
 * El visor corre en un escritorio con ratón, así que la página que vive dentro
 * del marco ve un puntero fino y enciende su cursor propio, aunque el marco
 * finja un teléfono; la barra del navegador, por su parte, se asoma como una
 * franja clara en el borde derecho. Ninguna de las dos existe en un teléfono:
 * se ocultan solo en el visor, sin tocar la página pública.
 *
 * @param {HTMLIFrameElement} frame - Marco de la vista.
 * @returns {void}
 */
function silenceCustomCursor(frame) {
  const doc = frame.contentDocument;
  if (!doc) return;
  const style = doc.createElement('style');
  style.textContent =
    '.cursor-dot,.cursor-ring{display:none !important}' +
    '.has-custom-cursor,.has-custom-cursor *{cursor:auto !important}' +
    // La barra de desplazamiento del navegador se cuela en el borde derecho
    // del marco como una franja clara. Un teléfono no la tiene: dentro de la
    // vista sobra, y sin ella el ancho que se revisa es el de verdad.
    'html{scrollbar-width:none}html::-webkit-scrollbar{width:0;height:0}';
  doc.head.append(style);
}

function goToTarget(frame, target) {
  const view = frame.contentWindow;
  if (!view) return;

  if (target.hash) {
    // Volver a poner el mismo hash no dispara nada: se limpia antes.
    view.location.hash = '';
    view.location.hash = target.hash;
  } else if (target.selector === ':root') {
    view.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (target.selector) {
    const element = view.document.querySelector(target.selector);
    if (element) {
      const top = element.getBoundingClientRect().top + view.scrollY;
      view.scrollTo({ top, behavior: 'smooth' });
    }
  }

  if (!target.open) return;
  // La composición interna se abre cuando el panel ya está a la vista.
  view.setTimeout(() => {
    const control = view.document.querySelector(target.open ?? '');
    if (control instanceof view.HTMLElement) control.click();
  }, OPEN_DELAY_MS);
}

/**
 * Crea una vista: rótulo, caja y marco con la página real.
 *
 * El marco nace sin `src` y solo se carga cuando entra en pantalla, para no
 * tener varias copias del sitio —con su mapa y su 3D— corriendo a la vez.
 *
 * @param {Composition} composition - Composición de la vista.
 * @param {number} width - Ancho en píxeles CSS.
 * @param {number} height - Alto en píxeles CSS.
 * @returns {HTMLElement} La vista lista para insertar.
 */
function createView(composition, width, height) {
  const view = document.createElement('article');
  view.className = 'vista';

  const label = document.createElement('p');
  label.className = 'vista__rotulo';
  const name = document.createElement('strong');
  name.textContent = composition.name;
  const size = document.createElement('span');
  size.textContent = `${width} × ${height}`;
  label.append(name, size);

  const box = document.createElement('div');
  box.className = 'vista__caja';

  const waiting = document.createElement('p');
  waiting.className = 'vista__espera';
  waiting.textContent = 'Cargando…';

  const frame = document.createElement('iframe');
  frame.className = 'vista__marco';
  frame.width = String(width);
  frame.height = String(height);
  frame.title = `Portofino · ${composition.name}`;
  frame.addEventListener('load', () => {
    waiting.remove();
    silenceCustomCursor(frame);
    const target = TARGETS[state.target];
    if (state.page === '/' && target && (target.hash || target.selector !== ':root')) {
      goToTarget(frame, target);
    }
  });

  box.append(waiting, frame);
  view.append(label, box);
  view.dataset.width = String(width);
  view.dataset.height = String(height);
  return view;
}

/**
 * Aplica la escala a una vista, para que quepa en la pantalla.
 * @param {HTMLElement} view - Vista a escalar.
 * @param {number} scale - Factor de escala.
 * @returns {void}
 */
function applyScale(view, scale) {
  const width = Number(view.dataset.width);
  const height = Number(view.dataset.height);
  const box = /** @type {HTMLElement} */ (view.querySelector('.vista__caja'));
  const frame = /** @type {HTMLElement} */ (view.querySelector('.vista__marco'));
  box.style.width = `${Math.round(width * scale)}px`;
  box.style.height = `${Math.round(height * scale)}px`;
  frame.style.transform = `scale(${scale})`;
}

/**
 * Calcula cuánto hay que reducir las vistas para que quepan todas.
 * @param {Array<{ width: number, height: number }>} sizes - Tamaños pedidos.
 * @returns {number} Factor de escala, nunca mayor que 1.
 */
function fitScale(sizes) {
  if (!fitInput.checked) return 1;
  const totalWidth = sizes.reduce((sum, size) => sum + size.width, 0);
  const gaps = (sizes.length - 1) * VIEW_GAP;
  const available = stage.clientWidth - STAGE_PADDING - gaps;
  const tallest = Math.max(...sizes.map((size) => size.height));
  const room = window.innerHeight - CHROME_HEIGHT;
  return Math.min(1, available / totalWidth, room / tallest);
}

/** Carga los marcos que están a la vista y descarga los que salieron. */
const visibility = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const frame = /** @type {HTMLIFrameElement} */ (
        entry.target.querySelector('.vista__marco')
      );
      if (entry.isIntersecting && !frame.src) {
        frame.src = state.page;
      } else if (!entry.isIntersecting && frame.src) {
        frame.removeAttribute('src');
      }
    }
  },
  { root: stage, rootMargin: '200px' }
);

/** Dibuja el escenario con el modo y las medidas actuales. */
function render() {
  visibility.disconnect();
  stage.replaceChildren();

  const views =
    state.mode === 'compare'
      ? COMPOSITIONS.map((item) => ({
          composition: item,
          width: item.width,
          height: item.height,
        }))
      : [
          {
            composition: compositionById(state.sizeId),
            width: state.width,
            height: state.height,
          },
        ];

  const scale = fitScale(views);
  scaleOutput.textContent = `${Math.round(scale * 100)} %`;

  for (const { composition, width, height } of views) {
    const view = createView(composition, width, height);
    stage.append(view);
    applyScale(view, scale);
    visibility.observe(view);
  }
}

/** Reajusta la escala sin volver a cargar los marcos. */
function rescale() {
  const views = [...stage.querySelectorAll('.vista')].map((view) => ({
    width: Number(/** @type {HTMLElement} */ (view).dataset.width),
    height: Number(/** @type {HTMLElement} */ (view).dataset.height),
  }));
  if (!views.length) return;
  const scale = fitScale(views);
  scaleOutput.textContent = `${Math.round(scale * 100)} %`;
  for (const view of stage.querySelectorAll('.vista')) {
    applyScale(/** @type {HTMLElement} */ (view), scale);
  }
}

/** Muestra u oculta los mandos que solo sirven con una vista. */
function syncControls() {
  for (const group of document.querySelectorAll('[data-only="single"]')) {
    /** @type {HTMLElement} */ (group).hidden = state.mode !== 'single';
  }
  widthInput.value = String(state.width);
  heightInput.value = String(state.height);
}

fillSelects();
syncControls();
render();

modeSelect.addEventListener('change', () => {
  state.mode = modeSelect.value;
  syncControls();
  render();
});

sizeSelect.addEventListener('change', () => {
  if (sizeSelect.value === 'custom') return;
  const composition = compositionById(sizeSelect.value);
  state.sizeId = composition.id;
  state.width = composition.width;
  state.height = composition.height;
  syncControls();
  render();
});

for (const input of [widthInput, heightInput]) {
  input.addEventListener('change', () => {
    state.width = Math.max(240, Number(widthInput.value) || state.width);
    state.height = Math.max(320, Number(heightInput.value) || state.height);
    sizeSelect.value = 'custom';
    syncControls();
    render();
  });
}

rotateButton.addEventListener('click', () => {
  [state.width, state.height] = [state.height, state.width];
  sizeSelect.value = 'custom';
  syncControls();
  render();
});

pageSelect.addEventListener('change', () => {
  state.page = pageSelect.value;
  // La experiencia 3D es una sola pantalla: no tiene secciones que recorrer.
  sectionSelect.disabled = state.page !== '/';
  state.target = 0;
  sectionSelect.value = '0';
  render();
});

sectionSelect.addEventListener('change', () => {
  state.target = Number(sectionSelect.value);
  const target = TARGETS[state.target];
  for (const frame of stage.querySelectorAll('.vista__marco')) {
    const iframe = /** @type {HTMLIFrameElement} */ (frame);
    if (iframe.src) goToTarget(iframe, target);
  }
});

reloadButton.addEventListener('click', render);

fitInput.addEventListener('change', rescale);
window.addEventListener('resize', rescale);
