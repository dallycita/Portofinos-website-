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
  // Perspectiva esquemática de la cubierta a dos aguas, el alero y el acceso
  // a nivel de piso que se observan en los renders del proyecto.
  return makeDrawing(
    '0 0 1000 470',
    'logistic__drawing',
    `
      <g class="logistic__structure">
        <path pathLength="1" d="M221 337V231L467 88 627 66 787 171V277L541 420Z" />
        <path pathLength="1" style="--trace-delay: 380ms; --trace-duration: 1350ms" d="M221 231 381 209 541 314 787 171" />
        <path pathLength="1" style="--trace-delay: 620ms; --trace-duration: 1100ms" d="M381 209 627 66" />
        <path pathLength="1" style="--trace-delay: 900ms; --trace-duration: 750ms" d="M541 314V420" />
      </g>
      <g class="logistic__details">
        <path pathLength="1" style="--trace-delay: 920ms" d="M235 227 481 84M407 228 653 85" />
        <path pathLength="1" style="--trace-delay: 1060ms" d="M262 225 508 82" />
        <path pathLength="1" style="--trace-delay: 1120ms" d="M298 220 544 77" />
        <path pathLength="1" style="--trace-delay: 1180ms" d="M338 215 584 72" />
        <path pathLength="1" style="--trace-delay: 1240ms" d="M421 237 667 94" />
        <path pathLength="1" style="--trace-delay: 1300ms" d="M461 263 707 120" />
        <path pathLength="1" style="--trace-delay: 1360ms" d="M501 289 747 146" />
        <path pathLength="1" style="--trace-delay: 1120ms; --trace-duration: 1250ms" d="M221 242 541 325 787 182M221 327 541 410 787 267" />
        <path pathLength="1" style="--trace-delay: 1370ms" d="M258 347v-43l41 11v43M262 348v-39l33 8v40m-6-23 2 .5" />
        <path pathLength="1" style="--trace-delay: 1500ms" d="M335 366v-12l157 41v12M335 354l18-10 157 41-18 10m18-10v12M385 357l-17 10m66 3-17 10m66 3-17 10" />
        <path pathLength="1" data-explorer-access style="--trace-delay: 1570ms" d="M566 405V344l98-57v61M575 400v-58l80-46v57M575 353l80-47m-80 58 80-47m-80 58 80-47m-80 58 80-47" />
        <path pathLength="1" style="--trace-delay: 1710ms" d="M563 344 665 285l18 7-102 59Zm18 7v5l102-59v-5M691 333v-45l26-15v45m-22-8v-20l17-10v20" />
        <path pathLength="1" style="--trace-delay: 1770ms" d="M744 302v-56l25-15v56m-23-36 21-12m-21 17 21-12M311 254v106M509 306v106M718 211v106" />
      </g>
      <g class="logistic__dimensions">
        <path pathLength="1" data-note="1" d="M221 231 163 194H76" />
        <path pathLength="1" data-note="2" d="M627 66l43-22h81" />
        <path pathLength="1" data-note="3" d="M632 367l60 26h125" />
        <path pathLength="1" data-explorer-note="1" style="--trace-delay: 1950ms" d="M221 231h-17m17 106h-17m3 0V231m-5 103 10 6m-10-112 10 6" />
        <path pathLength="1" style="--trace-delay: 2380ms" d="M541 420l-41 26v24" />
        <circle data-note="1" cx="221" cy="231" r="3" /><circle data-note="2" cx="627" cy="66" r="3" /><circle data-note="3" cx="632" cy="367" r="3" />
        <g class="logistic__mobile-keys">
          <text data-note="1" x="148" y="187">A</text><text data-note="2" x="677" y="34">B</text><text data-note="3" x="697" y="387">C</text>
        </g>
      </g>`
  );
}

/**
 * Superficies de enfoque tomadas de los vértices de la fachada, la cubierta y
 * el contorno del portón del plano. Se montan como una capa bajo sus trazos.
 * @returns {SVGGElement}
 */
export function createLogisticFocusSurfaces() {
  const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  layer.setAttribute('class', 'logistic-explorer__surfaces');
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <path class="logistic-explorer__surface" d="M221 231 541 314V420L221 337Z" />
    <path class="logistic-explorer__surface" d="M221 231 467 88 627 66 787 171 541 314 381 209Z" />
    <path class="logistic-explorer__surface" d="M566 405V344L664 287V348Z" />
  `;
  return layer;
}

const DETAILS = [
  '<path d="M8 39V7h18v32M26 7h26v32M8 17h44M8 27h44M13 16v-6h8v6m11 0v-6h13v6M13 26v-6h8v6m11 0v-6h13v6M13 36v-6h8v6m11 0v-6h13v6M4 40h55"/>',
  '<path d="M7 37V15L19 8l13 7v22Zm25 0V15l13-7 13 7v22ZM12 37v-9h13v9m13 0v-9h13v9M24 19h15m-12-3-3 3 3 3m9-6 3 3-3 3"/>',
  '<path d="M7 6h50v33H7ZM28 6v16h29M28 31v8M7 27h12m-4-13h7v6h-7zm22 15h14v5H37zM46 6v16m3-12h5v6h-5zM28 31a9 9 0 0 0 9-9"/>',
  '<path d="M6 31h24a13 13 0 0 0 13-13V9m-4 4 4-4 4 4M21 39h17a15 15 0 0 0 15-15V6M7 15h17v10H7Zm17 3h7l4 3v4H24m-11 0v3m16-3v3"/>',
  '<path d="M5 8h54M9 8v24m12-24v24M33 8v24M45 8v24m12-24v24M5 39h54"/><rect x="24" y="13" width="6" height="14" rx="2"/><rect x="48" y="13" width="6" height="14" rx="2"/>',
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
  return makeDrawing('0 0 64 46', 'logistic__detail-drawing', DETAILS[index]);
}
