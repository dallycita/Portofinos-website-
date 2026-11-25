# Brief para Claude Code — Sitio web Parque Industrial Portofino

Lee este documento completo antes de escribir código. Es la fuente de verdad del proyecto. Guárdalo en `docs/BRIEF.md` y crea un `CLAUDE.md` en la raíz con un resumen de las convenciones de las secciones 6 y 6.1 (código y commits), para que las próximas sesiones las respeten sin releer todo.

## 1. Contexto

Portofino es un parque industrial de bodegas en Salcajá, Quetzaltenango, Guatemala, con acceso directo a la Autopista Los Altos (salidas hacia Quetzaltenango y hacia Cuatro Caminos). Cliente objetivo: empresas grandes y multinacionales que buscan bodega.

El sitio debe transmitir, en este orden: **seguridad, confianza, profesionalismo, detalle y un toque de elegancia sobria**. No es un sitio de lujo ni un sitio "creativo": es corporativo premium. Toda interacción debe servir para entender mejor el parque, nunca para lucirse.

Argumentos principales: conectividad (acceso directo a autopista) y seguridad (garita con control de acceso, patio de maniobras, vía interna de doble sentido, muro perimetral).

## 2. Identidad visual — FIJA, no se cambia

### Paleta (definir como variables CSS en `src/styles/tokens.css` y usar SOLO estas)

| Token                | Hex     | Uso                                                           |
| -------------------- | ------- | ------------------------------------------------------------- |
| `--color-green`      | #103D2F | Principal: titulares, panel de portada, bloques protagonistas |
| `--color-green-deep` | #09291F | Menú, pie de página, profundidad                              |
| `--color-silver`     | #C2C7C5 | Secundario: banda de cifras, bloques metálicos                |
| `--color-champagne`  | #C8B08A | Líneas finas, etiquetas sobre verde, detalles                 |
| `--color-amber`      | #D4A23C | SOLO acciones: botones, estado "Disponible"                   |
| `--color-amber-ink`  | #2B2006 | Texto sobre ámbar                                             |
| `--color-surface`    | #F4F6F5 | Fondo claro de secciones                                      |
| `--color-line`       | #DFE5E2 | Bordes y separadores                                          |
| `--color-ink`        | #262D2A | Texto principal                                               |
| `--color-ink-soft`   | #4A524F | Texto secundario                                              |

Reglas de contraste (ya verificadas, respétalas):

- Ámbar NUNCA como color de texto sobre fondo claro; solo como relleno de botón con `--color-amber-ink`.
- Champán como texto solo sobre verde; sobre fondo claro las etiquetas van en verde y la línea decorativa en champán.
- Blanco nunca sobre plata; sobre plata el texto va en verde.
- Gradientes: solo entre `--color-green` y `--color-green-deep`. Nunca un velo verde encima de fotos (se mezcla con el cielo azul y ensucia el color). Las fotos se muestran a color real.

### Tipografía (Google Fonts)

- **Nunito Sans**: voz de la marca. Titulares 800, textos 400, etiquetas en mayúsculas espaciadas 600, botones 700.
- **Fira Sans** (300) y **Fira Sans Condensed** (500): SOLO para datos (metrajes, números de bodega, cifras, etiquetas técnicas). Nunca mezclar Fira en párrafos.
- Cifras con `font-variant-numeric: tabular-nums`.

### Distribución aprobada de la primera pantalla

Menú en verde profundo → foto de portada a color real a pantalla completa (`object-fit: cover`) con un panel verde sólido superpuesto (línea superior champán, etiqueta, titular, texto, botón ámbar + botón con borde champán) → banda de cifras en plata → contenido claro. En el resto del sitio alterna verde / plata / claro / blanco: el verde aparece en 3 momentos fuertes (portada, mapa 3D, pie), nunca como fondo de todas las secciones. La distribución del resto puede ajustarse; la paleta no.

