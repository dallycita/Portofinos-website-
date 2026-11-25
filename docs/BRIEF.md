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

1. Menú · 2. Portada · 3. Cifras clave · 4. Seguridad y operación · 5. Conectividad (plano + rutas + tiempos) · 6. Bodegas (fichas interactivas) · 7. Mapa 3D interactivo · 8. Ideal para · 9. Respaldo (fase existente ya en operación) · 10. Contacto (formulario, WhatsApp, ubicación) · 11. Pie (datos y aviso legal).

### Datos confirmados

- Fase 2: 4 bodegas, total 4,960.50 m².
- Bodega 01: 1,146.50 m² · Bodega 02: 1,146.50 m² · Bodega 03: 1,146.50 m² (DISPONIBLE) · Bodega 04: 1,521.00 m².
- Infraestructura: garita con control de acceso, acceso vehicular de ingreso y salida por Autopista Los Altos, patio de maniobras, vía interna doble sentido, parqueo de clientes.
- Aviso legal obligatorio junto a metrajes y en el pie: "Imágenes ilustrativas. Áreas sujetas a planos finales."

### Datos que NO existen todavía

NUNCA inventes datos. Todo dato faltante va como marcador `[POR CONFIRMAR]` dentro del archivo de datos (sección 5), nunca escrito directamente en el HTML: tiempos de traslado, altura libre, andenes, rampa, resistencia del piso, energía, estado de bodegas 01/02/04, teléfono, WhatsApp, correo, coordenadas, desarrollador.

## 4. Decisiones técnicas (y por qué)

- **Vite + JavaScript vanilla (módulos ES)**. Sin React ni frameworks: el sitio es de una página con secciones; un framework añade complejidad sin beneficio. Vite da recarga instantánea y build optimizado para publicar en GitHub Pages o Netlify.
- **JSDoc + `// @ts-check` + `jsconfig.json` con `checkJs`**. Documentación tipo Javadoc en cada módulo y función, y VS Code detecta errores de tipos sin necesidad de TypeScript. Esto es lo que evita que un cambio rompa todo.
- **Three.js (WebGL) SOLO en la sección del mapa 3D**, cargado con `import()` dinámico cuando la sección entra en pantalla (IntersectionObserver). Cargarlo en todo el sitio sería lento para un cliente corporativo en laptop.
  - Fase actual: no hay modelo 3D del arquitecto. Construye un modelo **procedural simplificado** del parque con geometrías (4 bodegas con techo a dos aguas, patio de maniobras, vía interna, garita, autopista) a escala aproximada según las áreas.
  - Deja preparado un `GLTFLoader` (con soporte DRACO) detrás de una interfaz común, para reemplazar el modelo procedural por un `.glb` exportado de Blender o del arquitecto **cambiando una sola línea de configuración**.
  - Iluminación: `DirectionalLight` con sombras suaves + `RoomEnvironment` como mapa de entorno, para reflejos sutiles y realistas en techos metálicos. Materiales `MeshStandardMaterial`. Nada de efectos pesados de postproceso.
  - Interacción: `OrbitControls` con límites (sin girar bajo el suelo ni alejarse de más), hover que resalta la bodega, clic que abre su ficha. Colores de estado: ámbar = disponible, plata = ocupada/por confirmar, verde con borde champán = seleccionada.
  - Si WebGL no está disponible o el usuario prefiere movimiento reducido, mostrar el plano estático como alternativa.
- **GSAP + ScrollTrigger** para transiciones entre secciones (fundidos, revelados con máscara `clip-path`) y para el giro suave de la cámara del mapa 3D al seleccionar una bodega.
- **Plano arquitectónico en SVG que se dibuja al hacer scroll** (`stroke-dasharray` / `stroke-dashoffset` animados con ScrollTrigger) en la sección de conectividad: trazar el contorno del parque, la vía interna y el acceso desde la autopista. Es el gesto de "detalle" del sitio.
- **vanilla-tilt.js** en las tarjetas de bodega: inclinación sutil (máx. 4°), solo en dispositivos con mouse; desactivado en táctil y con `prefers-reduced-motion`.
- **Imágenes**: portada a pantalla completa con `object-fit: cover` y un zoom lento muy sutil (efecto Ken Burns, máx. 1.06) y parallax ligero. `loading="lazy"`, `srcset` y formatos WebP/AVIF generados en el build. Nada de pan/zoom/tilt en todas las fotos: un solo gesto por imagen.
- **Curvas de movimiento propias** como tokens CSS en `tokens.css` (`--ease-standard`, `--ease-emphasized`, `--duration-fast/base/slow`) y reutilizadas también en GSAP desde un solo archivo de constantes. Todo movimiento respeta `prefers-reduced-motion`.
- **Fichas interactivas de bodega**: tarjeta → panel lateral con metraje, especificaciones, ubicación en el plano, estado y botón "Solicitar ficha técnica". Comparador simple de hasta 3 bodegas. El mapa 3D y las fichas están sincronizados: seleccionar en uno resalta en el otro, mediante un pequeño estado compartido con eventos (sin librerías).
- **Descartado a propósito**: fotos analógicas de empaques (no aplica a bodegas y es producción fotográfica, no código), scroll suavizado que secuestra el scroll del navegador (molesta a usuarios corporativos), efectos en todas las imágenes (restan seriedad).

