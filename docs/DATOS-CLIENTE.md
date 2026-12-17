# Estado de datos del cliente

Registro de lo confirmado, lo decidido y lo pendiente, a partir de la **Memoria
de Visualización · Parque Industrial Castelli · Fase 2** (Inversiones Espacios,
ref. IE-MV-2611-01). La fuente de verdad de los datos sigue siendo `src/data/`;
este documento explica el porqué y qué falta.

## Decisiones tomadas (confirmadas con el cliente)

- **Nombre del sitio: "Portofino".** Los renders y el documento usan "Castelli"
  (propietaria: familia Castellanos), pero se decidió mantener "Portofino" por
  ahora. El nombre comercial sigue en revisión del lado del proyecto.
- **Identidad visual: verde + champán** (la que fija el brief). El mockup del PDF
  usa azul marino + ámbar, pero es solo un ejemplo del proveedor; el diseño final
  lo define el equipo web.
- **Nombre de la vía: "Libramiento de Salcajá".** Los planos la nombran así; las
  vistas aéreas usan "Autopista Los Altos". Se usa el nombre de los planos.
- **Disponibilidad: las 4 bodegas se ofrecen como disponibles.**

## Confirmado y aplicado

- Áreas: Bodegas 01–03 = 1,146.50 m² · Bodega 04 = 1,521.00 m² · total 4,960.50 m².
- Ubicación: Salcajá, Quetzaltenango, sobre el Libramiento de Salcajá, entre
  Cuatro Caminos y Quetzaltenango (confirma los destinos de "Qué hay cerca").
- Pin del mapa: `14.8850633, -91.4693687` (plus code VGPJ+27, Salcajá), entregado
  por el cliente desde Google Maps. Ya no es aproximado.
- Características físicas por bodega (visibles en los renders): portón de carga con
  alero, acceso peatonal independiente, estacionamiento al frente y calle de
  servicio de doble sentido.
- Infraestructura: garita con control de acceso, patio de maniobras, muro
  perimetral, sala de ventas en el acceso principal, fase existente en operación.

## Pendiente de aprobación (lista del cliente, §09 del PDF)

1. **Áreas oficiales** — confirmar los metrajes como definitivos.
2. **Nombre y numeración** — nombre comercial y numeración 01–04 oficiales.
3. **Nombre de la vía** — resuelto: Libramiento de Salcajá.
4. **Disponibilidad** — resuelto: 4 disponibles; falta confirmar renta/venta.
5. **Marcas de terceros** — Cóndor (fase existente) y marcas de interesados solo
   con autorización; no van en imágenes públicas.
6. **Imagen de fachada** — blanco, numeración negra, aleros de portón.
7. **Contenido con AI** — quién lo genera y aprueba.
8. **Datos para la web** — pin de mapa: resuelto. Faltan contacto comercial y
   horarios de visita. (Hoy `contact.*` sigue `[POR CONFIRMAR]`.)

## Especificaciones técnicas (pendientes)

Altura libre, andenes, rampa, resistencia del piso, energía, agua y servicios por
bodega: pendientes de la ficha técnica. Se muestran como "Por confirmar".

## Imágenes (por entregar)

Los renders existen en 4K/5K; se entregarán en carpetas:

- `01_RENDERS_ENSCAPE` — 9 vistas base (WebP/PNG sin pérdida).
- `03_WEB` — versiones optimizadas para la web (WebP, 2560 px de ancho).
- `02_CONTEXTO_AEREO`, `04_REDES`, `05_DIAGRAMAS`, `06_PERSONALIZACION`.

Mapeo a secciones del sitio:

- **V-01** (acceso principal + sala de ventas) → **portada** (`hero.image`).
- **V-02…V-05** → bodegas y fichas. **V-06…V-09** → galería / "El parque".
- **C-01…C-04** (aéreas) → "Qué hay cerca" / ubicación.

Cuando lleguen, van a `public/images/` y se enlazan desde `src/data/`.

## Modelo 3D (diferencia conocida)

El parque real tiene **forma de Z** (la fase existente es perpendicular a la
Fase 2, según las vistas aéreas e isométricos). El modelo procedural actual
(`src/three/site-map-3d/models/procedural-model.js`) es una **fila recta**
simplificada. Cuando se entregue el plano acotado o un `.glb`, se reemplaza
cambiando `MODEL_SOURCE` en `config.js` (ya preparado) y la forma real queda
reflejada en el recorrido y el mapa libre.

## Galería y documentos (implementados)

- Galería "El parque en imágenes" con las vistas V-02 a V-09 y sus descripciones
  (`src/data/renders.js`); marcadores hasta que lleguen las imágenes.
- Documentos del proyecto con la lista real del proveedor (`projectDocuments` en
  `src/data/site-content.js`), todos pendientes de archivo.

## Contacto del proveedor (no publicar)

Inversiones Espacios (visualización), Juanmarco Menes, +502 4097 7741,
inv.espacios@gmail.com. Es el contacto del proveedor, **no** el contacto comercial
del parque; no debe aparecer como contacto público del sitio.