## 3. Estructura propuesta (puede ajustarse)

Página principal: Barra superior (menú, ES/EN, Agendar visita) · Portada · Cifras clave · Frase de marca · **01 Ubicación y conectividad** (recorrido 3D por scroll + "Qué hay cerca") · **02 Seguridad y operación** · **03 Bodegas** (galería horizontal + fichas) · **04 Experiencia 3D** (avance que lleva a `/experiencia-3d`) · Ideal para · Respaldo (fase existente en operación) · Documentos y condiciones · **05 Visita** (formulario, WhatsApp, ubicación) · Pie (datos y aviso legal).

Página `/experiencia-3d`: mapa 3D a pantalla completa con selección de bodegas, ficha lateral y botón de agendar visita.

### Datos confirmados

- Fase 2: 4 bodegas, total 4,960.50 m².
- Bodega 01: 1,146.50 m² · Bodega 02: 1,146.50 m² · Bodega 03: 1,146.50 m² (DISPONIBLE) · Bodega 04: 1,521.00 m².
- Infraestructura: garita con control de acceso, acceso vehicular de ingreso y salida por Autopista Los Altos, patio de maniobras, vía interna doble sentido, parqueo de clientes.
- Aviso legal obligatorio junto a metrajes y en el pie: "Imágenes ilustrativas. Áreas sujetas a planos finales."

### Datos que NO existen todavía

NUNCA inventes datos. Todo dato faltante va como marcador `[POR CONFIRMAR]` dentro del archivo de datos (sección 5), nunca escrito directamente en el HTML: tiempos de traslado, altura libre, andenes, rampa, resistencia del piso, energía, estado de bodegas 01/02/04, teléfono, WhatsApp, correo, coordenadas, desarrollador.

## 4. Decisiones técnicas (y por qué)

- **Vite + JavaScript vanilla (módulos ES)**. Sin React ni frameworks. Configúralo como multipágina (`index.html` y `experiencia-3d/index.html`), compartiendo estilos, datos y la escena 3D.
- **JSDoc + `// @ts-check` + `jsconfig.json` con `checkJs`**.
- **Three.js (WebGL) SOLO en el mapa 3D**, cargado con `import()` dinámico (IntersectionObserver).
  - Modelo **procedural simplificado** del parque (4 bodegas con techo a dos aguas, patio, vía, garita, autopista) a escala aproximada según áreas.
  - `GLTFLoader` (con DRACO) detrás de una interfaz común, para sustituir por un `.glb` cambiando una línea.
  - Iluminación: `DirectionalLight` con sombras suaves + `RoomEnvironment`. Materiales `MeshStandardMaterial`. Sin postproceso pesado.
  - `OrbitControls` con límites; hover resalta, clic abre ficha. Estado: ámbar = disponible, plata = ocupada/por confirmar, verde con borde champán = seleccionada.
  - Sin WebGL o con movimiento reducido: plano estático como alternativa.
- **GSAP + ScrollTrigger** para transiciones y el giro de cámara del mapa 3D.
- **Plano SVG que se dibuja al hacer scroll** (DrawSVG) en conectividad: gesto de "detalle".
- **vanilla-tilt.js** en tarjetas: inclinación sutil (máx. 4°), solo con mouse; desactivado en táctil y con `prefers-reduced-motion`.
- **Imágenes**: portada `object-fit: cover` + Ken Burns sutil (máx. 1.06). `loading="lazy"`, `srcset`, WebP/AVIF. Un solo gesto por imagen.
- **Curvas de movimiento propias** como tokens CSS y reutilizadas en GSAP desde un solo archivo. Todo respeta `prefers-reduced-motion`.
- **Fichas interactivas**: tarjeta → panel lateral con metraje, especificaciones, ubicación, estado y botón. Comparador de hasta 3. Mapa 3D y fichas sincronizados vía estado compartido con eventos (sin librerías).
- **Descartado**: fotos analógicas de empaques, efectos en todas las imágenes, sonido, cursores llamativos o efectos que tapen el contenido.

