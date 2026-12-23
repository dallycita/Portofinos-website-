// @ts-check

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setupMasterplanVideo } from './masterplan-video.js';
import {
  MASTERPLAN_CAMERA,
  MASTERPLAN_IMAGE,
  MASTERPLAN_PHASES,
  MASTERPLAN_PHONE_SPAN,
} from '../data/masterplan.js';

gsap.registerPlugin(ScrollTrigger);

const SCRUB_SECONDS = 0.7;
const SCROLL_DISTANCE = { wide: 3, compact: 2.35 };
const COMPACT_VIEW = '(max-width: 64rem) and (orientation: portrait)';
/** En teléfono el encuadre se mide por el ancho de la toma, no por cobertura. */
const PHONE_VIEW = '(max-width: 40rem) and (orientation: portrait)';
const LINK_REVEAL_AT = 0.885;
/** Aire mínimo entre un rótulo de fase y el bloque editorial, en píxeles. */
const LABEL_CLEARANCE = 10;

/**
 * Revela de arriba abajo el rótulo, las líneas y los datos de un capítulo.
 * @param {gsap.core.Timeline} timeline
 * @param {Element} chapter
 * @param {number} start
 * @param {number} [end]
 */
function animateChapter(timeline, chapter, start, end) {
  const [eyebrow, ...lines] = chapter.querySelectorAll('.masterplan__reveal');
  timeline.fromTo(
    eyebrow,
    { opacity: 0, yPercent: 105 },
    {
      opacity: 1,
      yPercent: 0,
      duration: 0.045,
      ease: 'power2.out',
    },
    start
  );
  timeline.fromTo(
    lines,
    { opacity: 0, yPercent: 108 },
    {
      opacity: 1,
      yPercent: 0,
      duration: 0.05,
      stagger: 0.014,
      ease: 'power2.out',
    },
    start + 0.025
  );

  if (end !== undefined) {
    timeline.to(
      chapter.querySelectorAll('.masterplan__reveal'),
      {
        opacity: 0,
        yPercent: -108,
        duration: 0.043,
        stagger: 0.006,
        ease: 'power2.in',
      },
      end
    );
  }
}

/**
 * Monta el recorrido, con una versión estática en movimiento reducido.
 * @returns {() => void} Limpieza para desmontar la sección.
 */
