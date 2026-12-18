// @ts-check

/** @param {HTMLElement} header */
export function setupHeroScrollReveal(header) {
  const hero = document.querySelector('#inicio');
  if (!(hero instanceof HTMLElement)) return;

  hero.classList.add('hero--cinematic');
  header.classList.add('site-header--cinematic', 'site-header--over-hero');
  header.style.setProperty('--hero-nav-progress', '1');

  // La barra conserva su composición completa mientras la portada esté visible.
  // Después, el menú recupera su comportamiento habitual fuera de la portada.
  const observer = new IntersectionObserver(([entry]) => {
    header.classList.toggle('site-header--over-hero', entry.isIntersecting);
    if (entry.isIntersecting) header.classList.remove('site-header--hidden');
  });
  observer.observe(hero);
}