## 4.1 Nivel de interacción: referencia Awwwards (Sites of the Day)

El sitio debe sentirse al nivel de un Site of the Day de Awwwards, sin perder la seriedad corporativa. Cada interacción: fluida, rápida, opcional y entendible. Si un efecto estorba para leer o para encontrar una bodega, se quita.

Dependencias: `three`, `gsap` (todos sus plugins gratuitos: ScrollTrigger, SplitText, Flip, DrawSVG), `lenis`, `vanilla-tilt`. Nada más sin justificarlo.

Interacciones (en orden de prioridad):

1. **Scroll suave con Lenis**, ligero, integrado con ScrollTrigger (no ScrollSmoother: mantiene scroll nativo y no rompe `sticky`). Se desactiva con `prefers-reduced-motion`.
2. **Recorrido 3D guiado por scroll — "De la autopista a su andén"**: sección fijada donde la cámara avanza: Autopista → acceso → garita → patio → vía interna → bodegas. Texto breve por etapa. Pieza protagonista.
3. **Mapa 3D interactivo**: la MISMA escena del recorrido, en modo libre. Se carga con `import()` al acercarse, tras mostrar la portada.
4. **Transiciones de tono entre secciones**: fondo interpolado (verde profundo → verde → plata → claro) con ScrollTrigger.
5. **Titulares con SplitText**: líneas suben desde una máscara. Solo titulares, nunca párrafos.
6. **Bodegas en galería horizontal fijada**: 4 tarjetas avanzan en horizontal. Tarjeta → panel con GSAP Flip. En móvil, lista vertical.
7. **Cifras con contador animado** (Fira Sans) en la banda plata.
8. **Plano SVG que se dibuja** con DrawSVG + **preloader breve** (contorno en champán + contador 0–100, máx. 1.5 s, solo primera visita de sesión, nunca bloquea).
9. **Cursor personalizado sutil** (solo `pointer: fine`): punto + anillo champán que crece sobre interactivos; "Ver ficha" sobre bodegas, "Arrastrar" sobre el mapa. Cursor del sistema visible en formularios.
10. **Botones magnéticos** en CTAs ámbar (máx. 6 px) y relleno animado al hover.
11. **"Ideal para" como lista tipográfica grande**: al hover, imagen/ícono flotante que sigue al cursor.
12. **Menú inteligente**: se oculta al bajar, reaparece al subir, y pasa de verde profundo sólido a translúcido con desenfoque.

## 4.2 Referencia principal: belgradearbor.rs/en

Adaptar su lógica, NO copiar diseño, textos ni recursos:

- **Narrativa por capítulos numerados (01–05)** con **indicador de progreso** (porcentaje o línea fina champán) que avanza con el scroll. Capítulos: 01 Ubicación y conectividad · 02 Seguridad · 03 Bodegas · 04 Experiencia 3D · 05 Visita.
- **Grandes frases tipográficas** entre secciones (Nunito Sans 800, muy grandes, SplitText), alternando con imágenes a pantalla completa.
- **Botón "Agendar visita" siempre visible** en la barra superior.
- **Menú a pantalla completa** al abrir "Menú": fondo verde profundo, enlaces grandes numerados, transición con máscara.
- **Selector de idioma ES / EN** en la barra (contenido inglés después; deja la estructura lista desde `src/data/`).
- **"Qué hay cerca"**: mapa 3D de entorno (sección 4.3).
- **Página propia de Experiencia 3D** (`/experiencia-3d`) con el mapa a pantalla completa, enlazada varias veces ("Explorar en 3D"). En la portada queda el recorrido guiado por scroll; la exploración libre vive en esta página.
- **Sección de documentos y condiciones**: ficha técnica PDF por bodega y documentos del proyecto cuando existan.
- **Motivo gráfico propio**: las líneas del plano y de la ruta (trazos finos champán que se dibujan con el scroll y conectan secciones). Con moderación.
- **Aviso legal** en el pie.

