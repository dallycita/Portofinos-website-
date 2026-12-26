// @ts-check

import security from '../assets/benefits/01-security.svg?raw';
import logistic from '../assets/benefits/02-logistic.svg?raw';
import flexibility from '../assets/benefits/03-flexibility.svg?raw';
import efficiency from '../assets/benefits/04-efficiency.svg?raw';

/** @type {Record<string, string>} */
const DRAWINGS = {
  shield: security,
  racks: logistic,
  modules: flexibility,
  performance: efficiency,
};

/** @type {Record<string, number>} */
const SEAL_RATIO = { shield: 0.85, racks: 0.75, modules: 0.8, performance: 0.7 };

/** @param {string} name @returns {number} Escala del icono dentro de la ilustración. */
export function sealRatio(name) {
  return SEAL_RATIO[name] ?? 0.8;
}

/** @param {string} name @returns {SVGSVGElement | null} Ilustración original del beneficio. */
export function createBenefitDrawing(name) {
  const drawing = DRAWINGS[name];
  if (!drawing) return null;

  const template = document.createElement('template');
  template.innerHTML = drawing.trim();
  const svg = template.content.firstElementChild;
  if (!(svg instanceof SVGSVGElement)) return null;
  svg.classList.add('benefit-drawing');
  svg.setAttribute('focusable', 'false');
  return svg;
}
