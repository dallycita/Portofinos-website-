# CLAUDE.md — Convenciones del proyecto Portofino

Resumen operativo para futuras sesiones. La fuente de verdad completa está en `docs/BRIEF.md`.

## Qué es

Sitio web de una sola página para **Parque Industrial Portofino**, un parque de bodegas
en Salcajá, Quetzaltenango, Guatemala. Público objetivo: empresas grandes y
multinacionales. Tono: corporativo premium (seguridad, confianza, profesionalismo,
detalle, elegancia sobria). No es un sitio de lujo ni "creativo".

## Stack

- **Vite + JavaScript vanilla** (módulos ES). Sin frameworks.
- **JSDoc + `// @ts-check` + `jsconfig.json` con `checkJs`** para tipado sin TypeScript.
- **Three.js** solo en el mapa 3D, con `import()` dinámico vía IntersectionObserver.
- **GSAP + ScrollTrigger** para animaciones de scroll.
- **vanilla-tilt.js** para inclinación sutil de tarjetas (solo con mouse).

## Reglas de código (sección 6 del brief)

- Nombres en **inglés**, claros y descriptivos (`selectedWarehouseId`,
  `createWarehouseCard()`). Sin abreviaturas crípticas ni genéricos (`data`, `obj`, `temp`).
- **JSDoc en español** en cada módulo, función exportada (`@param`, `@returns`,
  `@example`) y tipo (`@typedef`).
- Comentarios en español solo para explicar el **porqué**, no lo obvio.
- Funciones cortas, una sola responsabilidad. Sin números mágicos: constantes con nombre.
- **CSS con BEM** (`.warehouse-card__title--available`), un archivo por componente/sección.
  Solo variables de `tokens.css`. Cero colores sueltos.
- HTML semántico y accesible: `<button>`/`<a>` reales, `alt`, foco visible, contraste AA,
  navegable con teclado, `aria-` donde corresponda.
- ESLint + Prettier sin advertencias. Lighthouse ≥ 90 en rendimiento y accesibilidad.
- Todo movimiento respeta `prefers-reduced-motion`.

## Datos y textos

- **Única fuente de datos y textos: `src/data/`** (`warehouses.js`, `site-content.js`).
  Cambiar un metraje, estado o texto se hace en un solo lugar.
- **NUNCA inventar datos.** Todo dato faltante va como `[POR CONFIRMAR]` dentro de
  `src/data/`, nunca escrito directamente en el HTML.
- Aviso legal obligatorio junto a metrajes y en el pie:
  "Imágenes ilustrativas. Áreas sujetas a planos finales."

## Identidad visual — FIJA

- Paleta y tipografía definidas en `src/styles/tokens.css`. Usar **solo** esas variables.
- Ámbar (`--color-amber`) solo para acciones (botones, estado "Disponible"), nunca como
  texto sobre fondo claro.
- Champán como texto solo sobre verde. Blanco nunca sobre plata.
- Gradientes solo entre `--color-green` y `--color-green-deep`. Nunca velo verde sobre fotos.

## Git y commits (sección 6.1 del brief — OBLIGATORIO)

- **Autora de todos los commits: `dallycita`.** Nunca aparece Claude como autor ni colaborador.
- **Prohibido** agregar `Co-Authored-By`, "Generated with Claude Code" o cualquier mención
  a Claude o IA en commits, PRs, comentarios del código o el README.
- Cada commit es **atómico**: un solo cambio lógico que deja el proyecto funcionando.
  No mezclar estilos, lógica y datos sin relación en un mismo commit.
- Mensajes en **español**, Conventional Commits, imperativo y concretos:
  `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`. Cuerpo breve cuando haga falta
  explicar el porqué.
- Antes de cada commit: pasa ESLint y Prettier y `npm run build` funciona.
- No hacer `push` ni crear ramas o pull requests sin que el cliente lo pida.
