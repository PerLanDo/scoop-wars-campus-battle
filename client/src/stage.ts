import { $ } from './util';

/**
 * The game is laid out on a stage 540 units tall and 960-1300 units wide, then scaled to fit.
 * #wrap stays in normal flow with an explicit pixel size: some mobile WebViews report a 0px
 * viewport height, which collapses fixed/100dvh layouts (see HANDOFF.md, Known Gotchas).
 */
export const stage = { w: 960, h: 540, scale: 1 };
const listeners: (() => void)[] = [];
export const onResize = (fn: () => void) => { listeners.push(fn); fn(); };

function fit() {
  const vw = document.documentElement.clientWidth || window.innerWidth || 960;
  const vh = window.innerHeight || (vw * 9) / 16;
  stage.w = Math.round(Math.min(1300, Math.max(960, (540 * vw) / vh)));
  stage.scale = Math.min(vw / stage.w, vh / stage.h);
  const wrap = $('#wrap'), el = $('#stage');
  wrap.style.width = `${stage.w * stage.scale}px`;
  wrap.style.height = `${stage.h * stage.scale}px`;
  el.style.width = `${stage.w}px`;
  el.style.transform = `scale(${stage.scale})`;
  document.body.classList.toggle('portrait', vh > vw);
  listeners.forEach((fn) => fn());
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 250));
fit();

/** Converts a pointer position to stage units. */
export function toStage(e: { clientX: number; clientY: number }) {
  const r = $('#stage').getBoundingClientRect();
  return { x: (e.clientX - r.left) / stage.scale, y: (e.clientY - r.top) / stage.scale };
}

export function goFullscreen() {
  const el = document.documentElement;
  el.requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => { /* iPhones have no fullscreen API; the stage already fits the viewport */ });
}
