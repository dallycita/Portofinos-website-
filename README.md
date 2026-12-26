# Parque Industrial Portofino — Sitio web

Sitio de una sola página para el Parque Industrial Portofino, un parque de bodegas
corporativas en Salcajá, Quetzaltenango, Guatemala, con acceso directo a la
Autopista Los Altos.

Construido con **Vite + JavaScript vanilla** (módulos ES), tipado con **JSDoc +
`checkJs`**, animaciones con **GSAP + ScrollTrigger**, inclinación sutil de tarjetas
con **vanilla-tilt.js** y un mapa 3D con **Three.js** cargado de forma diferida.

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Instalar

```bash
npm install
```

## Comandos

| Comando                | Qué hace                                                   |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev`          | Levanta el servidor de desarrollo con recarga instantánea. |
| `npm run build`        | Genera el sitio optimizado en `dist/`.                     |
| `npm run preview`      | Sirve el build de `dist/` para revisarlo localmente.       |
| `npm run lint`         | Ejecuta ESLint sobre `src/`.                               |
| `npm run format`       | Formatea el proyecto con Prettier.                         |
| `npm run format:check` | Verifica el formato sin modificar archivos.                |
| `npm run typecheck`    | Verifica tipos con JSDoc + `checkJs`.                      |

## Páginas

Sitio **multipágina**:

- `index.html` — portada con la narrativa por capítulos (01–05), el recorrido 3D
  guiado por scroll y las fichas de bodega.
- `experiencia-3d/index.html` — mapa 3D libre a pantalla completa (girar, acercar,
  seleccionar bodega), enlazado desde la portada como "Explorar en 3D".

## Estructura

```
src/
├── config/       features.js (encender/apagar cada interacción), motion.js
├── data/         Única fuente de datos y textos (warehouses, site-content, nearby-places, map/)
├── styles/       tokens.css (paleta/tipografía), base, layout, componentes, secciones, pages
├── components/   Piezas reutilizables de UI
├── sections/     Un módulo por sección de la página
├── pages/        Entradas de páginas adicionales (experiencia-3d.js)
├── three/        Escena 3D compartida (site-map-3d/: recorrido y mapa libre)
├── animations/   Scroll suave, revelados, SplitText, cursor, magnéticos, tono…
├── state/        Estado compartido (bodega seleccionada, comparador)
├── utils/        Funciones pequeñas y puras
└── main.js       Punto de entrada de la portada
```

## Interacciones (configurables)

Cada interacción (scroll suave con Lenis, menú inteligente, transiciones de tono,
SplitText, cifras animadas, botones magnéticos, cursor personalizado, preloader,
galería horizontal, recorrido 3D…) vive en su propio módulo y se enciende o apaga
desde **`src/config/features.js`**. Todas respetan `prefers-reduced-motion` y se
desactivan en táctil cuando corresponde; el 3D se carga de forma diferida.

## Datos y textos

Todos los metrajes, estados y textos viven en `src/data/`. Para cambiar un dato se
edita un solo archivo y el cambio se refleja en tarjetas, fichas, comparador y mapa 3D.
Los datos que aún no están confirmados aparecen marcados como `[POR CONFIRMAR]` y
nunca deben reemplazarse por valores supuestos.

## Publicar

El build en `dist/` es estático. La ruta base es relativa (`./`), por lo que funciona
tanto en la raíz de un dominio como en una subruta. Hay dos opciones listas:

### GitHub Pages

El flujo de trabajo [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica
el sitio en cada `push` a `main`. Para activarlo: en el repositorio, **Settings → Pages →
Source: GitHub Actions**. El sitio queda en `https://<usuario>.github.io/<repositorio>/`.

### Netlify

Con [`netlify.toml`](netlify.toml) ya configurado, basta conectar el repositorio en Netlify
(o arrastrar la carpeta `dist/` tras `npm run build`). Netlify detecta el comando de build
y la carpeta a publicar.

## Imágenes

La foto de portada va en `public/images/` y se enlaza desde `src/data/site-content.js`
(campo `hero.image`). Conviene exportarla en WebP/AVIF y a varios anchos para `srcset`.
Mientras no exista, el panel de portada se apoya sobre el verde de marca.

## Aviso

Imágenes ilustrativas. Áreas sujetas a cambios finales.
