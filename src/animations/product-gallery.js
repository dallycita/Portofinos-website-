// @ts-check

/**
 * product-gallery.js — Galería fotográfica del panorama de cada tipología.
 *
 * Deja cambiar la fotografía del panorama con dos controles circulares, con el
 * teclado o deslizando el dedo, sin tocar nada más de la ficha: el nombre, los
 * metrajes y las especificaciones permanecen fijos. El recorrido es circular y
 * no hay reproducción automática: la foto solo cambia cuando el visitante lo
 * pide. Al pulsar sobre la fotografía se abre completa, con sus proporciones
 * originales y las mismas flechas.
 *
 * @module animations/product-gallery
 */

/** Distancia horizontal mínima (px) para contar un deslizamiento. */
const SWIPE_THRESHOLD = 44;
/** Proporción a partir de la cual el gesto se considera vertical y se ignora. */
const VERTICAL_TOLERANCE = 1;

/**
 * Pide el archivo de una fotografía que todavía no se ha descargado.
 * @param {HTMLImageElement | undefined} photo - Fotografía de la galería.
 * @returns {void}
 */
function loadPhoto(photo) {
  const pending = photo?.dataset.src;
  if (!pending) {
    return;
  }
  photo.src = pending;
  delete photo.dataset.src;
}

/**
 * Pone en pantalla una fotografía y precarga sus vecinas, para que el siguiente
 * paso no espere a la red.
 * @param {HTMLImageElement[]} photos - Fotografías de la galería.
 * @param {number} index - Posición que debe quedar visible.
 * @returns {void}
 */
function showPhoto(photos, index) {
  photos.forEach((photo, position) => {
    const isCurrent = position === index;
    photo.classList.toggle('is-current', isCurrent);
    photo.toggleAttribute('aria-hidden', !isCurrent);
  });
  loadPhoto(photos[index]);
  loadPhoto(photos[(index + 1) % photos.length]);
  loadPhoto(photos[(index - 1 + photos.length) % photos.length]);
}

/**
 * Crea una flecha circular igual a la del panorama.
 * @param {-1 | 1} step - Sentido del recorrido.
 * @param {string} label - Etiqueta accesible.
 * @param {string} blockClass - Bloque BEM al que pertenece.
 * @returns {HTMLButtonElement} Control de navegación.
 */
function createControl(step, label, blockClass) {
  const control = document.createElement('button');
  control.type = 'button';
  control.className = `${blockClass}__control ${blockClass}__control--${
    step === 1 ? 'next' : 'prev'
  }`;
  control.setAttribute('aria-label', label);
  control.dataset.galleryStep = String(step);
  control.innerHTML =
    '<svg viewBox="0 0 24 24" class="product-gallery__arrow" focusable="false" ' +
    'aria-hidden="true">' +
    (step === 1 ? '<path d="M9 5l7 7-7 7"' : '<path d="M15 5l-7 7 7 7"') +
    ' fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return /** @type {HTMLButtonElement} */ (control);
}

/**
 * Construye, una sola vez, la vista ampliada compartida por todas las galerías.
 * @returns {{ open: (photos: HTMLImageElement[], index: number, onMove: (step: number) => void) => void, update: (photo: HTMLImageElement) => void }}
 *   Controlador de la vista ampliada.
 */
