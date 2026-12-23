import { COLLEGES } from '../../../shared/colleges';
import { POWERS } from '../../../shared/powers';
import type { Snapshot } from '../../../shared/protocol';
import { ARENA_R, BASES, DASH_COOLDOWN, MAX_HP, domeRadius } from '../../../shared/world';
import type { Engine } from '../game/Engine';
import type { FighterView } from '../game/Entities';
import { net } from '../net';
import { stage } from '../stage';
import { $, asset, esc, fighterId, isTouch, offline, portrait } from '../util';
import { ICON } from './icons';
import { muteButton, openSettings } from './screens';

const crest = (i: number) => asset(`crest-${COLLEGES[i].id.toLowerCase()}`);
const TIER_PRIO: Record<string, number> = { first: 2, double: 2, triple: 3, shutdown: 4, rampage: 5 };
interface Float { el: HTMLElement; x: number; z: number; life: number; dx: number; still?: boolean }
interface AnnounceItem { title: string; sub: string; by: number; victim?: number; tier: string }

/** DOM overlay for the battle: bars, scoreboard, minimap, ticker, touch controls. */
export class HUD {
  readonly root = document.createElement('section');
  private plates = new Map<number, { el: HTMLElement; hp: HTMLElement; text: string }>();
  private floats: Float[] = [];
  private map: CanvasRenderingContext2D;
  private bannerTimer = 0;
  private announceHideTimer = 0;
  private announceClearTimer = 0;
  private announceTier = '';
  private announceQueue: AnnounceItem[] = [];
  private koFlashTimer = 0;
  private ultReadyTimer = 0;
  private finishSplashTimer = 0;
  private lastFinalSec = 0;
  private headline = 0; // time until which the current headline must stay up
  private lastBoard = '';
  private lastBuffs = '';
  private views: Map<number, FighterView> | null = null;
  private snap: Snapshot | null = null;

