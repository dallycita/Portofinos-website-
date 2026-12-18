// @ts-check

/** Pausa breve entre el parque y el primer destino. */
const FIRST_DESTINATION_MS = 110;
/** Tiempo disponible para que la aparición recorra los destinos. */
const WAVE_MS = 340;

/** Los nombres empiezan a entrar una vez visibles los pines. */
export const LABEL_REVEAL_DELAY_MS = FIRST_DESTINATION_MS + WAVE_MS + 120;

/**
 * Asigna a cada destino un retardo según su distancia al parque.
 * @param {{ longitude: number, latitude: number }} center
 * @param {ReadonlyArray<{ longitude: number, latitude: number }>} points
 * @returns {number[]} Retardos en el orden de `points`, en milisegundos.
 */
export function computeWaveDelays(center, points) {
  const distances = points.map((point) =>
    Math.hypot(point.longitude - center.longitude, point.latitude - center.latitude)
  );
  const farthest = Math.max(...distances, Number.EPSILON);
  return distances.map((distance) =>
    Math.round(FIRST_DESTINATION_MS + (distance / farthest) * WAVE_MS)
  );
}
