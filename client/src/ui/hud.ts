import { COLLEGES } from '../../../shared/colleges';
import type { Snapshot } from '../../../shared/protocol';
import { ARENA_R, BASES, DASH_COOLDOWN, MAX_HP, domeRadius } from '../../../shared/world';
import type { Engine } from '../game/Engine';
import type { FighterView } from '../game/Entities';
import { net } from '../net';
import { stage } from '../stage';
import { $, asset, esc, fighterId, isTouch, offline, portrait } from '../util';
import { ICON } from './icons';
import { muteButton } from './screens';

const crest = (i: number) => asset(`crest-${COLLEGES[i].id.toLowerCase()}`);
interface Float { el: HTMLElement; x: number; z: number; life: number; dx: number; still?: boolean }

/** DOM overlay for the battle: bars, scoreboard, minimap, ticker, touch controls. */
export class HUD {
  readonly root = document.createElement('section');
  private plates = new Map<number, { el: HTMLElement; hp: HTMLElement; text: string }>();
  private floats: Float[] = [];
  private map: CanvasRenderingContext2D;
  private bannerTimer = 0;
  private headline = 0; // time until which the current headline must stay up
  private lastBoard = '';
  private views: Map<number, FighterView> | null = null;
  private snap: Snapshot | null = null;

  constructor() {
    this.root.className = `hud ${isTouch ? 'touch' : 'desk'}`;
    this.root.innerHTML = `
      <div id="hurt"></div><div id="plates"></div><div id="floats"></div>
      <div class="me"><img alt="" /><div><b class="nm"></b><div class="bar hp"><i></i><span></span></div><div class="bar ult"><i></i></div></div></div>
      <div class="clock">2:00</div><ol class="board"></ol>
      <div class="side"><canvas width="236" height="236"></canvas><div class="meta"><span class="perf"></span><button class="snd"></button></div></div>
      <div class="feed"></div>
      <div class="banner"><b></b><span></span></div>
      <div class="stamp"></div><div class="objective"></div>
      <div class="ticker"><b>Silahis</b><p>Live from the broadcast tower</p></div>
      <div id="stickZone"><div id="stick"><div id="knob"></div></div></div>
      <div class="acts">
        <button id="bUlt"><i></i>${ICON.special}<span>Special</span><kbd>E</kbd></button>
        <button id="bDash"><i></i>${ICON.dash}<span>Dash</span><kbd>Shift</kbd></button>
        <button id="bFire"><i></i>${ICON.fire}<span>Fire</span><kbd>Click</kbd></button>
      </div>`;
    $('#ui').replaceChildren(this.root);
    this.map = $<HTMLCanvasElement>('.side canvas', this.root).getContext('2d')!;
    muteButton($('.snd', this.root));
  }

  private q<T extends HTMLElement = HTMLElement>(s: string) { return $<T>(s, this.root); }

  update(s: Snapshot, own: number, dashCd: number, fps: number, views: Map<number, FighterView>) {
    this.views = views; this.snap = s;
    const f = s.f.find((q) => q.i === own);
    const left = s.phase === 'countdown' ? 120 : Math.ceil(s.left);
    const clock = this.q('.clock');
    clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    clock.classList.toggle('late', s.phase === 'playing' && left <= 15);
    this.q('.perf').textContent = `${Math.round(fps)} fps${offline ? '' : `  ${net.ping} ms`}`;

    const board = [...s.f].sort((a, b) => b.score - a.score || b.pubs - a.pubs || b.kos - a.kos);
    const key = board.map((b) => `${b.i}:${b.score}`).join();
    if (key !== this.lastBoard) {
      this.lastBoard = key;
      this.q('.board').innerHTML = board.map((b, k) => `<li class="${b.i === own ? 'you' : ''}" style="--trim:${COLLEGES[b.i].trim}"><em>${k + 1}</em><img src="${crest(b.i)}" alt="" /><span>${COLLEGES[b.i].id}</span><b>${b.score}</b></li>`).join('');
    }
    if (f) {
      const c = COLLEGES[own], img = this.q<HTMLImageElement>('.me img');
      if (!img.getAttribute('src')) {
        img.src = portrait(fighterId(c.id, f.female));
        this.root.style.cssText = `--c:${c.color};--trim:${c.trim};--glow:${c.glow}`;
        this.q('.nm').textContent = f.n;
      }
      this.q('.hp i').style.width = `${(f.hp / MAX_HP) * 100}%`;
      this.q('.hp').classList.toggle('low', f.hp < MAX_HP * 0.3);
      this.q('.hp span').textContent = String(f.hp);
      this.q('.ult i').style.width = `${f.ult}%`;
      const ult = this.q('#bUlt');
      ult.style.setProperty('--p', `${f.ult}%`);
      ult.classList.toggle('full', f.ult >= 100);
      $('span', ult).textContent = f.ult >= 100 ? 'Special' : `${f.ult}%`;
      const dash = this.q('#bDash');
      dash.style.setProperty('--p', `${100 - (dashCd / DASH_COOLDOWN) * 100}%`);
      dash.classList.toggle('full', dashCd <= 0);
      const obj = this.q('.objective');
      obj.textContent = s.phase !== 'playing' ? '' : f.dead > 0 ? `Out of print! Back in ${Math.ceil(f.dead)}` : f.carry ? `Carry the Scoop to your dome · ${Math.round(Math.hypot(BASES[own].x - f.x, BASES[own].z - f.z))} m` : '';
      this.root.classList.toggle('dead', s.phase === 'playing' && f.dead > 0);
      obj.classList.toggle('show', !!obj.textContent);
    }
    this.drawMap(s, own);
  }

