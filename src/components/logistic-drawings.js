// @ts-check

/**
 * logistic-drawings.js — Dibujos de línea de las bodegas Logistic.
 *
 * Son trazos, no fotografías: la lámina de la nave y los seis iconos de
 * característica. Cada trazo lleva `pathLength="1"` para que el CSS pueda
 * dibujarlo con `stroke-dashoffset`, y su retardo propio como variable.
 *
 * Son decorativos —lo que nombran ya está escrito al lado—, así que van con
 * `aria-hidden` y fuera del recorrido del teclado.
 *
 * @module components/logistic-drawings
 */

/**
 * Crea un SVG decorativo a partir de su trazado.
 * @param {string} viewBox - Caja del dibujo.
 * @param {string} className - Clase del `<svg>`.
 * @param {string} drawing - Contenido del dibujo.
 * @returns {SVGSVGElement} Dibujo listo para insertar.
 */
function makeDrawing(viewBox, className, drawing) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = drawing;
  return svg;
}

/**
 * Crea la lámina de la nave Logistic en perspectiva.
 * @returns {SVGSVGElement} Dibujo de la nave.
 * @example
 * figure.append(createLogisticDrawing());
 */
export function createLogisticDrawing() {
  // La geometría del alzado se conserva. Las marcas de tiempo acercan el
  // trazado de los portones entre sí. Sus láminas heredan el avance por
  // grupos pequeños para reducir el número de animaciones simultáneas.
  return makeDrawing(
    '0 0 1500 660',
    'logistic__drawing facade',
    `
        <g class="facade__plan" transform="translate(46 -30)">
          <path d="M0 162L1408 110 M0 169L1408 118 M0 340L1408 312 M0 586L1408 593" stroke-width="3" pathLength="1" style="--trace-at:0s;--trace-for:1.9s"/>
          <path d="M0 227L1408 185 M0 292L1408 258 M271 156L270 332 M490 148L490 282 M563 211L562 328 M853 135L854 321 M1218 118L1227 314 M1383 112V185" stroke-width="1.3" pathLength="1" style="--trace-at:.32s;--trace-for:1.7s"/>
          <path d="M67 340L246 336L242 582 M294 335L512 331L510 584 M563 329L612 328L611 583 M843 324L896 322L895 586 M1111 318L1161 317L1161 587 M1227 314L1335 312L1335 588" stroke-width="1.8" pathLength="1" style="--trace-at:.60s;--trace-for:1.75s"/>
          <path d="M74 389L240 387L239 580L71 580Z" stroke-width="2.8" pathLength="1" style="--trace-at:.91s;--trace-for:1.88s"/>
          <g class="facade__trace" style="--trace-at:1.160s;--trace-for:1.12s">
            <path d="M73.9 394.5L240.0 392.5" stroke-width="0.85" pathLength="1"/>
            <path d="M73.8 399.9L239.9 398.0" stroke-width="0.85" pathLength="1"/>
            <path d="M73.7 405.4L239.9 403.5" stroke-width="0.85" pathLength="1"/>
            <path d="M73.7 410.8L239.9 409.1" stroke-width="0.85" pathLength="1"/>
            <path d="M73.6 416.3L239.9 414.6" stroke-width="0.85" pathLength="1"/>
            <path d="M73.5 421.7L239.8 420.1" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.262s;--trace-for:1.12s">
            <path d="M73.4 427.2L239.8 425.6" stroke-width="0.85" pathLength="1"/>
            <path d="M73.3 432.7L239.8 431.1" stroke-width="0.85" pathLength="1"/>
            <path d="M73.2 438.1L239.7 436.6" stroke-width="0.85" pathLength="1"/>
            <path d="M73.1 443.6L239.7 442.1" stroke-width="0.85" pathLength="1"/>
            <path d="M73.1 449.0L239.7 447.7" stroke-width="0.85" pathLength="1"/>
            <path d="M73.0 454.5L239.7 453.2" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.364s;--trace-for:1.12s">
            <path d="M72.9 459.9L239.6 458.7" stroke-width="0.85" pathLength="1"/>
            <path d="M72.8 465.4L239.6 464.2" stroke-width="0.85" pathLength="1"/>
            <path d="M72.7 470.9L239.6 469.7" stroke-width="0.85" pathLength="1"/>
            <path d="M72.6 476.3L239.5 475.2" stroke-width="0.85" pathLength="1"/>
            <path d="M72.5 481.8L239.5 480.7" stroke-width="0.85" pathLength="1"/>
            <path d="M72.5 487.2L239.5 486.3" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.466s;--trace-for:1.12s">
            <path d="M72.4 492.7L239.5 491.8" stroke-width="0.85" pathLength="1"/>
            <path d="M72.3 498.1L239.4 497.3" stroke-width="0.85" pathLength="1"/>
            <path d="M72.2 503.6L239.4 502.8" stroke-width="0.85" pathLength="1"/>
            <path d="M72.1 509.1L239.4 508.3" stroke-width="0.85" pathLength="1"/>
            <path d="M72.0 514.5L239.3 513.8" stroke-width="0.85" pathLength="1"/>
            <path d="M71.9 520.0L239.3 519.3" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.568s;--trace-for:1.12s">
            <path d="M71.9 525.4L239.3 524.9" stroke-width="0.85" pathLength="1"/>
            <path d="M71.8 530.9L239.3 530.4" stroke-width="0.85" pathLength="1"/>
            <path d="M71.7 536.3L239.2 535.9" stroke-width="0.85" pathLength="1"/>
            <path d="M71.6 541.8L239.2 541.4" stroke-width="0.85" pathLength="1"/>
            <path d="M71.5 547.3L239.2 546.9" stroke-width="0.85" pathLength="1"/>
            <path d="M71.4 552.7L239.1 552.4" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.670s;--trace-for:1.12s">
            <path d="M71.3 558.2L239.1 557.9" stroke-width="0.85" pathLength="1"/>
            <path d="M71.3 563.6L239.1 563.5" stroke-width="0.85" pathLength="1"/>
            <path d="M71.2 569.1L239.1 569.0" stroke-width="0.85" pathLength="1"/>
            <path d="M71.1 574.5L239.0 574.5" stroke-width="0.85" pathLength="1"/>
          </g>
          <path d="M144 579V503H172V579Z M148 575V508H168V575Z" stroke-width="2.5" pathLength="1" style="--trace-at:1.86s;--trace-for:1.25s"/>
          <path d="M619 381L835 378L835 581L618 581Z" stroke-width="2.8" pathLength="1" style="--trace-at:.91s;--trace-for:1.88s"/>
          <g class="facade__trace" style="--trace-at:1.300s;--trace-for:1.12s">
            <path d="M619.0 386.6L835.0 383.6" stroke-width="0.85" pathLength="1"/>
            <path d="M618.9 392.1L835.0 389.3" stroke-width="0.85" pathLength="1"/>
            <path d="M618.9 397.7L835.0 394.9" stroke-width="0.85" pathLength="1"/>
            <path d="M618.9 403.2L835.0 400.6" stroke-width="0.85" pathLength="1"/>
            <path d="M618.9 408.8L835.0 406.2" stroke-width="0.85" pathLength="1"/>
            <path d="M618.8 414.3L835.0 411.8" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.402s;--trace-for:1.12s">
            <path d="M618.8 419.9L835.0 417.5" stroke-width="0.85" pathLength="1"/>
            <path d="M618.8 425.4L835.0 423.1" stroke-width="0.85" pathLength="1"/>
            <path d="M618.8 431.0L835.0 428.8" stroke-width="0.85" pathLength="1"/>
            <path d="M618.7 436.6L835.0 434.4" stroke-width="0.85" pathLength="1"/>
            <path d="M618.7 442.1L835.0 440.0" stroke-width="0.85" pathLength="1"/>
            <path d="M618.7 447.7L835.0 445.7" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.504s;--trace-for:1.12s">
            <path d="M618.6 453.2L835.0 451.3" stroke-width="0.85" pathLength="1"/>
            <path d="M618.6 458.8L835.0 456.9" stroke-width="0.85" pathLength="1"/>
            <path d="M618.6 464.3L835.0 462.6" stroke-width="0.85" pathLength="1"/>
            <path d="M618.6 469.9L835.0 468.2" stroke-width="0.85" pathLength="1"/>
            <path d="M618.5 475.4L835.0 473.9" stroke-width="0.85" pathLength="1"/>
            <path d="M618.5 481.0L835.0 479.5" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.606s;--trace-for:1.12s">
            <path d="M618.5 486.6L835.0 485.1" stroke-width="0.85" pathLength="1"/>
            <path d="M618.4 492.1L835.0 490.8" stroke-width="0.85" pathLength="1"/>
            <path d="M618.4 497.7L835.0 496.4" stroke-width="0.85" pathLength="1"/>
            <path d="M618.4 503.2L835.0 502.1" stroke-width="0.85" pathLength="1"/>
            <path d="M618.4 508.8L835.0 507.7" stroke-width="0.85" pathLength="1"/>
            <path d="M618.3 514.3L835.0 513.3" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.708s;--trace-for:1.12s">
            <path d="M618.3 519.9L835.0 519.0" stroke-width="0.85" pathLength="1"/>
            <path d="M618.3 525.4L835.0 524.6" stroke-width="0.85" pathLength="1"/>
            <path d="M618.2 531.0L835.0 530.2" stroke-width="0.85" pathLength="1"/>
            <path d="M618.2 536.6L835.0 535.9" stroke-width="0.85" pathLength="1"/>
            <path d="M618.2 542.1L835.0 541.5" stroke-width="0.85" pathLength="1"/>
            <path d="M618.2 547.7L835.0 547.2" stroke-width="0.85" pathLength="1"/>
          </g>
          <g class="facade__trace" style="--trace-at:1.810s;--trace-for:1.12s">
            <path d="M618.1 553.2L835.0 552.8" stroke-width="0.85" pathLength="1"/>
            <path d="M618.1 558.8L835.0 558.4" stroke-width="0.85" pathLength="1"/>
            <path d="M618.1 564.3L835.0 564.1" stroke-width="0.85" pathLength="1"/>
            <path d="M618.1 569.9L835.0 569.7" stroke-width="0.85" pathLength="1"/>
            <path d="M618.0 575.4L835.0 575.4" stroke-width="0.85" pathLength="1"/>
          </g>
          <path d="M710 581V502H742V581Z M714 577V507H738V577Z" stroke-width="2.5" pathLength="1" style="--trace-at:1.86s;--trace-for:1.25s"/>
          <path d="M301 385L503 383L503 581L301 581Z M376 384V581 M426 384V581 M301 432L503 430 M301 478L503 477 M301 531H376 M426 531H503 M377 478H425V581H377Z M383 485H419V575H383Z" stroke-width="2.3" pathLength="1" style="--trace-at:.91s;--trace-for:1.88s"/>
          <path d="M905 375L1102 373L1104 584L905 584Z M975 374V584 M1031 374L1032 584 M905 425L1103 423 M905 475L1103 474 M905 530H975 M1032 530H1104 M975 475H1031L1032 584H975Z M982 482H1025L1026 577H982Z" stroke-width="2.3" pathLength="1" style="--trace-at:.91s;--trace-for:1.88s"/>
          <path d="M1396 375L1408 375 M1396 375V542" stroke-width="1.5" pathLength="1" style="--trace-at:1.86s;--trace-for:1.25s"/>
          <path d="M220 590L510 590L562 598 M895 591L1408 598 M0 603L1408 609" stroke-width="1.3" pathLength="1" style="--trace-at:2.38s;--trace-for:2.25s"/>
      </g>`
  );
}

