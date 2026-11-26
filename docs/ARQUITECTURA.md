# Decisiones de arquitectura — Portofino

Resumen de las decisiones técnicas y el porqué de cada una. La fuente de verdad
del alcance es `docs/BRIEF.md`; aquí se explica cómo está construido.

## Principios

1. **Los datos y textos viven solo en `src/data/`.** Metrajes, estados, textos,
   destinos y documentos se editan en un solo lugar y se reflejan en tarjetas,
   fichas, comparador, mapa 3D y recorrido. Deja listo el sitio para ES/EN.
2. **Nunca se inventan datos.** Lo no confirmado se marca con `[POR CONFIRMAR]`
   (constante `TBD`) o `null` y la UI muestra una etiqueta de pendiente, nunca
   un valor supuesto. Por eso el mapa de entorno 3D espera coordenadas reales.
3. **Cada interacción es opcional y aislada.** Vive en su módulo, se enciende o
   apaga desde `src/config/features.js` y se activa dentro de un envoltorio que
   atrapa sus errores (`safeRun` en `main.js`): si una falla, el resto sigue.
4. **Accesibilidad primero.** HTML semántico, foco visible y atrapado en
   diálogos, fondo inerte, navegación por teclado y una versión con
   `prefers-reduced-motion` para todo efecto. La lista de "Qué hay cerca" es la
   fuente de verdad accesible, independiente del mapa.

## Stack y por qué

- **Vite + JS vanilla (módulos ES), multipágina.** El sitio es de secciones; un
  framework añade complejidad sin beneficio. Dos entradas: la portada y
  `/experiencia-3d`, que comparten estilos, datos y la escena 3D.
- **JSDoc + `checkJs` (jsconfig).** Tipado y documentación sin TypeScript. Se
  instaló `@types/three` solo para tipos; el JS interno de gsap no se type-chequea
  (`maxNodeModuleJsDepth: 0`, `skipLibCheck`).
- **GSAP (+ ScrollTrigger, SplitText, Flip, DrawSVG, CustomEase).** Todos sus
  plugins son gratuitos. Las duraciones y curvas salen de `config/motion.js` y se
  registran en GSAP desde `animations/motion-tokens.js`, iguales a las de
  `tokens.css`: una sola fuente de movimiento.
- **Lenis** para scroll suave: mantiene el scroll nativo (no rompe `sticky` ni los
  `pin`) y se sincroniza con el reloj de GSAP. Se desactiva con movimiento reducido.
- **Three.js solo en el 3D**, cargado con `import()` dinámico cuando la sección se
  acerca. Queda en su propio chunk, así la portada carga ligera (el 3D son ~135 KB
  gzip que solo se descargan al necesitarlos).

## Escena 3D compartida (`src/three/site-map-3d/`)

- Módulos separados: `scene` (renderer + entorno), `camera` (perspectiva +
  OrbitControls con límites), `lights`, `models/` e `interactions`.
- **Modelo detrás de una interfaz común** (`ParkModel`): hoy procedural
  (`models/procedural-model.js`); para usar un `.glb` del arquitecto basta cambiar
  `MODEL_SOURCE` en `config.js` (el `GLTFLoader` con DRACO ya está listo en
  `models/gltf-model.js`).
- **Dos usos de la misma escena:** el recorrido guiado por scroll (`journey.js`,
  cámara conducida por ScrollTrigger) en la portada, y el mapa libre (`index.js`,
  OrbitControls) en `/experiencia-3d`.
- **Sincronía con las fichas** por `state/selection-store.js` (store con eventos,
  sin librerías): seleccionar en el 3D abre la ficha y viceversa.
- **Respaldo:** sin WebGL o con movimiento reducido se muestra el plano estático y,
  en el recorrido, las etapas como lista.

## Rendimiento

- La foto de portada es el LCP: se muestra primero; 3D, Lenis y efectos pesados,
  después.
- `ScrollTrigger.refresh()` tras `document.fonts.ready` para que los `pin` midan
  bien una vez cargadas las fuentes.
- En táctil se desactivan cursor, tilt, magnetismo y galería horizontal; el 3D
  limita el `pixelRatio`.

## Pendiente de datos (no de código)

- **Mapa 3D "Qué hay cerca":** coordenadas reales y GeoJSON de calles de OSM
  (ver `src/data/map/README.md`). La sección ya funciona con su lista accesible.
- **Ruta de cámara del recorrido:** valores en `OFFSET_BY_KEY` de `journey.js`,
  a afinar visualmente.
- **Foto de portada e imágenes** (WebP/AVIF, `srcset`): ruta cableada en
  `hero.image`.
- **Contenido en inglés:** la estructura ES/EN está lista en `data/` y la barra.
