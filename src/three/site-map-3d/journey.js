// @ts-check

/**
 * journey.js — Recorrido 3D guiado por scroll: "De la autopista a su andén".
 *
 * Reutiliza los bloques de la escena (renderer, escena, cámara, luces y modelo
 * procedural) y conduce la cámara con ScrollTrigger a lo largo de una ruta por
 * etapas: autopista → acceso → garita → patio → vía interna → bodegas. La cámara
 * no se controla con el mouse (eso vive en el mapa libre de `/experiencia-3d`),
 * pero el hover resalta la bodega y el clic abre su ficha. Avisa qué etapa está
 * activa para que la sección muestre su texto.
 *
 * @module three/site-map-3d/journey
 */

import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createRenderer, createScene } from './scene.js';
import { createCamera } from './camera.js';
import { addLights } from './lights.js';
import { loadParkModel } from './models/index.js';
import { setupInteractions } from './interactions.js';
import { getPalette } from './config.js';

gsap.registerPlugin(ScrollTrigger);

/** Qué punto de referencia del modelo ancla cada etapa del recorrido. */
const LANDMARK_BY_KEY = {
  autopista: 'highway',
  acceso: 'access',
  garita: 'gate',
  patio: 'patio',
  via: 'road',
  bodegas: 'warehouses',
};

/**
 * Desplazamientos de cámara y objetivo por etapa, **en metros** respecto al
 * punto de referencia. El modelo reproduce la planta de conjunto a escala real,
 * así que encuadrar en metros es más predecible que en fracciones del terreno:
 * `cam` sitúa la cámara y `tgt` el punto al que mira.
 */
const OFFSET_BY_KEY = {
  autopista: { cam: [58, 42, 62], tgt: [-45, 8, 0] },
  acceso: { cam: [26, 15, 30], tgt: [-22, 7, 0] },
  garita: { cam: [17, 9, 15], tgt: [-7, 6, 2] },
  patio: { cam: [28, 24, 36], tgt: [-12, 5, -8] },
  via: { cam: [44, 12, 7], tgt: [-55, 8, -6] },
  bodegas: { cam: [40, 36, 66], tgt: [0, 6, -12] },
};

/**
 * Tensión de las curvas del recorrido. Baja a propósito: redondea las esquinas
 * entre etapas sin que la cámara se salga del encuadre al pasar por ellas.
 */
const CURVE_TENSION = 0.3;

/** Duración del fundido con que entra el lienzo, en segundos. */
const FADE_IN_DURATION = 0.9;

/**
 * Un fotograma clave de la ruta: dónde está la cámara y hacia dónde mira.
 * @typedef {{ position: THREE.Vector3, target: THREE.Vector3 }} CameraKeyframe
 */

/**
 * Construye los fotogramas clave de la cámara para las etapas indicadas.
 * @param {string[]} stageKeys - Claves de etapa en orden.
 * @param {import('./models/procedural-model.js').ParkLandmarks} landmarks - Puntos de referencia.
 * @returns {CameraKeyframe[]} Fotogramas clave en el mismo orden que las etapas.
 */
function buildKeyframes(stageKeys, landmarks) {
  return stageKeys.map((key) => {
    const landmarkName = /** @type {keyof typeof landmarks} */ (
      LANDMARK_BY_KEY[/** @type {keyof typeof LANDMARK_BY_KEY} */ (key)]
    );
    const anchor = landmarks[landmarkName];
    const offset = OFFSET_BY_KEY[/** @type {keyof typeof OFFSET_BY_KEY} */ (key)];
    const position = anchor
      .clone()
      .add(new THREE.Vector3(offset.cam[0], offset.cam[1], offset.cam[2]));
    const target = anchor
      .clone()
      .add(new THREE.Vector3(offset.tgt[0], offset.tgt[1], offset.tgt[2]));
    return { position, target };
  });
}

/**
 * Controlador del recorrido.
 * @typedef {object} JourneyController
 * @property {() => void} dispose - Libera recursos, el canvas y el ScrollTrigger.
 */

/**
 * Monta el recorrido 3D guiado por scroll.
 * @param {object} params - Dependencias.
 * @param {HTMLElement} params.host - Contenedor del lienzo (ocupa la pantalla).
 * @param {HTMLElement} params.trigger - Sección que dispara el scroll.
 * @param {HTMLElement} params.pinTarget - Elemento que se fija (pin) durante el recorrido.
 * @param {string[]} params.stageKeys - Claves de las etapas, en orden.
 * @param {(index: number) => void} params.onActiveChange - Aviso de etapa activa.
 * @returns {Promise<JourneyController>} Controlador del recorrido.
 */