function createLightbox() {
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-viewer';
  dialog.innerHTML =
    '<figure class="photo-viewer__figure">' +
    '<img class="photo-viewer__photo" alt="" decoding="async" />' +
    '</figure>';
  const image = /** @type {HTMLImageElement} */ (
    dialog.querySelector('.photo-viewer__photo')
  );

  const close = createControl(1, 'Cerrar la vista ampliada', 'photo-viewer');
  close.className = 'photo-viewer__close';
  close.removeAttribute('data-gallery-step');
  close.innerHTML =
    '<svg viewBox="0 0 24 24" class="product-gallery__arrow" focusable="false" ' +
    'aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" ' +
    'stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  /** @type {(step: number) => void} */
  let move = () => {};
  const prev = createControl(-1, 'Ver la fotografía anterior', 'photo-viewer');
  const next = createControl(1, 'Ver la siguiente fotografía', 'photo-viewer');
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  close.addEventListener('click', () => dialog.close());
  dialog.append(prev, next, close);
  document.body.append(dialog);

  // Pulsar fuera de la fotografía cierra, como en cualquier visor.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    }
  });

  /**
   * Muestra en el visor la toma completa correspondiente a una fotografía.
   * @param {HTMLImageElement} photo - Fotografía del panorama.
   * @returns {void}
   */
  const update = (photo) => {
    // Solo con el visor abierto: así la toma en alta resolución no se descarga
    // por el simple hecho de pasar fotografías en el panorama.
    if (!dialog.open) {
      return;
    }
    const { full, fullWidth, fullHeight } = photo.dataset;
    image.src = full ?? photo.currentSrc ?? photo.src;
    image.alt = photo.alt;
    image.width = Number(fullWidth ?? photo.width);
    image.height = Number(fullHeight ?? photo.height);
  };

  return {
    update,
    /**
     * Abre el visor sobre una fotografía concreta.
     * @param {HTMLImageElement[]} photos - Fotografías de la galería.
     * @param {number} index - Posición abierta.
     * @param {(step: number) => void} onMove - Cómo recorrer la galería.
     * @returns {void}
     */
    open(photos, index, onMove) {
      move = onMove;
      dialog.showModal();
      update(photos[index]);
    },
  };
}

/**
 * Visor compartido, creado la primera vez que hace falta.
 * @type {ReturnType<typeof createLightbox> | null}
 */
let lightbox = null;

/**
 * Activa una galería concreta: controles, teclado, deslizamiento y ampliación.
 * @param {HTMLElement} gallery - Marco del panorama con sus fotografías.
 * @returns {void}
 */
function setupGallery(gallery) {
  const photos = /** @type {HTMLImageElement[]} */ ([
    ...gallery.querySelectorAll('.product-card__photo'),
  ]);
  const controls = /** @type {HTMLButtonElement[]} */ ([
    ...gallery.querySelectorAll('[data-gallery-step]'),
  ]);
  if (photos.length < 2 || controls.length === 0) {
    return;
  }

  if (!lightbox) {
    lightbox = createLightbox();
  }
  const viewer = lightbox;
  let current = 0;
  /**
   * Avanza o retrocede por el recorrido, que es circular.
   * @param {number} step - Pasos a mover (negativos hacia atrás).
   * @returns {void}
   */
  const move = (step) => {
    current = (current + step + photos.length) % photos.length;
    showPhoto(photos, current);
    viewer.update(photos[current]);
  };

  // La respuesta es inmediata: cada pulsación mueve, sin esperar a la anterior.
  controls.forEach((control) => {
    control.addEventListener('click', () => move(Number(control.dataset.galleryStep)));
  });

  gallery.querySelector('[data-gallery-zoom]')?.addEventListener('click', () => {
    viewer.open(photos, current, move);
  });

  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    }
  });

  // Deslizamiento táctil: solo cuenta si el gesto es claramente horizontal, para
  // no robarle el desplazamiento vertical a la página.
  let startX = 0;
  let startY = 0;
  gallery.addEventListener(
    'touchstart',
    (event) => {
      startX = event.changedTouches[0].clientX;
      startY = event.changedTouches[0].clientY;
    },
    { passive: true }
  );
  gallery.addEventListener(
    'touchend',
    (event) => {
      const deltaX = event.changedTouches[0].clientX - startX;
      const deltaY = event.changedTouches[0].clientY - startY;
      if (
        Math.abs(deltaX) > SWIPE_THRESHOLD &&
        Math.abs(deltaX) > Math.abs(deltaY) * VERTICAL_TOLERANCE
      ) {
        move(deltaX < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // Las vecinas de la primera se adelantan en cuanto el panorama se acerca.
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        showPhoto(photos, current);
        observer.disconnect();
      }
    },
    { rootMargin: '200px' }
  );
  observer.observe(gallery);
}

/**
 * Activa la galería de todos los panoramas que tengan más de una fotografía.
 * @returns {void}
 * @example
 * setupProductGallery();
 */
export function setupProductGallery() {
  document.querySelectorAll('[data-gallery]').forEach((gallery) => {
    setupGallery(/** @type {HTMLElement} */ (gallery));
  });
}