export function setupMasterplanScroll() {
  const section = document.querySelector('.masterplan');
  const stage = section?.querySelector('.masterplan__stage');
  const front = section?.querySelector('.masterplan__front');
  const frontImage = front?.querySelector('img');
  const video = section?.querySelector('.masterplan__video');
  const leadersSvg = section?.querySelector('.masterplan__leaders');
  const plane = section?.querySelector('.masterplan__plane');
  const progress = section?.querySelector('.masterplan__progress span');
  const link = section?.querySelector('.masterplan__link');
  if (
    !section ||
    !(stage instanceof HTMLElement) ||
    !(video instanceof HTMLVideoElement) ||
    !(leadersSvg instanceof SVGSVGElement) ||
    !(plane instanceof HTMLElement) ||
    !progress ||
    !(link instanceof HTMLAnchorElement)
  ) {
    return () => {};
  }

  const labels = Array.from(section.querySelectorAll('.masterplan__label')).filter(
    (label) => label instanceof HTMLElement
  );
  const chapters = Array.from(section.querySelectorAll('.masterplan__chapter'));
  const outlines = Array.from(section.querySelectorAll('.masterplan__outline'));
  const [outlineOne, outlineTwo] = outlines;
  const [labelOne, labelTwo] = labels;
  const strokes = section.querySelectorAll(
    '.masterplan__stroke, .masterplan__stroke-back'
  );
  const leaders = Array.from(leadersSvg.querySelectorAll('.masterplan__leader'))
    .filter((group) => group instanceof SVGGElement)
    .map((group) => ({
      group,
      point: group.querySelector('circle'),
      lines: Array.from(group.querySelectorAll('polyline')),
    }));
  const [leaderOne, leaderTwo] = leaders;
  const initialLeaderView = leadersSvg.getAttribute('viewBox') ?? '';
  const initialLeaders = leaders.map(({ point, lines }) => ({
    x: point?.getAttribute('cx') ?? '',
    y: point?.getAttribute('cy') ?? '',
    points: lines[0].getAttribute('points') ?? '',
  }));

  const media = gsap.matchMedia();
  media.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      compact: COMPACT_VIEW,
      phone: PHONE_VIEW,
    },
    (context) => {
      if (!context.conditions?.motion) {
        return;
      }

      const overviewChapter = section.querySelector('.masterplan__chapter--overview');
      const compact = window.matchMedia(COMPACT_VIEW).matches;
      const phone = window.matchMedia(PHONE_VIEW).matches;
      const layout = phone ? 'phone' : compact ? 'compact' : 'focus';
      const camera = { ...MASTERPLAN_CAMERA.entry[layout] };
      const {
        width: mediaWidth,
        height: mediaHeight,
        frameLeft,
        frameWidth,
        frameHeight,
      } = MASTERPLAN_IMAGE;
      let viewport = {
        width: 0,
        height: 0,
        baseScale: 1,
        labelMargin: 20,
        labelFloor: Infinity,
        labels: [{ width: 0, height: 0 }],
      };
      let linkActive = false;

      section.classList.add('masterplan--animated');
      link.tabIndex = -1;
      const releaseVideo = setupMasterplanVideo(video, stage);

      const draw = () => {
        const scale = viewport.baseScale * camera.scale;
        const minX = viewport.width - (frameLeft + frameWidth) * scale;
        const maxX = -frameLeft * scale;
        const minY = viewport.height - frameHeight * scale;
        const x = Math.min(
          maxX,
          Math.max(minX, viewport.width * camera.screenX - camera.x * scale)
        );
        const y = Math.min(
          0,
          Math.max(minY, viewport.height * camera.screenY - camera.y * scale)
        );
        plane.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

        labels.forEach((label, index) => {
          const phase = MASTERPLAN_PHASES[index];
          const tag = compact ? phase.compactLabel : phase.label;
          const bounds = viewport.labels[index];
          const pointX = x + phase.anchor.x * scale;
          const pointY = y + phase.anchor.y * scale;
          const labelX = gsap.utils.clamp(
            viewport.labelMargin,
            viewport.width - bounds.width - viewport.labelMargin,
            x + tag.x * scale
          );
          const labelY = Math.max(
            bounds.height,
            Math.min(
              viewport.height - bounds.height,
              viewport.labelFloor,
              y + tag.y * scale
            )
          );
          const connection =
            pointX < labelX + bounds.width / 2 ? labelX : labelX + bounds.width;
          const elbow = connection + (pointX < connection ? -1 : 1) * 19;
          const vertices = `${pointX},${pointY} ${elbow},${labelY} ${connection},${labelY}`;

          label.style.translate = `${labelX}px ${labelY}px`;
          if (
            pointX < 0 ||
            pointX > viewport.width ||
            pointY < 0 ||
            pointY > viewport.height
          ) {
            label.style.visibility = 'hidden';
            leaders[index].group.style.visibility = 'hidden';
          } else {
            label.style.removeProperty('visibility');
            leaders[index].group.style.removeProperty('visibility');
          }
          for (const line of leaders[index].lines) {
            line.setAttribute('points', vertices);
          }
          leaders[index].point?.setAttribute('cx', String(pointX));
          leaders[index].point?.setAttribute('cy', String(pointY));
        });
      };

      const measure = () => {
        const { clientWidth: width, clientHeight: height } = stage;
        viewport = {
          width,
          height,
          // En teléfono manda el ancho de la toma; en el resto, la cobertura.
          baseScale: phone
            ? width / MASTERPLAN_PHONE_SPAN
            : Math.max(width / frameWidth, height / frameHeight),
          labelMargin: gsap.utils.clamp(20, 68, width * 0.048),
          // En teléfono el rótulo nunca baja al bloque editorial: por encima de
          // él hay sitio y la línea de guía sigue uniéndolo con su nave.
          labelFloor:
            phone && overviewChapter
              ? overviewChapter.getBoundingClientRect().top -
                stage.getBoundingClientRect().top -
                LABEL_CLEARANCE
              : Infinity,
          labels: labels.map((label) => ({
            width: label.offsetWidth,
            height: label.offsetHeight,
          })),
        };
        leadersSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        draw();
      };

      plane.style.width = `${mediaWidth}px`;
      plane.style.height = `${mediaHeight}px`;
      measure();

      const timeline = gsap.timeline({
        onUpdate: () => {
          draw();
          const tabAvailable =
            timeline.time() >= LINK_REVEAL_AT || link === document.activeElement;
          if (tabAvailable !== linkActive) {
            linkActive = tabAvailable;
            link.tabIndex = linkActive ? 0 : -1;
          }
        },
      });

      timeline.fromTo(
        progress,
        { scaleX: 0 },
        { scaleX: 1, duration: 1, ease: 'none' },
        0
      );
      if (front && frontImage) {
        timeline.fromTo(
          front,
          { '--front-edge': '110%' },
          {
            '--front-edge': '-9%',
            duration: 0.19,
            ease: 'sine.inOut',
          },
          0.115
        );
        timeline.fromTo(
          frontImage,
          { scale: 1.07, yPercent: 0 },
          {
            scale: 1,
            yPercent: -8,
            duration: 0.24,
            ease: 'sine.inOut',
          },
          0.075
        );
      }
      for (const state of [
        MASTERPLAN_CAMERA.overview,
        MASTERPLAN_CAMERA.phaseOne,
        MASTERPLAN_CAMERA.phaseTwo,
      ]) {
        timeline.to(
          camera,
          { ...state[layout], duration: state.to - state.from, ease: 'sine.inOut' },
          state.from
        );
      }

      const leaderLines = leaders.flatMap(({ lines }) => lines);
      const anchorPoints = leaders.map(({ point }) => point).filter(Boolean);

      gsap.set([...strokes, ...leaderLines], {
        attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 },
      });
      gsap.set([...labels, ...anchorPoints], { opacity: 0 });
      timeline.to(
        strokes,
        {
          duration: 0.075,
          stagger: { each: 0.012, grid: [2, 2], from: 0, axis: 'y' },
          attr: { 'stroke-dashoffset': 0 },
          ease: 'power1.inOut',
        },
        0.293
      );
      timeline.to(anchorPoints, { opacity: 1, duration: 0.026, stagger: 0.009 }, 0.326);
      timeline.to(
        leaderLines,
        {
          duration: 0.052,
          stagger: { each: 0.008, grid: [2, 2], from: 0, axis: 'y' },
          attr: { 'stroke-dashoffset': 0 },
          ease: 'power1.inOut',
        },
        0.341
      );
      timeline.to(
        labels,
        { duration: 0.041, stagger: 0.012, opacity: 1, ease: 'sine.out' },
        0.368
      );

      timeline.to(
        [outlineTwo, labelTwo, leaderTwo.group],
        { opacity: 0.22, duration: 0.13, ease: 'sine.inOut' },
        0.45
      );
      timeline.to(
        [labelTwo, leaderTwo.group],
        { opacity: 0, duration: 0.065, ease: 'sine.inOut' },
        0.55
      );
      timeline.to(
        outlineOne,
        { opacity: 0.29, duration: 0.16, ease: 'sine.inOut' },
        0.655
      );
      timeline.to(
        [labelOne, leaderOne.group],
        { opacity: 0, duration: 0.14, ease: 'sine.inOut' },
        0.663
      );
      timeline.to(
        [outlineTwo, labelTwo, leaderTwo.group],
        { opacity: 1, duration: 0.18, ease: 'sine.inOut' },
        0.675
      );
      timeline.to(
        [outlineOne, outlineTwo, labelTwo, leaderTwo.group],
        {
          opacity: 0.26,
          duration: 0.075,
          ease: 'sine.inOut',
        },
        0.925
      );

      animateChapter(timeline, chapters[0], 0.278, 0.435);
      animateChapter(timeline, chapters[1], 0.507, 0.648);
      animateChapter(timeline, chapters[2], 0.745);

      const trigger = ScrollTrigger.create({
        animation: timeline,
        trigger: section,
        start: 'top top',
        end: () =>
          `+=${Math.round(stage.clientHeight * SCROLL_DISTANCE[compact ? 'compact' : 'wide'])}`,
        pin: stage,
        pinSpacing: true,
        scrub: SCRUB_SECONDS,
        onRefresh: measure,
      });

      const resize = new ResizeObserver(measure);
      resize.observe(stage);
      labels.forEach((label) => resize.observe(label));

      return () => {
        resize.disconnect();
        releaseVideo();
        trigger.kill();
        timeline.kill();
        section.classList.remove('masterplan--animated');
        plane.style.removeProperty('transform');
        plane.style.removeProperty('width');
        plane.style.removeProperty('height');
        leadersSvg.setAttribute('viewBox', initialLeaderView);
        labels.forEach((label, index) => {
          label.style.removeProperty('translate');
          label.style.removeProperty('visibility');
          const { group, point, lines } = leaders[index];
          const initial = initialLeaders[index];
          group.style.removeProperty('visibility');
          point?.setAttribute('cx', initial.x);
          point?.setAttribute('cy', initial.y);
          for (const line of lines) {
            line.setAttribute('points', initial.points);
          }
        });
        link.removeAttribute('tabindex');
      };
    }
  );

  return () => media.revert();
}
