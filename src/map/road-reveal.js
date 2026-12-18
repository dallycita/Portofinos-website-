// @ts-check

import { prefersReducedMotion } from '../utils/environment.js';

const DETAIL_SOURCE = 'openmaptiles';
const REGIONAL_SOURCE = 'entorno-vias-regionales';
const FADE_MS = 580;

// La malla local se incorpora después de las rutas que la conectan.
const LINE_STAGES = new Map([
  ['limites', { regional: true, delay: 0 }],
  ['vias-mayores', { regional: true, delay: 0 }],
  ['rios', { regional: true, delay: 60 }],
  ['vias-secundarias', { regional: true, delay: 85 }],
  ['ferrocarril', { regional: false, delay: 140 }],
  ['vias-menores', { regional: false, delay: 140 }],
]);

/**
 * Conserva el trazado regional durante el vuelo. La versión de mayor detalle
 * gana opacidad cuando sus teselas ya están en pantalla, aunque lleguen tarde.
 * @param {import('maplibre-gl').StyleSpecification} style
 */
export function prepareRoadReveal(style) {
  const source = style.sources[DETAIL_SOURCE];
  if (source.type !== 'vector') {
    return () => {};
  }

  style.sources[REGIONAL_SOURCE] = { ...source, maxzoom: 9 };
  /** @type {Array<{ id: string, delay: number }>} */
  const regionalLayers = [];
  /** @type {Array<{ id: string, delay: number, opacity: import('maplibre-gl').DataDrivenPropertyValueSpecification<number> }>} */
  const detailLayers = [];

  style.layers = style.layers.flatMap((layer) => {
    const stage = LINE_STAGES.get(layer.id);
    if (layer.type !== 'line' || !stage) {
      return [layer];
    }

    const opacity = layer.paint?.['line-opacity'] ?? 1;
    detailLayers.push({ id: layer.id, opacity, delay: stage.delay });
    const detail = { ...layer, paint: { ...layer.paint, 'line-opacity': 0 } };
    if (!stage.regional) {
      return [detail];
    }

    const regional = {
      ...layer,
      id: `${layer.id}-regional`,
      source: REGIONAL_SOURCE,
    };
    regionalLayers.push({ id: regional.id, delay: stage.delay });
    return [regional, detail];
  });

  /** @param {import('maplibre-gl').Map} map */
  return (map) => {
    map.on('render', revealWhenReady);
    map.triggerRepaint();

    function revealWhenReady() {
      if (map.isMoving() || !map.isSourceLoaded(DETAIL_SOURCE)) {
        return;
      }

      map.off('render', revealWhenReady);
      const animated = !prefersReducedMotion();
      for (const { id, opacity, delay } of detailLayers) {
        map.setPaintProperty(id, 'line-opacity-transition', {
          duration: animated ? FADE_MS : 0,
          delay: animated ? delay : 0,
        });
        map.setPaintProperty(id, 'line-opacity', opacity);
      }
      for (const { id, delay } of regionalLayers) {
        map.setPaintProperty(id, 'line-opacity-transition', {
          duration: animated ? FADE_MS - 120 : 0,
          delay: animated ? delay + 120 : 0,
        });
        map.setPaintProperty(id, 'line-opacity', 0);
      }

      // Al terminar el fundido, el mapa vuelve a usar una sola fuente.
      map.once('idle', () => {
        for (const { id } of regionalLayers) {
          map.removeLayer(id);
        }
        map.removeSource(REGIONAL_SOURCE);
      });
    }
  };
}
