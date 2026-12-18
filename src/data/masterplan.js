// @ts-check

// El encuadre de revisión utiliza la región central y superior de la toma. Las
// coordenadas conservan la referencia al fotograma completo de 1600 × 900.
export const MASTERPLAN_IMAGE = {
  width: 1600,
  height: 900,
  frameLeft: 112,
  frameWidth: 1488,
  frameHeight: 788,
};

// Siluetas medidas sobre el MP4 y contrastadas con la foto anotada.
export const MASTERPLAN_PHASES = [
  {
    name: 'Fase 01',
    points: '686,524 917,389 936,400 962,427 961,447 740,574 686,546',
    anchor: { x: 831, y: 474 },
    label: { x: 962, y: 514 },
    compactLabel: { x: 903, y: 527 },
  },
  {
    name: 'Fase 02',
    status: 'En construcción',
    points: '756,339 1057,172 1081,177 1121,208 1120,226 825,387 756,359',
    anchor: { x: 962, y: 264 },
    label: { x: 1150, y: 246 },
    staticLabel: { x: 1066, y: 142 },
    compactLabel: { x: 815, y: 217 },
  },
];

// Los focos están en píxeles del MP4. El destino es una fracción del viewport.
export const MASTERPLAN_CAMERA = {
  entry: {
    focus: { x: 836, y: 566, scale: 1.27, screenX: 0.59, screenY: 0.55 },
    compact: { x: 855, y: 532, scale: 1.15, screenX: 0.52, screenY: 0.53 },
  },
  overview: {
    from: 0.11,
    to: 0.31,
    focus: { x: 905, y: 348, scale: 1, screenX: 0.62, screenY: 0.46 },
    compact: { x: 905, y: 370, scale: 1, screenX: 0.5, screenY: 0.47 },
  },
  phaseOne: {
    from: 0.435,
    to: 0.655,
    focus: { x: 824, y: 482, scale: 1.34, screenX: 0.69, screenY: 0.53 },
    compact: { x: 815, y: 481, scale: 1.13, screenX: 0.51, screenY: 0.47 },
  },
  phaseTwo: {
    from: 0.655,
    to: 0.88,
    focus: { x: 947, y: 271, scale: 1.44, screenX: 0.68, screenY: 0.43 },
    compact: { x: 938, y: 277, scale: 1, screenX: 0.5, screenY: 0.37 },
  },
};