  constructor() {
    this.root.id = 'hud';
    this.root.className = `hud ${isTouch ? 'touch' : 'desk'}`;
    this.root.innerHTML = `
      <div id="hurt"></div><div id="koFlash" aria-hidden="true"><span>ELIMINATED</span></div><div id="finalVignette" aria-hidden="true"></div><div id="finalCount" aria-hidden="true"></div><div id="finishSplash" aria-hidden="true"><b>PRESS DEADLINE!</b><span>Tallying final edition…</span></div><div id="plates"></div><div id="floats"></div>
      <div class="me"><img alt="" /><div><b class="nm"></b><div class="bar hp"><i></i><span></span></div><div class="bar ult"><i></i></div></div></div>
      <div class="buffs" aria-live="polite"></div>
      <div class="clock">2:00</div><ol class="board"></ol>
      <div class="side"><canvas width="236" height="236"></canvas><div class="meta"><span class="perf"></span><button class="snd"></button><button class="cfg" title="Settings" aria-label="Settings">${ICON.gear}</button></div></div>
      <div class="feed"></div>
      <div id="mlbbAnnounce" aria-live="polite"></div>
      <div class="banner"><b></b><span></span></div>
      <div class="stamp"></div><div class="objective"></div>
      <div class="ticker"><b>Silahis</b><p>Live from the broadcast tower</p></div>
      <div id="stickZone"><div id="stick"><div id="knob"></div></div></div>
      <div class="ult-toast" aria-hidden="true">SPECIAL READY!</div>
      <div class="acts">
        <button id="bUlt"><i></i>${ICON.special}<span>Special</span><kbd>E</kbd></button>
        <button id="bDash"><i></i>${ICON.dash}<span>Dash</span><kbd>Shift</kbd></button>
        <button id="bFire"><i></i>${ICON.fire}<span>Fire</span><kbd>Click</kbd></button>
      </div>`;
    $('#ui').replaceChildren(this.root);
    this.map = $<HTMLCanvasElement>('.side canvas', this.root).getContext('2d')!;
    muteButton($('.snd', this.root));
    const cfg = $('.cfg', this.root);
    cfg.addEventListener('pointerdown', (e) => e.stopPropagation());
    cfg.addEventListener('click', (e) => {
      e.stopPropagation();
      openSettings();
    });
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

      const active: { key: string; icon: string; label: string; color: string; glow: string }[] = [];
      if (f.dead <= 0) {
        if (f.shield) active.push({ key: 'shield', icon: POWERS.shield.icon, label: POWERS.shield.short, color: POWERS.shield.color, glow: POWERS.shield.glow });
        if (f.power) active.push({ key: 'power', icon: POWERS.power.icon, label: POWERS.power.short, color: POWERS.power.color, glow: POWERS.power.glow });
        if (f.rapid) active.push({ key: 'rapid', icon: POWERS.rapid.icon, label: POWERS.rapid.short, color: POWERS.rapid.color, glow: POWERS.rapid.glow });
        if (f.haste) active.push({ key: 'haste', icon: POWERS.haste.icon, label: POWERS.haste.short, color: POWERS.haste.color, glow: POWERS.haste.glow });
        if (f.armor) active.push({ key: 'armor', icon: POWERS.armor.icon, label: POWERS.armor.short, color: POWERS.armor.color, glow: POWERS.armor.glow });
        if (f.boost) active.push({ key: 'boost', icon: '⚡', label: 'BOOST', color: '#f59e0b', glow: '#ffd54a' });
      }
      const buffKey = active.map((b) => b.key).join(',');
      if (buffKey !== this.lastBuffs) {
        this.lastBuffs = buffKey;
        this.q('.buffs').innerHTML = active
          .map((b) => `<span class="buff" data-buff="${b.key}" style="--bc:${b.color};--bg:${b.glow}"><i>${b.icon}</i><b>${b.label}</b></span>`)
          .join('');
      }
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
    for (const [, kind, x, z] of s.p) {
      const def = POWERS[kind];
      const px = x * k, pz = z * k, r = 7;
      g.save();
      g.translate(px, pz);
      g.rotate(Math.PI / 4);
      g.shadowColor = def.glow;
      g.shadowBlur = 10;
      g.fillStyle = def.glow;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.fillRect(-r / 2, -r / 2, r, r);
      g.strokeRect(-r / 2, -r / 2, r, r);
      g.restore();
    }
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

  /** MLBB-style center-top kill streak / special event announcer banner. */
  announce(title: string, sub: string, by: number, victim?: number, tier = 'first') {
    const item: AnnounceItem = { title, sub, by, victim, tier };
    if (this.announceHideTimer) {
      const nextPrio = TIER_PRIO[tier] ?? 1;
      const curPrio = TIER_PRIO[this.announceTier] ?? 0;
      if (nextPrio >= curPrio) {
        this.showAnnounce(item);
      } else {
        if (this.announceQueue.length >= 2) this.announceQueue.shift();
        this.announceQueue.push(item);
      }
      return;
    }
    this.showAnnounce(item);
  }

  private showAnnounce({ title, sub, by, victim, tier }: AnnounceItem) {
    clearTimeout(this.announceHideTimer);
    clearTimeout(this.announceClearTimer);
    this.announceTier = tier;
    const el = this.q('#mlbbAnnounce');
    const killer = COLLEGES[by];
    const victimCol = victim !== undefined ? COLLEGES[victim] : undefined;
    if (killer) {
      el.style.setProperty('--a-color', killer.color);
      el.style.setProperty('--a-trim', killer.trim);
      el.style.setProperty('--a-glow', killer.glow);
    }
    el.dataset.tier = tier;
    el.innerHTML = `
      <i class="mlbb-wing left" aria-hidden="true"></i>
      <div class="mlbb-core">
        ${killer ? `<div class="mlbb-side killer"><img src="${crest(by)}" alt="${killer.id}" /><em>${killer.id}</em></div>` : ''}
        <div class="mlbb-copy">
          <strong class="mlbb-title">${esc(title)}</strong>
          <span class="mlbb-sub">${esc(sub)}</span>
        </div>
        ${victimCol && victim !== undefined ? `<div class="mlbb-side victim"><img src="${crest(victim)}" alt="${victimCol.id}" /><em>${victimCol.id}</em></div>` : ''}
      </div>
      <i class="mlbb-wing right" aria-hidden="true"></i>`;
    el.classList.remove('in', 'out');
    void el.offsetWidth;
    el.classList.add('in');
    this.announceHideTimer = window.setTimeout(() => {
      if (!this.root.isConnected) return;
      el.classList.remove('in');
      el.classList.add('out');
      this.announceClearTimer = window.setTimeout(() => {
        this.announceHideTimer = 0;
        this.announceTier = '';
        if (!this.root.isConnected) return;
        el.classList.remove('out');
        const next = this.announceQueue.shift();
        if (next) this.showAnnounce(next);
      }, 320);
    }, 2300);
  }

  /** Crimson screen vignette + ELIMINATED pulse when our own fighter is knocked out. */
  koVignette() {
    const el = this.q('#koFlash');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(this.koFlashTimer);
    this.koFlashTimer = window.setTimeout(() => {
      if (this.root.isConnected) el.classList.remove('on');
    }, 1150);
  }

  /** Celebratory burst ring + toast when Special Issue reaches 100%. */
  ultReady() {
    const btn = this.q('#bUlt');
    const toastEl = this.q('.ult-toast');
    btn.classList.remove('just-ready');
    toastEl.classList.remove('show');
    void btn.offsetWidth;
    btn.classList.add('just-ready');
    toastEl.classList.add('show');
    clearTimeout(this.ultReadyTimer);
    this.ultReadyTimer = window.setTimeout(() => {
      if (!this.root.isConnected) return;
      btn.classList.remove('just-ready');
      toastEl.classList.remove('show');
    }, 1250);
  }

  /** Final-10s arena tension vignette + big slam countdown numerals for 5..1. */
  setFinalSeconds(sec: number): void {
    this.q('#finalVignette').classList.toggle('climax', sec > 0 && sec <= 10);
    const num = this.q('#finalCount');
    if (sec >= 1 && sec <= 5) {
      if (sec !== this.lastFinalSec) {
        this.lastFinalSec = sec;
        num.textContent = String(sec);
        num.classList.remove('on', 'slam');
        void num.offsetWidth;
        num.classList.add('on', 'slam');
      }
    } else if (this.lastFinalSec !== 0) {
      this.lastFinalSec = 0;
      num.classList.remove('on', 'slam');
      num.textContent = '';
    }
  }

  /** Dramatic "PRESS DEADLINE!" match-finish climax splash (~1.1s). */
  finishSplash(): void {
    const el = this.q('#finishSplash');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(this.finishSplashTimer);
    this.finishSplashTimer = window.setTimeout(() => {
      if (this.root.isConnected) el.classList.remove('on');
    }, 1150);
  }
}