  /** Per-frame overlay that must track the 3D camera. */
  frame(engine: Engine, dt: number) {
    for (const f of this.snap?.f ?? []) {
      const v = this.views?.get(f.i);
      if (!v) continue;
      let p = this.plates.get(f.i);
      if (!p) {
        const el = document.createElement('div');
        el.className = 'plate';
        el.style.setProperty('--trim', COLLEGES[f.i].trim);
        el.style.setProperty('--glow', COLLEGES[f.i].glow);
        el.innerHTML = '<span></span><div><i></i></div>';
        this.q('#plates').append(el);
        p = { el, hp: $('i', el), text: '' };
        this.plates.set(f.i, p);
      }
      const text = `${COLLEGES[f.i].id} · ${f.n}`;
      if (p.text !== text) { p.text = text; $('span', p.el).innerHTML = f.bot ? COLLEGES[f.i].id : esc(text); }
      const at = engine.project(v.pos.x, f.carry ? 6.1 : 5.1, v.pos.z);
      const on = f.dead <= 0 && at.x > -40 && at.x < stage.w + 40 && at.y > 0 && at.y < stage.h;
      p.el.style.display = on ? '' : 'none';
      p.el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
      p.hp.style.width = `${(f.hp / MAX_HP) * 100}%`;
    }
    this.floats = this.floats.filter((f) => {
      f.life -= dt;
      if (f.life <= 0) { f.el.remove(); return false; }
      const at = engine.project(f.x, f.still ? 1.7 : 4 + (1 - f.life) * 2.4, f.z);
      f.el.style.transform = `translate(${(at.x + f.dx).toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
      f.el.style.opacity = String(Math.min(1, f.life * 3));
      return true;
    });
  }

  float(x: number, z: number, text: string, kind: 'good' | 'good strong' | 'bad' | 'heal' | 'gold') {
    if (this.floats.length > 28) this.floats.shift()!.el.remove();
    const el = document.createElement('b');
    el.className = kind;
    el.textContent = text;
    this.q('#floats').append(el);
    this.floats.push({ el, x, z, life: 1, dx: kind === 'gold' ? 0 : (Math.random() - 0.5) * 44 });
  }

  /** Crossed lines over a rival we have just hit. */
  marker(x: number, z: number, strong: boolean) {
    if (this.floats.length > 28) this.floats.shift()!.el.remove();
    const el = document.createElement('b');
    el.className = strong ? 'mark strong' : 'mark';
    this.q('#floats').append(el);
    this.floats.push({ el, x, z, life: 0.25, dx: 0, still: true });
  }
  /** The Fire button jumps, then fills up again while the weapon reloads. */
  fired(seconds: number) {
    const b = this.q('#bFire');
    b.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    b.animate([{ scale: 0.9 }, { scale: 1 }], { duration: 130, easing: 'ease-out' });
    if (seconds > 0.3) $('i', b).animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: seconds * 1000 });
  }

  private drawMap(s: Snapshot, own: number) {
    const g = this.map, R = 118, k = (R - 6) / (ARENA_R + 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 236, 236);
    g.translate(R, R);
    const dot = (x: number, z: number, r: number, fill: string, stroke?: string) => {
      g.beginPath(); g.arc(x * k, z * k, r, 0, 7); g.fillStyle = fill; g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); }
    };
    dot(0, 0, R - 4, '#2f4a24e6', '#ffffff55');
    dot(0, 0, 12 * k, '#D6C7A9');
    for (const f of s.f) dot(BASES[f.i].x, BASES[f.i].z, domeRadius(f.pubs) * k, `${COLLEGES[f.i].glow}77`, COLLEGES[f.i].glow);
    dot(0, 0, 7, '#8B0000');
    for (const [, x, z] of s.s) dot(x, z, 6, '#ffd54a', '#7a4d00');
    for (const f of s.f) if (f.dead <= 0) dot(f.x, f.z, f.i === own ? 9 : 7, f.i === own ? '#ffffff' : COLLEGES[f.i].glow, f.carry ? '#ffd54a' : '#0b1220');
  }

  /** `keep` headlines (lead changes) stay up long enough to be read. */
  news(i: number, text: string, keep = false) {
    const now = performance.now();
    if (now < this.headline && !keep) return;
    this.headline = now + (keep ? 2600 : 900);
    const c = COLLEGES[i], p = this.q('.ticker p');
    p.innerHTML = `<em style="color:${c.trim}">${esc(c.pub)}</em> ${esc(text)}`;
    p.classList.remove('in');
    void p.offsetWidth; // restart the slide-in
    p.classList.add('in');
  }

  ko(by: number, victim: number) {
    const el = document.createElement('div');
    el.innerHTML = `<img src="${crest(by)}" alt="${COLLEGES[by].id}" /> knocked out <img src="${crest(victim)}" alt="${COLLEGES[victim].id}" />`;
    const feed = this.q('.feed');
    feed.prepend(el);
    while (feed.children.length > 3) feed.lastChild!.remove();
    setTimeout(() => el.remove(), 4000);
  }

  banner(big: string, small: string, ms = 0) {
    this.q('.banner b').textContent = big;
    this.q('.banner span').textContent = small;
    this.q('.banner').classList.add('show');
    clearTimeout(this.bannerTimer);
    if (ms) this.bannerTimer = window.setTimeout(() => this.clearBanner(), ms);
  }
  /** Rubber-stamp headline for our own knockouts. */
  stamp(text: string) {
    const el = this.q('.stamp');
    el.textContent = text;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }
  clearBanner() { this.q('.banner').classList.remove('show'); }

  hurt() {
    const el = this.q('#hurt');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }
  nudgeUlt() {
    const el = this.q('#bUlt');
    el.classList.remove('no');
    void el.offsetWidth;
    el.classList.add('no');
  }
}