const DETAILS = [
  '<path d="M8 39V7h18v32M26 7h26v32M8 17h44M8 27h44M13 16v-6h8v6m11 0v-6h13v6M13 26v-6h8v6m11 0v-6h13v6M13 36v-6h8v6m11 0v-6h13v6M4 40h55"/>',
  '<path d="M7 37V15L19 8l13 7v22Zm25 0V15l13-7 13 7v22ZM12 37v-9h13v9m13 0v-9h13v9M24 19h15m-12-3-3 3 3 3m9-6 3 3-3 3"/>',
  '<path d="M7 6h50v33H7ZM28 6v16h29M28 31v8M7 27h12m-4-13h7v6h-7zm22 15h14v5H37zM46 6v16m3-12h5v6h-5zM28 31a9 9 0 0 0 9-9"/>',
  '<path d="M6 31h24a13 13 0 0 0 13-13V9m-4 4 4-4 4 4M21 39h17a15 15 0 0 0 15-15V6M7 15h17v10H7Zm17 3h7l4 3v4H24m-11 0v3m16-3v3"/>',
  `
    <g style="--trace-for: 800ms">
      <path pathLength="1" d="M4 15 42 9 58 14V26L20 32 4 27Z"/>
    </g>
    <g style="--trace-for: 800ms; --trace-at: 180ms">
      <path pathLength="1" d="M4 15 20 20 58 14 M20 20V32 M8 28.25V21L16 23.5V30.75"/>
    </g>
    <g transform="rotate(-9 20 33)">
      <g style="--trace-for: 750ms; --trace-at: 400ms">
        <path pathLength="1" d="M21 36V43.5H61V36 M41 36V43.5"/>
      </g>
      <g style="--trace-for: 850ms; --trace-at: 620ms">
        <path pathLength="1" d="M25.5 40H23.5V38Q23.5 37 25 37H27L29.5 34H34.5L37 37H38.5Q39 37 39 38V40H37 M34 40H28.5"/>
        <path pathLength="1" d="M45.5 40H43.5V38Q43.5 37 45 37H47L49.5 34H54.5L57 37H58.5Q59 37 59 38V40H57 M54 40H48.5"/>
      </g>
      <g style="--trace-for: 900ms; --trace-at: 1000ms">
        <path pathLength="1" d="M27 37H37 M32 34V37 M28.5 40a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0 M37 40a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0"/>
        <path pathLength="1" d="M47 37H57 M52 34V37 M48.5 40a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0 M57 40a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0"/>
      </g>
    </g>`,
  '<path d="M5 39h54M9 39V15L32 6l23 9v24M17 39V24h21v15m-24-15h28l-3-4H17zM19 29h17m-17 4h17m-17 4h17m9 2V28h5v11"/>',
];

/**
 * Crea el icono de una característica de la bodega.
 * @param {number} index - Posición en la lista de características.
 * @returns {SVGSVGElement} Icono de línea.
 * @example
 * item.append(createLogisticDetail(0));
 */
export function createLogisticDetail(index) {
  const drawing = makeDrawing('0 0 64 46', 'logistic__detail-drawing', DETAILS[index]);
  if (index === 4) drawing.classList.add('logistic__parking');
  return drawing;
}