## 4.3 Mapa 3D de entorno — "Qué hay cerca" (capítulo 01)

Sección a pantalla completa, dos columnas:

**Columna izquierda — lista de destinos**

- Etiqueta `QUÉ HAY CERCA` (Nunito Sans 600, mayúsculas espaciadas).
- Destinos en tipografía muy grande (Nunito Sans 300, ~64 px). Activo en `--color-green` con línea vertical champán; inactivos en `--color-ink-soft` con opacidad reducida.
- Debajo, tras una línea fina, el detalle del activo: nombre en mayúsculas, tiempos con íconos de línea (camión y auto) en Fira Sans, descripción 2–3 líneas.
- Clic, teclado (flechas) y, en escritorio, avanza con el scroll mientras la sección está fijada.

**Columna derecha — mapa 3D (Three.js, bajo demanda)**

- Mapa de calles con **líneas finas** (sin texturas satelitales), perspectiva inclinada, fondo `--color-surface`. Secundarias en `--color-line`, Autopista más gruesa en `--color-silver` oscurecido, ruta del activo en `--color-green` dibujándose.
- **Portofino como volumen 3D** (4 bodegas extruidas, verde con aristas champán) + pin con logotipo.
- **Pines de destino**: círculo sobre tallo fino con nombre debajo. Inactivos champán; activo verde, más grande.
- **Destinos fuera del mapa**: pin en el borde con flecha de dirección.
- **Tarjeta de foto** junto al pin activo (esquinas redondeadas, fundido + escala sutil).
- Cámara se desplaza con GSAP para encuadrar Portofino + destino. Usuario: solo hover y clic en pines (girar libre vive en `/experiencia-3d`).
- Etiquetas de pines como HTML superpuesto (`CSS2DRenderer`).

**Datos**

- Calles de OpenStreetMap exportadas a GeoJSON simplificado en `src/data/map/` (sin API en vivo). Atribución "© OpenStreetMap contributors".
- Destinos en `src/data/nearby-places.js`: nombre, coordenadas, tiempo camión, tiempo auto, descripción, foto. Sugeridos: Salcajá centro, Quetzaltenango, Cuatro Caminos, frontera con México, aeropuerto. Tiempos, descripciones y fotos `[POR CONFIRMAR]`; fotos pueden ser marcadores grises.

**Móvil y accesibilidad**

- Móvil: mapa arriba (más bajo), lista como fila horizontal deslizable con detalle del activo.
- Sin WebGL o con movimiento reducido: imagen estática del mapa con pines; la lista sigue funcionando.
- La lista es la fuente de verdad accesible.

Reglas que no se negocian:

- La foto de portada se muestra primero (LCP). El 3D, Lenis y los efectos pesados se cargan después.
- Todo efecto tiene versión con `prefers-reduced-motion`.
- En táctil: sin cursor personalizado, tilt, magnetismo ni galería horizontal fijada; 3D con `pixelRatio` limitado a 1.5.
- Ninguna animación dura más de 1.2 s ni impide hacer clic o leer.
- Cada interacción vive en su módulo en `src/animations/` o `src/components/`, se apaga desde `src/config/features.js`, y su falla nunca rompe el resto.

## 5. Arquitectura y orden del código