export async function createScrollJourney({
  host,
  trigger,
  pinTarget,
  stageKeys,
  onActiveChange,
}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'map-3d__canvas-el';
  // Entra fundido: el primer fotograma listo es lo que revela la escena, no la
  // carga del módulo. Así el mapa no aparece de golpe a medio terreno.
  canvas.style.opacity = '0';
  host.append(canvas);

  const width = host.clientWidth || window.innerWidth;
  const height = host.clientHeight || window.innerHeight;
  const palette = getPalette();

  const renderer = createRenderer(canvas, width, height);
  const scene = createScene(renderer, palette.surface);
  const camera = createCamera(width / height);

  const model = await loadParkModel();
  scene.add(model.object);
  addLights(scene, model.lighting);

  const interactions = setupInteractions({ camera, domElement: canvas, model });

  const keyframes = buildKeyframes(stageKeys, model.landmarks);

  // El recorrido es una curva continua por los fotogramas clave, no una serie de
  // tramos rectos: así la cámara no da un tirón de dirección en cada etapa.
  // `getPointAt` recorre la curva a velocidad constante, aunque las etapas estén
  // a distancias muy distintas entre sí.
  const cameraPath = new THREE.CatmullRomCurve3(
    keyframes.map((frame) => frame.position),
    false,
    'catmullrom',
    CURVE_TENSION
  );
  const lookPath = new THREE.CatmullRomCurve3(
    keyframes.map((frame) => frame.target),
    false,
    'catmullrom',
    CURVE_TENSION
  );

  /** Avance por el recorrido, de 0 a 1. Lo mueve el scroll. */
  const journey = { progress: 0 };
  const lookTarget = keyframes[0].target.clone();
  camera.position.copy(keyframes[0].position);
  camera.lookAt(lookTarget);

  let running = false;
  let frameId = 0;
  let revealed = false;

  /**
   * Revela el lienzo en cuanto hay un primer fotograma dibujado.
   * @returns {void}
   */
  function revealCanvas() {
    if (revealed) {
      return;
    }
    revealed = true;
    gsap.to(canvas, { opacity: 1, duration: FADE_IN_DURATION, ease: 'power2.out' });
  }

  /**
   * Un fotograma: la cámara mira al objetivo interpolado y se renderiza.
   * @returns {void}
   */
  function renderFrame() {
    if (!running) {
      return;
    }
    cameraPath.getPointAt(journey.progress, camera.position);
    lookPath.getPointAt(journey.progress, lookTarget);
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);
    revealCanvas();
    frameId = requestAnimationFrame(renderFrame);
  }

  /**
   * Arranca el bucle de render.
   * @returns {void}
   */
  function start() {
    if (!running) {
      running = true;
      frameId = requestAnimationFrame(renderFrame);
    }
  }

  /**
   * Detiene el bucle de render.
   * @returns {void}
   */
  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
  }

  // Línea de tiempo de la cámara, enganchada al scroll (scrub).
  let activeIndex = 0;
  const timeline = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger,
      start: 'top top',
      end: `+=${(stageKeys.length - 1) * 100}%`,
      // Un segundo de inercia: el recorrido sigue al scroll sin pegarse a cada
      // salto de la rueda, que es lo que lo hacía ver a tirones.
      scrub: 1,
      pin: pinTarget,
      invalidateOnRefresh: true,
      onToggle: (self) => (self.isActive ? start() : stop()),
      onUpdate: (self) => {
        const index = Math.min(
          stageKeys.length - 1,
          Math.floor(self.progress * stageKeys.length)
        );
        if (index !== activeIndex) {
          activeIndex = index;
          onActiveChange(index);
        }
      },
    },
  });

  timeline.to(journey, { progress: 1 });

  onActiveChange(0);

  const resizeObserver = new ResizeObserver(() => {
    const nextWidth = host.clientWidth;
    const nextHeight = host.clientHeight;
    if (nextWidth === 0 || nextHeight === 0) {
      return;
    }
    renderer.setSize(nextWidth, nextHeight, false);
    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
  });
  resizeObserver.observe(host);

  return {
    dispose() {
      stop();
      timeline.scrollTrigger?.kill();
      timeline.kill();
      resizeObserver.disconnect();
      interactions.dispose();
      model.dispose();
      const environment = scene.environment;
      if (environment instanceof THREE.Texture) {
        environment.dispose();
      }
      renderer.dispose();
      canvas.remove();
    },
  };
}
