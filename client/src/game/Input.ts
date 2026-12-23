import { getSettings } from '../settings';
import { stage, toStage } from '../stage';
import { $ } from '../util';

const STICK_R = 48;

/** Merges keyboard + mouse and dual-thumb touch into one control state. */
export class Input {
  mx = 0; mz = 0;
  fire = false;
  /** Touch, and Space on a keyboard, aim automatically. */
  auto = true;
  mouse: { x: number; y: number } | null = null;
  /** A press not yet turned into a shot, so that the quickest tap still fires. */
  private tap: { auto: boolean; until: number } | null = null;
  private dashQ = false;
  private ultQ = false;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private touchFire = false;
  private mouseFire = false;
  private stop = new AbortController();

  constructor(root: HTMLElement) {
    const o = { signal: this.stop.signal };
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat && e.code.startsWith('Shift')) this.dashQ = true;
      if (!e.repeat && e.code === 'KeyE') this.ultQ = true;
      if (!e.repeat && e.code === 'Space') this.press(true);
      this.keys.add(e.code);
    }, o);
    addEventListener('keyup', (e) => this.keys.delete(e.code), o);
    addEventListener('blur', () => { this.keys.clear(); this.mouseFire = false; }, o);
    root.addEventListener('contextmenu', (e) => e.preventDefault(), o);

    // Mouse aiming on the arena itself.
    root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouse = toStage(e); }, o);
    root.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button === 0 && !(e.target as HTMLElement).closest('button')) { this.mouse = toStage(e); this.mouseFire = true; this.press(false); }
    }, o);
    addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') this.mouseFire = false; }, o);

    // Floating joystick: appears wherever the left thumb lands.
    const zone = $('#stickZone', root), base = $('#stick', root), knob = $('#knob', root);
    let id = -1, ox = 0, oy = 0;
    const place = (x: number, y: number) => { base.style.left = `${x}px`; base.style.top = `${y}px`; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const p = toStage(e), dx = p.x - ox, dy = p.y - oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, STICK_R / d);
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      const m = Math.min(1, d / STICK_R);
      this.stick = m < 0.15 ? { x: 0, y: 0 } : { x: (dx / d) * m, y: (dy / d) * m };
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      this.stick = { x: 0, y: 0 };
      knob.style.transform = '';
      base.style.left = base.style.top = '';
    };
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || id !== -1) return;
      id = e.pointerId;
      zone.setPointerCapture(id);
      const p = toStage(e);
      ox = Math.max(70, p.x); oy = Math.min(stage.h - 70, p.y);
      place(ox, oy);
      move(e);
    }, o);
    zone.addEventListener('pointermove', move, o);
    zone.addEventListener('pointerup', end, o);
    zone.addEventListener('pointercancel', end, o);

    const button = (sel: string, down: () => void, up?: () => void) => {
      const b = $(sel, root);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); down(); }, o);
      for (const ev of ['pointerup', 'pointercancel'] as const) b.addEventListener(ev, () => { b.classList.remove('down'); up?.(); }, o);
    };
    button('#bFire', () => { this.touchFire = true; this.press(true); }, () => { this.touchFire = false; });
    button('#bDash', () => { this.dashQ = true; });
    button('#bUlt', () => { this.ultQ = true; });
  }

  private press(auto: boolean) { this.tap = { auto: auto && getSettings().autoAim, until: performance.now() + 350 }; }
  /** Call when the weapon has fired. */
  fired() { this.tap = null; }

  poll() {
    const k = (...c: string[]) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let x = this.stick.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
    let y = this.stick.y + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
    const d = Math.max(1, Math.hypot(x, y));
    x /= d; y /= d;
    this.mx = x; this.mz = y;
    const autoAim = getSettings().autoAim;
    const autoFire = this.touchFire || this.keys.has('Space');
    this.fire = autoFire || this.mouseFire;
    this.auto = autoAim && (autoFire || !this.mouse);
    if (this.tap && performance.now() > this.tap.until) this.tap = null;
    if (this.tap && !this.fire) { this.fire = true; this.auto = autoAim && this.tap.auto; }
  }
  /** One-shot presses, consumed by the next command. */
  take() {
    const r = { dash: this.dashQ, ult: this.ultQ };
    this.dashQ = this.ultQ = false;
    return r;
  }
  dispose() { this.stop.abort(); }
}