```
portofino-web/
├── docs/                 BRIEF.md, decisiones de arquitectura
├── public/
│   ├── images/           renders optimizados
│   └── models/           futuros .glb
├── src/
│   ├── config/           features.js (encender/apagar cada interacción), motion.js
│   ├── data/             warehouses.js, site-content.js  ← ÚNICA fuente de datos y textos
│   ├── styles/           tokens.css, base.css, layout.css, components/, sections/
│   ├── components/       piezas reutilizables (warehouse-card, warehouse-panel, button…)
│   ├── sections/         un módulo por sección (hero, stats, security, connectivity…)
│   ├── three/            site-map-3d/ (scene, camera, lights, models, interactions)
│   ├── animations/       motion-tokens.js, scroll-reveals.js, floor-plan-draw.js
│   ├── state/            selection-store.js (bodega seleccionada, comparador)
│   ├── utils/            funciones pequeñas y puras
│   └── main.js           punto de entrada: solo inicializa, sin lógica
├── index.html
├── jsconfig.json, .eslintrc, .prettierrc, .editorconfig
└── README.md             cómo instalar, correr, construir y publicar
```

Regla central: **los datos y los textos viven solo en `src/data/`**. Un cambio de metraje, estado o texto se hace en un solo lugar y se refleja en tarjetas, fichas, mapa 3D y comparador. También deja listo el sitio para una versión en inglés.

## 6. Convenciones (escribe el código como lo haría un ingeniero de software humano y cuidadoso)

- Nombres claros y descriptivos en inglés (`selectedWarehouseId`, `createWarehouseCard()`, `warehouse-panel.js`); sin abreviaturas crípticas ni genéricos (`data`, `obj`, `temp`, `handle2`).
- **JSDoc en español** en cada archivo, cada función exportada (`@param`, `@returns`, `@example`) y cada tipo (`@typedef`).
- Comentarios en español solo donde expliquen el **porqué**.
- Funciones cortas con una sola responsabilidad. Módulos pequeños. Sin números mágicos: constantes con nombre.
- CSS con BEM, un archivo por componente y sección, solo variables de `tokens.css`, cero colores sueltos.
- HTML semántico y accesible: `<button>` y `<a>` reales, `alt`, foco visible, contraste AA, teclado, `aria-`.
- ESLint + Prettier sin advertencias. Lighthouse ≥ 90 en rendimiento y accesibilidad.

## 6.1 Git y commits (obligatorio)

- **Autora de todos los commits: `dallycita`.** Nunca aparece Claude como autor ni colaborador.
- **Prohibido** `Co-Authored-By`, "Generated with Claude Code" o cualquier mención a Claude o IA en commits, PRs, comentarios o el README.
- Cada commit **atómico**: un solo cambio lógico que deja el proyecto funcionando. No mezclar estilos, lógica y datos sin relación.
- Mensajes en español, Conventional Commits, imperativo y concretos (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`). Cuerpo breve cuando haga falta.
- Antes de cada commit: pasa ESLint y Prettier y `npm run build` funciona.
- No hacer `push` ni crear ramas o PRs sin que el cliente lo pida.

## 7. Forma de trabajo

Trabaja por fases y **detente al final de cada una** con un resumen breve. No reescribas archivos completos para cambios pequeños. No repitas este brief en tus respuestas.

- **Fase 1 — Base**: identidad de Git local, `.claude/settings.json`, `CLAUDE.md`, estructura, Vite, ESLint/Prettier/jsconfig, tokens, datos con `[POR CONFIRMAR]`, README, primer commit.
- **Fase 2 — Primera pantalla**: menú, portada, banda de cifras, responsive.
- **Fase 3 — Secciones**: seguridad, conectividad con plano SVG animado, bodegas, ideal para, respaldo, contacto, pie.
- **Fase 4 — Interacción**: Lenis, transiciones de tono, SplitText, cifras animadas, preloader, fichas con Flip, galería horizontal, comparador, tilt, cursor, botones magnéticos, menú inteligente (sección 4.1).
- **Fase 5 — 3D**: mapa 3D de entorno "Qué hay cerca" (4.3), escena procedural del parque, recorrido guiado por scroll, modo mapa libre, sincronización con fichas, alternativa estática.
- **Fase 6 — Pulido**: imágenes optimizadas, accesibilidad, Lighthouse, publicación.
