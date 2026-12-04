// @ts-check

/**
 * index.js — Mapa 3D de entorno "Qué hay cerca".
 *
 * Dibuja un mapa esquemático en perspectiva con los destinos en su dirección y
 * distancia reales respecto al parque (coordenadas de `data/nearby-places.js`):
 * Portofino como volumen verde con aristas champán, carreteras como líneas finas
 * y pines con etiqueta HTML. Seleccionar un destino lo resalta, resalta su ruta y
 * desplaza la cámara para encuadrar el parque y el destino. La interacción es
 * solo hover y clic sobre pines (la exploración libre vive en /experiencia-3d).
 * Los destinos muy lejanos se fijan en el borde, en su dirección real.
 *
 * @module three/nearby-map
 */

import * as THREE from 'three';
import { gsap } from 'gsap';
import {
  CSS2DRenderer,
  CSS2DObject,
} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { createRenderer } from '../site-map-3d/scene.js';
import { getPalette } from '../site-map-3d/config.js';
import { nearbyPlaces, parkLocation } from '../../data/nearby-places.js';
import { projectToLocalMeters } from './projection.js';

/** Escala de la escena: 1 metro real = 0.02 unidades (1 km = 20 unidades). */
const SCENE_SCALE = 0.02;
/** Radio máximo en escena; los destinos más lejanos se fijan aquí (en su dirección). */
const MAX_RADIUS = 220;

/**
 * Proyecta un destino a unidades de escena respecto al parque, fijándolo al
 * borde si queda demasiado lejos.
 * @param {import('../../data/nearby-places.js').GeoPoint} coordinates - Coordenadas.
 * @returns {{ position: THREE.Vector3, offMap: boolean }} Posición y si está fuera de rango.
 */
function placeToScene(coordinates) {
  const meters = projectToLocalMeters(coordinates, parkLocation);
  let x = meters.x * SCENE_SCALE;
  let z = meters.z * SCENE_SCALE;
  const radius = Math.hypot(x, z);
  const offMap = radius > MAX_RADIUS;
  if (offMap && radius > 0) {
    const factor = MAX_RADIUS / radius;
    x *= factor;
    z *= factor;
  }
  return { position: new THREE.Vector3(x, 0, z), offMap };
}

/**
 * Crea una etiqueta HTML (CSS2D) para un punto del mapa.
 * @param {string} text - Texto de la etiqueta.
 * @param {string} modifier - Clase modificadora BEM (p. ej. 'park', 'place').
 * @returns {CSS2DObject} Objeto de etiqueta.
 */
function createLabel(text, modifier) {
  const element = document.createElement('div');
  element.className = `nearby-map__label nearby-map__label--${modifier}`;
  element.textContent = text;
  return new CSS2DObject(element);
}

/**
 * Controlador del mapa de entorno.
 * @typedef {object} NearbyMapController
 * @property {(id: string) => void} selectPlace - Resalta un destino y encuadra la cámara.
 * @property {() => void} dispose - Libera recursos y desmonta el mapa.
 */

/**
 * Monta el mapa 3D de entorno dentro de un host.
 * @param {object} params - Dependencias.
 * @param {HTMLElement} params.host - Contenedor con dimensiones propias.
 * @param {(id: string) => void} params.onSelect - Se llama al seleccionar un destino en el mapa.
 * @returns {Promise<NearbyMapController>} Controlador del mapa.
 */
