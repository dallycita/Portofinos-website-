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
 * Desplazamientos de cámara y objetivo por etapa, como fracción del tamaño del
 * terreno (así la ruta escala con el modelo). `cam` sitúa la cámara respecto al
 * punto de referencia; `tgt` sitúa el punto al que mira.
 */
const OFFSET_BY_KEY = {
  autopista: { cam: [0, 0.18, 0.42], tgt: [0, 0.01, 0] },
  acceso: { cam: [-0.14, 0.12, 0.2], tgt: [0, 0.01, 0] },
  garita: { cam: [-0.08, 0.06, 0.1], tgt: [0, 0.02, 0] },
  patio: { cam: [-0.04, 0.16, 0.18], tgt: [0, 0, 0] },
  via: { cam: [-0.22, 0.09, 0.1], tgt: [0.22, 0.01, 0] },
  bodegas: { cam: [0.22, 0.2, 0.42], tgt: [0, 0.04, 0] },
};

/**
 * Un fotograma clave de la ruta: dónde está la cámara y hacia dónde mira.
 * @typedef {{ position: THREE.Vector3, target: THREE.Vector3 }} CameraKeyframe
 */

/**
 * Construye los fotogramas clave de la cámara para las etapas indicadas.
 * @param {string[]} stageKeys - Claves de etapa en orden.
 * @param {import('./models/procedural-model.js').ParkLandmarks} landmarks - Puntos de referencia.
 * @param {number} groundSize - Tamaño del terreno (escala de los desplazamientos).
 * @returns {CameraKeyframe[]} Fotogramas clave en el mismo orden que las etapas.
 */
function buildKeyframes(stageKeys, landmarks, groundSize) {
  return stageKeys.map((key) => {
    const landmarkName = /** @type {keyof typeof landmarks} */ (
      LANDMARK_BY_KEY[/** @type {keyof typeof LANDMARK_BY_KEY} */ (key)]
    );
    const anchor = landmarks[landmarkName];
    const offset = OFFSET_BY_KEY[/** @type {keyof typeof OFFSET_BY_KEY} */ (key)];
    const position = anchor
      .clone()
      .add(
        new THREE.Vector3(
          offset.cam[0] * groundSize,
          offset.cam[1] * groundSize,
          offset.cam[2] * groundSize
        )
      );
    const target = anchor
      .clone()
      .add(
        new THREE.Vector3(
          offset.tgt[0] * groundSize,
          offset.tgt[1] * groundSize,
          offset.tgt[2] * groundSize
        )
      );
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
  host.append(canvas);

  const width = host.clientWidth || window.innerWidth;
  const height = host.clientHeight || window.innerHeight;
  const palette = getPalette();

  const renderer = createRenderer(canvas, width, height);
  const scene = createScene(renderer, palette.surface);
  const camera = createCamera(width / height);

  const model = await loadParkModel();
  scene.add(model.object);
  addLights(scene, model.groundSize);

  const interactions = setupInteractions({ camera, domElement: canvas, model });

  const keyframes = buildKeyframes(stageKeys, model.landmarks, model.groundSize);
  const lookTarget = keyframes[0].target.clone();
  camera.position.copy(keyframes[0].position);
  camera.lookAt(lookTarget);

  let running = false;
  let frameId = 0;

  /**
   * Un fotograma: la cámara mira al objetivo interpolado y se renderiza.
   * @returns {void}
   */
  function renderFrame() {
    if (!running) {
      return;
    }
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);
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
      scrub: true,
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

  for (let index = 1; index < keyframes.length; index += 1) {
    const frame = keyframes[index];
    timeline
      .to(camera.position, {
        x: frame.position.x,
        y: frame.position.y,
        z: frame.position.z,
      })
      .to(lookTarget, { x: frame.target.x, y: frame.target.y, z: frame.target.z }, '<');
  }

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
