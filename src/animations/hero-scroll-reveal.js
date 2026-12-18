// @ts-check

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SCRUB_SECONDS = 0.38;
const NARROW = '(max-width: 48rem)';
const COMMERCIAL_READY = 0.83;

/** @param {HTMLElement} header */
export function setupHeroScrollReveal(header) {
  const hero = document.querySelector('#inicio');
  const media = hero?.querySelector('.hero__media');
  const group = hero?.querySelector('.hero__inner');
  const actions = hero?.querySelector('.hero__actions');
  const utility = header.querySelector('.site-header__utility');

  if (
    !(hero instanceof HTMLElement) ||
    !(utility instanceof HTMLElement) ||
    !(actions instanceof HTMLElement) ||
    !(media instanceof HTMLElement) ||
    !group
  ) {
    return () => {};
  }

  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    hero.classList.add('hero--cinematic');
    header.classList.add('site-header--cinematic', 'site-header--over-hero');
    actions.inert = true;
    utility.inert = true;

    const narrow = window.matchMedia(NARROW);
    const viewportHeight = () => document.documentElement.clientHeight;
    const camera = { progress: 0 };
    let mediaTravel = 0;
    const drawMedia = () => {
      const progress = gsap.utils.clamp(0, 1, camera.progress);
      media.style.translate = `0 ${-mediaTravel * progress}px`;
    };
    const measure = () => {
      header.style.setProperty('--hero-utility-height', `${utility.offsetHeight}px`);
      // El inset es la reserva real del video aun cuando el pin cambia de posición.
      mediaTravel = Math.max(0, -parseFloat(getComputedStyle(media).bottom) - 1);
      drawMedia();
    };
    measure();

    const timeline = gsap.timeline({
      onUpdate() {
        drawMedia();
        const progress = timeline.time();
        const showActions =
          progress >= COMMERCIAL_READY || actions.contains(document.activeElement);
        const showUtility = progress >= 0.59 || utility.contains(document.activeElement);
        if (actions.inert === showActions) actions.inert = !showActions;
        if (utility.inert === showUtility) utility.inert = !showUtility;
        hero.classList.toggle('hero--commercial', showActions);
      },
    });
    timeline.fromTo(
      header,
      { '--hero-nav-progress': 0 },
      {
        '--hero-nav-progress': 1,
        duration: 0.64,
        ease: 'sine.inOut',
      },
      0.025
    );
    timeline.fromTo(
      group,
      { yPercent: 100 },
      {
        yPercent: 0,
        duration: 0.87,
        ease: 'sine.inOut',
      },
      0.035
    );
    timeline.to(camera, { progress: 1, duration: 1, ease: 'sine.inOut' }, 0);
    /** @param {ScrollTrigger} self */
    const syncHeader = (self) => {
      const inHero = self.progress < 1;
      header.classList.toggle('site-header--over-hero', inHero);
      if (inHero) header.classList.remove('site-header--hidden');
    };
    const trigger = ScrollTrigger.create({
      animation: timeline,
      trigger: hero,
      pin: true,
      start: 'top top',
      end: () => `+=${Math.round(viewportHeight() * (narrow.matches ? 1.18 : 1.48))}`,
      scrub: SCRUB_SECONDS,
      onRefreshInit: measure,
      onRefresh: syncHeader,
      onUpdate: syncHeader,
    });

    return () => {
      trigger.kill();
      timeline.kill();
      hero.classList.remove('hero--cinematic', 'hero--commercial');
      header.classList.remove('site-header--cinematic', 'site-header--over-hero');
      media.style.removeProperty('translate');
      actions.inert = false;
      utility.inert = false;
      header.style.removeProperty('--hero-utility-height');
    };
  });

  return () => motion.revert();
}