export async function createNearbyMap({ host, onSelect }) {
  const palette = getPalette();
  const width = host.clientWidth || 640;
  const height = host.clientHeight || 480;

  const canvas = document.createElement('canvas');
  canvas.className = 'nearby-map__canvas';
  host.append(canvas);

  const renderer = createRenderer(canvas, width, height);
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.className = 'nearby-map__labels';
  host.append(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.surface);

  const camera = new THREE.PerspectiveCamera(42, width / height, 1, 4000);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8ded9, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(120, 260, 160);
  scene.add(sun);

  // Suelo con una cuadrícula fina para dar lectura de mapa.
  const grid = new THREE.GridHelper(900, 60, palette.silver, palette.silver);
  /** @type {THREE.Material} */ (grid.material).opacity = 0.5;
  /** @type {THREE.Material} */ (grid.material).transparent = true;
  scene.add(grid);

  /** @type {Array<{ id: string, head: THREE.Mesh, pin: THREE.Group, route: THREE.Line, position: THREE.Vector3 }>} */
  const markers = [];
  /** @type {THREE.Mesh[]} */
  const pickTargets = [];

  const champagne = new THREE.Color(palette.champagne);
  const green = new THREE.Color(palette.green);

  // --- Portofino: cuatro bloques extruidos con aristas champán + pin ---
  const parkGroup = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(6, 6, 13),
      new THREE.MeshStandardMaterial({ color: palette.green, roughness: 0.6 })
    );
    box.position.set((i - 1.5) * 7.5, 3, 0);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(box.geometry),
      new THREE.LineBasicMaterial({ color: palette.champagne })
    );
    box.add(edges);
    parkGroup.add(box);
  }
  const parkLabel = createLabel('Portofino', 'park');
  parkLabel.position.set(0, 16, 0);
  parkGroup.add(parkLabel);
  scene.add(parkGroup);

  /**
   * Crea el pin de un destino (tallo + cabeza) con su etiqueta.
   * @param {import('../../data/nearby-places.js').NearbyPlace} place - Destino.
   * @param {THREE.Vector3} position - Posición en escena.
   * @returns {{ pin: THREE.Group, head: THREE.Mesh, route: THREE.Line }} Elementos del pin.
   */
  function createPin(place, position) {
    const pin = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 15, 8),
      new THREE.MeshStandardMaterial({ color: palette.champagne })
    );
    stem.position.y = 7.5;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(4, 20, 20),
      new THREE.MeshStandardMaterial({ color: palette.champagne, roughness: 0.4 })
    );
    head.position.y = 16;
    head.userData.placeId = place.id;
    pin.add(stem, head);

    const label = createLabel(place.name, 'place');
    label.position.set(0, 24, 0);
    pin.add(label);

    pin.position.copy(position);
    scene.add(pin);

    // Ruta recta parque → destino (línea fina; la activa se resalta).
    const route = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.2, 0),
        position.clone().setY(0.2),
      ]),
      new THREE.LineBasicMaterial({ color: palette.silver })
    );
    scene.add(route);

    return { pin, head, route };
  }

  for (const place of nearbyPlaces) {
    const { position } = placeToScene(place.coordinates);
    const { pin, head, route } = createPin(place, position);
    markers.push({ id: place.id, head, pin, route, position });
    pickTargets.push(head);
  }

  // --- Interacción: hover y clic sobre pines ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let activeId = /** @type {string | null} */ (null);

  /**
   * Aplica el aspecto (champán / verde) a cada pin y ruta según el activo.
   * @returns {void}
   */
  function refresh() {
    for (const marker of markers) {
      const isActive = marker.id === activeId;
      const headMaterial = /** @type {THREE.MeshStandardMaterial} */ (
        /** @type {THREE.Mesh} */ (marker.head).material
      );
      headMaterial.color.copy(isActive ? green : champagne);
      marker.head.scale.setScalar(isActive ? 1.4 : 1);
      const routeMaterial = /** @type {THREE.LineBasicMaterial} */ (
        marker.route.material
      );
      routeMaterial.color.copy(isActive ? green : new THREE.Color(palette.silver));
    }
  }

  /**
   * Encuadra la cámara para ver el parque y una posición destino.
   * @param {THREE.Vector3} target - Posición del destino.
   * @returns {void}
   */
  function frame(target) {
    const mid = new THREE.Vector3()
      .addVectors(target, new THREE.Vector3())
      .multiplyScalar(0.5);
    const spread = Math.max(target.length(), 60);
    const distance = spread * 1.9 + 60;
    gsap.to(camera.position, {
      x: mid.x,
      y: distance * 0.72,
      z: mid.z + distance,
      duration: 0.9,
      ease: 'power3.inOut',
      onUpdate: () => camera.lookAt(mid),
    });
    gsap.to(controlsTarget, {
      x: mid.x,
      y: 0,
      z: mid.z,
      duration: 0.9,
      ease: 'power3.inOut',
    });
  }

  const controlsTarget = new THREE.Vector3(0, 0, 0);

  /**
   * Encuadra la cámara para ver todos los destinos y el parque.
   * @returns {void}
   */
  function fitAll() {
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.z) * 0.5 + 50;
    camera.position.set(center.x, radius * 1.5, center.z + radius * 1.4);
    camera.lookAt(center);
    controlsTarget.copy(center);
  }

  /**
   * Selecciona un destino: lo resalta y (opcional) encuadra la cámara.
   * @param {string} id - Id del destino.
   * @param {boolean} [moveCamera] - Si debe mover la cámara al destino.
   * @returns {void}
   */
  function selectPlace(id, moveCamera = true) {
    const marker = markers.find((item) => item.id === id);
    if (!marker) {
      return;
    }
    activeId = id;
    refresh();
    if (moveCamera) {
      frame(marker.position);
    }
  }

  /**
   * Calcula el pin bajo el puntero, si hay alguno.
   * @param {PointerEvent} event - Evento de puntero.
   * @returns {string | null} Id del destino, o `null`.
   */
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickTargets, false)[0];
    return hit ? /** @type {string} */ (hit.object.userData.placeId) : null;
  }

  /** @param {PointerEvent} event */
  function onMove(event) {
    canvas.style.cursor = pick(event) ? 'pointer' : 'default';
  }
  /** @param {PointerEvent} event */
  function onClick(event) {
    const id = pick(event);
    if (id) {
      selectPlace(id);
      onSelect(id);
    }
  }
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('click', onClick);

  // Vista inicial: encuadra todos los destinos; el primero queda resaltado.
  fitAll();
  selectPlace(nearbyPlaces[0].id, false);

  let running = true;
  let frameId = 0;
  function loop() {
    if (!running) {
      return;
    }
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    frameId = requestAnimationFrame(loop);
  }
  loop();

  const resizeObserver = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w === 0 || h === 0) {
      return;
    }
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  resizeObserver.observe(host);

  return {
    selectPlace,
    dispose() {
      running = false;
      cancelAnimationFrame(frameId);
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controlsTarget);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      scene.traverse((node) => {
        if (
          node instanceof THREE.Mesh ||
          node instanceof THREE.LineSegments ||
          node instanceof THREE.Line
        ) {
          node.geometry.dispose();
          const material = node.material;
          if (Array.isArray(material)) {
            material.forEach((item) => item.dispose());
          } else {
            material.dispose();
          }
        }
      });
      renderer.dispose();
      canvas.remove();
      labelRenderer.domElement.remove();
    },
  };
}