## 5. Arquitectura y orden del código

```
portofino-web/
├── docs/                 BRIEF.md, decisiones de arquitectura
├── public/
│   ├── images/           renders optimizados
│   └── models/           futuros .glb
├── src/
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

Regla central: **los datos y los textos viven solo en `src/data/`**. Cambiar un metraje, un estado o un texto debe hacerse en un solo lugar y reflejarse en tarjetas, fichas, mapa 3D y comparador. Esto también deja listo el sitio para una futura versión en inglés.

## 6. Convenciones (escribe el código como lo haría un ingeniero de software humano y cuidadoso)

- Nombres claros y descriptivos en inglés para variables, funciones y archivos (`selectedWarehouseId`, `createWarehouseCard()`, `warehouse-panel.js`); sin abreviaturas crípticas ni nombres genéricos (`data`, `obj`, `temp`, `handle2`).
- **JSDoc en español** en cada archivo (descripción del módulo), cada función exportada (`@param`, `@returns`, `@example` cuando ayude) y cada tipo de datos (`@typedef` para Warehouse, SiteContent, etc.).
- Comentarios en español solo donde expliquen el **porqué**, no lo obvio.
- Funciones cortas con una sola responsabilidad. Módulos pequeños. Sin números mágicos: constantes con nombre.
- CSS con metodología BEM (`.warehouse-card__title--available`), un archivo por componente y sección, solo variables de `tokens.css`, cero colores sueltos.
- HTML semántico y accesible: `<button>` y `<a>` reales, `alt` en imágenes, foco visible, contraste AA, navegable con teclado, `aria-` donde corresponda.
- ESLint + Prettier configurados; el código debe pasar sin advertencias.
- Rendimiento objetivo: Lighthouse ≥ 90 en rendimiento y accesibilidad.

## 6.1 Git y commits (obligatorio)

- **Autora de todos los commits: `dallycita`.** Nunca aparece Claude como autor ni como colaborador.
- **Prohibido** agregar líneas `Co-Authored-By`, "Generated with Claude Code" o cualquier mención a Claude o a IA en mensajes de commit, pull requests, comentarios del código o el README.
- Cada commit es **atómico**: un solo cambio lógico, que deja el proyecto funcionando. Nunca mezcles en un commit cambios de estilos, lógica y datos sin relación.
- Mensajes en español con Conventional Commits, en imperativo y concretos: `feat: agrega panel lateral de ficha de bodega`, `fix: corrige contraste de etiquetas sobre plata`, `refactor: separa la escena 3D en módulos`, `style:`, `docs:`, `chore:`. Si el cambio necesita contexto, agrega un cuerpo breve explicando el porqué.
- Antes de cada commit: el código pasa ESLint y Prettier y `npm run build` funciona.
- No hagas `push` ni crees ramas o pull requests sin que yo lo pida.

## 7. Forma de trabajo (ahorra tiempo y tokens)

Trabaja por fases y **detente al final de cada una** con un resumen breve (qué hiciste, qué falta, qué necesitas de mí). No reescribas archivos completos para cambios pequeños; edita solo lo necesario. No repitas este brief en tus respuestas.

- **Fase 1 — Base**. Antes de cualquier commit, en este orden:
  1. Configura la identidad de Git **solo para este repositorio**: `git config user.name "dallycita"`. Para `user.email`, revisa si ya está configurado (`git config user.email`); si no lo está, **pregúntame el correo** de mi cuenta de GitHub y no lo inventes.
  2. Crea `.claude/settings.json` con el contenido que desactiva la firma de Claude Code en commits y PRs.
  3. Copia las reglas de la sección 6.1 a `CLAUDE.md`.
  4. Luego: estructura de carpetas, Vite, ESLint/Prettier/jsconfig, `.gitignore`, tokens, tipografía, archivos de datos con `[POR CONFIRMAR]`, README.
  5. Haz el primer commit y muestra la salida de `git log -1 --format="%an <%ae>%n%n%B"` para comprobar que la autora es dallycita y que el mensaje no menciona a Claude.
- **Fase 2 — Primera pantalla**: menú, portada aprobada y banda de cifras, responsive.
- **Fase 3 — Secciones**: seguridad, conectividad con plano SVG animado, bodegas, ideal para, respaldo, contacto, pie.
- **Fase 4 — Interacción**: fichas, panel lateral, comparador, tilt, animaciones de scroll.
- **Fase 5 — Mapa 3D**: escena procedural, sincronización con fichas, alternativa estática.
- **Fase 6 — Pulido**: imágenes optimizadas, accesibilidad, Lighthouse, publicación.
