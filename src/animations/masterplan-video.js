// @ts-check

/**
 * El video conserva su tiempo durante los cambios de fase. Solo se solicita
 * cuando el escenario se aproxima y se pausa fuera de vista.
 * @param {HTMLVideoElement} video
 * @param {HTMLElement} stage
 */
export function setupMasterplanVideo(video, stage) {
  let visible = false;
  video.defaultMuted = true;
  video.muted = true;

  function syncPlayback() {
    if (!visible || document.hidden) {
      video.pause();
      return;
    }

    if (!video.getAttribute('src') && video.dataset.src) {
      const poster = video.previousElementSibling;
      if (poster instanceof HTMLImageElement) {
        video.poster = poster.currentSrc || poster.src;
      }
      video.src = video.dataset.src;
    }
    if (!video.error) {
      video.play().catch(() => {});
    }
  }

  const show = () => video.classList.add('masterplan__video--playing');
  const fallback = () => video.classList.remove('masterplan__video--playing');
  video.addEventListener('playing', show);
  video.addEventListener('error', fallback);
  document.addEventListener('visibilitychange', syncPlayback);

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.12;
      syncPlayback();
    },
    { threshold: 0.12 }
  );
  observer.observe(stage);

  return () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', syncPlayback);
    video.removeEventListener('playing', show);
    video.removeEventListener('error', fallback);
    video.pause();
    fallback();
  };
}
