import * as THREE from 'three';
import { COLLEGES, type ShotType } from '../../../shared/colleges';
import { POWERS } from '../../../shared/powers';
import type { FighterSnap, GameEvent, Phase, Snapshot } from '../../../shared/protocol';
import { packCommand, roundCommand, unpack } from '../../../shared/wire';
import { BASES, DT, FIGHTER_R, SHOT_R, domeRadius, isBlocked, segmentDistance, stepMove, type Command, type MoveState } from '../../../shared/world';
import { bgm, sfx } from '../audio';
import { me, net, socket } from '../net';
import { vibrate } from '../settings';
import { recordPowerUp } from '../stats';
import { HUD } from '../ui/hud';
import { lerp } from '../util';
import { Effects } from './Effects';
import type { Engine } from './Engine';
import { FighterView, PowerView, ScoopView, ShotView } from './Entities';
import { Input } from './Input';
import { COAST_MS, Timeline } from './Timeline';

/** How far a shot of ours shoves the view, in meters. */
const KICK: Record<ShotType, number> = { rapid: 0.07, rocket: 0.5, slow: 0.18, spread: 0.3, sniper: 0.45, pierce: 0.18, leech: 0.1 };

/** Our own shot, shown the moment we fire. The server's version is matched to it when it arrives, and decides the damage. */
interface OwnShot { view: ShotView; born: number; id: number | null; done: boolean }

export class Battle {
  phase: Phase = 'countdown';
  private fx = new Effects();
  private hud = new HUD();
  private input = new Input(this.hud.root);
  private views = new Map<number, FighterView>();
  private scoops = new Map<number, ScoopView>();
  private powers = new Map<number, PowerView>();
  private shots = new Map<number, ShotView>();
  private snaps: Snapshot[] = [];
  private queue: { at: number; ev: GameEvent }[] = [];
  private timeline = new Timeline();
  // Prediction of our own fighter
  private pred: MoveState | null = null;
  private prev = { x: 0, z: 0 };
  private err = { x: 0, z: 0 };
  private pending: Command[] = [];
  private seq = 0;
  private acc = 0;
  private speed = 1;
  private aim = { x: 0, z: 1 };
  private lastBeep = 99;
  private started = false;
  private streaks = new Map<number, number>();
  private multiKills = new Map<number, { count: number; at: number }>();
  private firstBlood = false;
  private prevUlt = 0;
  private lastHealFx = new Map<number, number>();
  private lastAuraFx = new Map<number, number>();
  private lastBuffFx = new Map<number, number>();
  private lastCountdownSec = 99;
  private bestOwnStreak = 0;
  private matchStartedAt = 0;
  private finishPlayed = false;
  private reload = 0; // seconds until our weapon can fire again, counted in commands exactly as the server counts
  private own: OwnShot[] = [];
  private aimUntil = 0; // keeps facing the target for a moment after an aimed shot
  private at = new THREE.Vector3();
  private college = me()!.college;
  private onSnap = (b: ArrayBuffer | Uint8Array) => this.receive(unpack(b, net.room?.roster ?? []));

  constructor(private engine: Engine) {
    engine.scene.add(this.fx.group);
    COLLEGES.forEach((_, i) => engine.campus.setDome(i, domeRadius(0)));
    socket.on('snap', this.onSnap);
  }

  private receive(s: Snapshot) {
    this.timeline.receive(s.t, performance.now());
    this.snaps.push(s);
    if (this.snaps.length > 40) this.snaps.shift();
    this.phase = s.phase;
    for (const ev of s.ev) {
      // Our own actions show at once; everything about rivals waits for the interpolation delay.
      const mine = 'i' in ev && ev.i === this.college && ev.e !== 'dmg' && ev.e !== 'ko';
      if (mine) this.play(ev);
      else this.queue.push({ at: s.t, ev });
    }
    const f = this.mine(s);
    if (s.me && f) this.reconcile(s.me, f);
  }

  private mine(s: Snapshot) { return s.f.find((f) => f.i === this.college); }

  /** Rewinds to the server's answer, then replays the inputs it has not seen yet. */
  private reconcile(m: NonNullable<Snapshot['me']>, f: FighterSnap) {
    this.pending = this.pending.filter((c) => c.seq > m.ack);
    this.speed = m.speed;
    const next = { ...m.move };
    const old = this.pred;
    if (this.phase === 'playing' && f.dead <= 0) for (const c of this.pending) stepMove(next, c, m.speed);
    else this.pending = [];
    if (old) {
      const dx = old.x - next.x, dz = old.z - next.z;
      if (Math.hypot(dx, dz) > 6) { this.err = { x: 0, z: 0 }; this.prev = { x: next.x, z: next.z }; }
      else {
        this.err.x += dx; this.err.z += dz;
        this.prev.x -= dx; this.prev.z -= dz;
      }
    } else this.prev = { x: next.x, z: next.z };
    this.pred = next;
  }

  private command(f: FighterSnap) {
    const i = this.input, p = this.pred!;
    if (i.mouse && !i.auto) {
      const g = this.engine.pick(i.mouse.x, i.mouse.y);
      const dx = (g?.x ?? 0) - p.x, dz = (g?.z ?? 0) - p.z, d = Math.hypot(dx, dz);
      if (g && d > 0.3) this.aim = { x: dx / d, z: dz / d };
    } else if (i.fire && i.auto && (this.seek(p) || this.faced())) {
      // aimed at the nearest rival, as the server will
    } else if (Math.hypot(i.mx, i.mz) > 0.1 && !this.faced()) {
      const d = Math.hypot(i.mx, i.mz);
      this.aim = { x: i.mx / d, z: i.mz / d };
    }
    const { dash, ult } = i.take();
    if (ult && f.ult < 100) this.hud.nudgeUlt();
    const c = roundCommand({ seq: ++this.seq, mx: i.mx, mz: i.mz, ax: this.aim.x, az: this.aim.z, fire: i.fire, dash, ult, auto: i.auto });
    if (socket.connected) socket.emit('input', packCommand(c)); // stale moves are not worth queueing for a reconnect
    this.pending.push(c);
    if (this.pending.length > 60) this.pending.shift();
    this.prev = { x: p.x, z: p.z };
    stepMove(p, c, this.speed);
    this.reload = Math.max(0, this.reload - DT);
    if (c.fire && !f.stun && this.reload <= 0) this.shoot(p, f);
  }

  /** Points our aim at the nearest rival in reach, by the server's rules. */
  private seek(p: MoveState) {
    let best = COLLEGES[this.college].range + 2, found = false;
    for (const [i, v] of this.views) {
      if (i === this.college || v.down) continue;
      const dx = v.pos.x - p.x, dz = v.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < best && d > 0.01 && !isBlocked(p, v.pos)) { best = d; found = true; this.aim = { x: dx / d, z: dz / d }; }
    }
    if (found) this.aimUntil = performance.now() + 350;
    return found;
  }
  private faced() { return performance.now() < this.aimUntil; }

  /** Fires on our own screen at once, without waiting for the server. */
  private shoot(p: MoveState, f: FighterSnap) {
    const me = this.views.get(this.college), c = COLLEGES[this.college], a = Math.atan2(this.aim.z, this.aim.x);
    if (!me) return;
    this.reload = c.fireCd * (f.boost ? 0.55 : 1) * (f.rapid ? 0.72 : 1);
    const speed = c.speed * (f.rapid ? 2 : 1);
    const range = c.range * (f.rapid ? 1.25 : 1);
    this.input.fired();
    this.hud.fired(this.reload);
    this.kick(me, a);
    c.volley.forEach(([turn, side], k) => {
      const cx = Math.cos(a + turn), cz = Math.sin(a + turn);
      const view = new ShotView(this.college, c.shot, p.x - cz * side, p.z + cx * side, cx * speed, cz * speed, range / speed, me.hero.muzzle(k === 0, this.at));
      this.own.push({ view, born: performance.now(), id: null, done: false });
      this.engine.scene.add(view.mesh);
    });
  }

  /** Flies our own shots, and stops them at walls and at rivals as we see them. */
  private flyOwn(dt: number) {
    const now = performance.now();
    for (const s of this.own) {
      if (s.done) continue;
      const v = s.view, from = { x: v.x, z: v.z };
      if (!v.update(dt, this.fx)) { this.finish(s); continue; }
      for (const [i, r] of this.views) {
        if (i === this.college || r.down || v.hits.has(i) || segmentDistance(from, v, r.pos) >= FIGHTER_R + SHOT_R) continue;
        v.hits.add(i);
        if (v.type !== 'pierce') { this.finish(s, r.pos); break; }
        this.fx.sprites.impact(r.pos.x, 1.4, r.pos.z, v.dx, v.dz, COLLEGES[v.owner].glow, v.type);
      }
      if (!s.done && isBlocked(from, v)) { this.finish(s, from); sfx.wall(this.near(from.x, from.z)); }
    }
    this.own = this.own.filter((s) => !s.done || now - s.born < 3000); // finished ones stay known until the server has reported them
  }
  private finish(s: OwnShot, at?: { x: number; z: number }) {
    s.done = true;
    this.engine.scene.remove(s.view.mesh);
    if (at) this.land(s.view, at.x, at.z);
  }
  private land(s: ShotView, x: number, z: number) {
    const color = COLLEGES[s.owner].glow, near = this.near(x, z);
    this.fx.sprites.impact(x, 1.4, z, s.dx, s.dz, color, s.type);
    if (s.type === 'rocket') { this.fx.ring(x, z, color, 4, 0.35); this.fx.scorch(x, z); sfx.boom(near * 0.5); this.engine.addShake(near * 0.18); }
  }

  frame(t: number, dt: number) {
    const last = this.snaps.at(-1);
    this.input.poll();
    if (last) {
      const mine = this.mine(last);
      if (mine) {
        if (this.phase === 'playing' && mine.ult >= 100 && this.prevUlt < 100) {
          sfx.ultReady();
          vibrate([18, 25, 18]);
          this.hud.ultReady();
        }
        this.prevUlt = mine.ult;
      }
      if (this.phase === 'playing' && mine && mine.dead <= 0 && this.pred) {
        this.acc = Math.min(this.acc + dt, 0.2);
        while (this.acc >= DT) { this.acc -= DT; this.command(mine); }
      } else { this.input.take(); this.acc = 0; }

      const now = this.timeline.advance(performance.now());
      while (this.queue.length && this.queue[0].at <= now) this.play(this.queue.shift()!.ev);
      this.drawFighters(now, t, dt);
      this.drawScoops(last, t, dt);
      this.drawPowers(last, t, dt);
      this.hud.update(last, this.college, this.pred?.dashCd ?? 0, this.engine.fps, this.views);
      this.countdown(last);
    }
    for (const [id, s] of this.shots) {
      if (!s.update(dt, this.fx)) { this.engine.scene.remove(s.mesh); this.shots.delete(id); }
    }
    this.flyOwn(dt);
    this.fx.update(dt);
    this.hud.frame(this.engine, dt);
  }

  private resetMatchState() {
    this.streaks.clear();
    this.multiKills.clear();
    this.firstBlood = false;
    this.prevUlt = 0;
    this.lastHealFx.clear();
    this.lastAuraFx.clear();
    this.lastBuffFx.clear();
    this.lastCountdownSec = 99;
    this.bestOwnStreak = 0;
    this.matchStartedAt = 0;
    this.finishPlayed = false;
  }

  private countdown(s: Snapshot) {
    if (s.phase === 'countdown') {
      if (this.started) { this.started = false; this.resetMatchState(); }
      bgm.setIntense(false);
      this.hud.setFinalSeconds(0);
      const n = Math.ceil(s.left);
      if (n !== this.lastBeep) { this.lastBeep = n; sfx.countdownTick(false); this.hud.banner(String(n), 'Grab a Scoop and publish it in your dome'); }
    } else if (s.phase === 'playing') {
      if (!this.started) {
        this.started = true;
        this.matchStartedAt = performance.now();
        // Someone rejoining mid-match should not be told it just began.
        if (this.lastBeep !== 99) { sfx.beep(true); this.hud.banner('Go!', '', 900); } else { this.hud.clearBanner(); this.firstBlood = true; }
      }
      if (s.left <= 0.15) {
        this.hud.setFinalSeconds(0);
        this.playFinishClimax();
      } else if (s.left <= 10 && s.left > 0) {
        if (!this.finishPlayed) bgm.setIntense(true);
        const n = Math.ceil(s.left);
        this.hud.setFinalSeconds(n);
        if (s.left <= 5 && n !== this.lastCountdownSec) {
          this.lastCountdownSec = n;
          sfx.countdownTick(true);
        }
      } else {
        bgm.setIntense(false);
        this.hud.setFinalSeconds(0);
      }
    } else {
      bgm.setIntense(false);
      this.hud.setFinalSeconds(0);
    }
  }

  private drawFighters(now: number, t: number, dt: number) {
    let k = this.snaps.length - 1;
    while (k > 0 && this.snaps[k - 1].t > now) k--;
    const b = this.snaps[k], a = this.snaps[Math.max(0, k - 1)];
    const span = b.t - a.t, move = span > 0 ? Math.max(0, Math.min(1 + COAST_MS / span, (now - a.t) / span)) : 1, u = Math.min(1, move);
    // The intro swoops down from a wide view of the campus.
    const wide = this.phase === 'countdown' ? 1 + Math.min(1, Math.max(0, this.snaps.at(-1)!.left - 0.6) / 2.4) ** 2 * 0.75 : 1;
    this.engine.zoom += (wide - this.engine.zoom) * (1 - Math.exp(-6 * dt));
    const e = Math.exp(-12 * dt);
    this.err.x *= e; this.err.z *= e;

    const latest = this.snaps.at(-1)!;
    for (const fb of b.f) {
      const own = fb.i === this.college;
      const f = own ? this.mine(latest)! : fb;
      const fa = a.f.find((q) => q.i === f.i) ?? fb;
      let v = this.views.get(f.i);
      if (!v) {
        v = new FighterView(f.i, own, f.female);
        this.views.set(f.i, v);
        this.engine.scene.add(v.group);
        if (own) this.engine.follow(f.x, f.z, 0, true);
      }
      let x: number, z: number, ax = lerp(fa.ax, fb.ax, u), az = lerp(fa.az, fb.az, u);
      if (own && this.pred && f.dead <= 0) {
        const m = this.acc / DT;
        x = lerp(this.prev.x, this.pred.x, m) + this.err.x;
        z = lerp(this.prev.z, this.pred.z, m) + this.err.z;
        ({ x: ax, z: az } = this.aim);
      } else {
        const jump = Math.hypot(fb.x - fa.x, fb.z - fa.z) > 5; // respawn
        x = jump ? fb.x : lerp(fa.x, fb.x, move);
        z = jump ? fb.z : lerp(fa.z, fb.z, move);
      }
      v.update(f, x, z, ax, az, t, dt);
      if (f.carry && f.dead <= 0) {
        const prevAura = this.lastAuraFx.get(f.i) ?? -1;
        if (t - prevAura >= 0.22) {
          this.lastAuraFx.set(f.i, t);
          this.fx.scoopAura(x, z, t);
        }
      }
      if (f.dead <= 0 && (f.power || f.rapid || f.haste || f.armor)) {
        const prevBuff = this.lastBuffFx.get(f.i) ?? -1;
        if (t - prevBuff >= 0.26) {
          this.lastBuffFx.set(f.i, t);
          const kind = f.power ? 'power' : f.rapid ? 'rapid' : f.haste ? 'haste' : 'armor';
          this.fx.buffAura(x, z, POWERS[kind].glow, kind);
        }
      }
      if (own) {
        this.engine.follow(x, z, dt);
        // Show the way home with a Scoop, otherwise the way to the closest one.
        const loose = latest.s.map(([, sx, sz]) => ({ x: sx, z: sz })).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
        v.pointTo(f.dead > 0 || this.phase !== 'playing' ? null : f.carry ? BASES[f.i] : loose ?? null, f.carry, t);
      }
    }
  }

  private drawScoops(s: Snapshot, t: number, dt: number) {
    const live = new Set(s.s.map(([id]) => id));
    for (const [id, v] of this.scoops) if (!live.has(id)) { this.engine.scene.remove(v.group); this.scoops.delete(id); }
    for (const [id, x, z] of s.s) {
      let v = this.scoops.get(id);
      if (!v) { v = new ScoopView(id, x, z); this.scoops.set(id, v); this.engine.scene.add(v.group); }
      v.update(t, x, z, dt);
    }
  }

  private drawPowers(s: Snapshot, t: number, dt: number) {
    const live = new Set(s.p.map(([id]) => id));
    for (const [id, v] of this.powers) if (!live.has(id)) { this.engine.scene.remove(v.group); this.powers.delete(id); }
    for (const [id, kind, x, z] of s.p) {
      let v = this.powers.get(id);
      if (!v) { v = new PowerView(id, kind, x, z); this.powers.set(id, v); this.engine.scene.add(v.group); }
      v.update(t, x, z, dt);
    }
  }

  /** Quieter the further it is from us. */
  private near(x: number, z: number) {
    const p = this.pred;
    return p ? Math.max(0, 1 - Math.hypot(x - p.x, z - p.z) / 26) : 0.4;
  }

  /** Everything the shooter does at the moment of firing: recoil, flash, smoke and sound. */
  private kick(v: FighterView, angle: number) {
    const { shot, glow } = COLLEGES[v.i], dx = Math.cos(angle), dz = Math.sin(angle), mine = v.i === this.college;
    v.hero.fire(Math.atan2(dx, dz));
    for (const left of v.hero.dual ? [true, false] : [false]) {
      this.fx.sprites.muzzle(v.hero.muzzle(left, this.at), dx, dz, glow, shot);
      if (shot === 'rapid' || shot === 'spread' || shot === 'sniper') this.fx.sprites.shells(this.at, dx, dz, shot === 'spread' ? 2 : 1);
    }
    sfx.shot(shot, this.near(v.pos.x, v.pos.z) * (mine ? 1 : 0.6));
    if (mine) this.engine.recoil(dx, dz, KICK[shot]);
  }

  private play(ev: GameEvent) {
    const own = this.college, v = 'i' in ev ? this.views.get(ev.i) : undefined;
    const x = v?.pos.x ?? 0, z = v?.pos.z ?? 0;
    const glow = 'i' in ev ? COLLEGES[ev.i].glow : '#ffffff';
    switch (ev.e) {
      case 'shot': {
        const now = performance.now();
        const shown = ev.i === own && this.own.find((s) => s.id === null && now - s.born < 1500 && s.view.dx * ev.vx + s.view.dz * ev.vz > 0.8 * Math.hypot(ev.vx, ev.vz)); // the same way, so a special's ring is not mistaken for it
        if (shown) { shown.id = ev.id; break; }
        let from: THREE.Vector3 | undefined;
        if (v) {
          v.volley = now - v.shotAt < 40 ? v.volley + 1 : 0;
          v.shotAt = now;
          from = v.hero.muzzle(v.volley === 0, this.at);
          if (v.volley === 0) this.kick(v, Math.atan2(ev.vz, ev.vx));
        }
        const s = new ShotView(ev.i, ev.type, ev.x, ev.z, ev.vx, ev.vz, ev.life, from);
        this.shots.set(ev.id, s);
        this.engine.scene.add(s.mesh);
        break;
      }
      case 'end': {
        const mine = this.own.find((q) => q.id === ev.id);
        if (mine) { if (!mine.done) this.finish(mine, ev); break; }
        const s = this.shots.get(ev.id);
        if (!s) break;
        this.land(s, ev.x, ev.z);
        this.engine.scene.remove(s.mesh);
        this.shots.delete(ev.id);
        break;
      }
      case 'dmg':
        v?.hero.hit();
        if (ev.i === own) { sfx.hurt(); this.engine.addShake(0.22); this.hud.hurt(); }
        else if (ev.by === own) { const strong = ev.n >= 450; sfx.hit(strong); if (strong) vibrate(12); this.fx.sprites.hit(x, z, COLLEGES[own].glow, strong); this.hud.marker(x, z, strong); }
        if (ev.i === own || ev.by === own) this.hud.float(x, z, `-${ev.n}`, ev.i === own ? 'bad' : ev.n >= 450 ? 'good strong' : 'good');
        break;
      case 'heal': {
        if (ev.i === own) this.hud.float(x, z, `+${ev.n}`, 'heal');
        const nowMs = performance.now();
        const prev = this.lastHealFx.get(ev.i) ?? 0;
        if (nowMs - prev >= 450) {
          this.lastHealFx.set(ev.i, nowMs);
          this.fx.healPulse(x, z);
          if (ev.i === own) sfx.healPulse();
        }
        break;
      }
      case 'ko': {
        this.fx.death(ev.i, ev.x, ev.z);
        this.fx.news(ev.x, ev.z, 14);
        this.fx.burst(ev.x, ev.z, glow, 18, 9);
        this.fx.ring(ev.x, ev.z, '#ffffff', 4);
        sfx.boom(this.near(ev.x, ev.z));
        if (ev.i === own) {
          sfx.death();
          vibrate([40, 30, 60]);
          this.hud.koVignette();
          this.engine.addShake(1.1);
        }
        const victimStreak = this.streaks.get(ev.i) ?? 0;
        this.streaks.set(ev.i, 0);
        this.multiKills.delete(ev.i);
        if (ev.by !== undefined && ev.by >= 0 && ev.by !== ev.i) {
          const newStreak = (this.streaks.get(ev.by) ?? 0) + 1;
          this.streaks.set(ev.by, newStreak);
          const nowMs = performance.now();
          const prevMk = this.multiKills.get(ev.by);
          const multiCount = prevMk && nowMs - prevMk.at <= 5000 ? prevMk.count + 1 : 1;
          this.multiKills.set(ev.by, { count: multiCount, at: nowMs });
          if (ev.by === own) {
            this.bestOwnStreak = Math.max(this.bestOwnStreak, newStreak);
            sfx.kill(newStreak);
            vibrate([22, 30, 35]);
          }
          const snapF = this.snaps.at(-1)?.f;
          const killerCol = COLLEGES[ev.by];
          const victimCol = COLLEGES[ev.i];
          const killerName = snapF?.find((q) => q.i === ev.by)?.n ?? killerCol?.id ?? 'Fighter';
          const victimName = snapF?.find((q) => q.i === ev.i)?.n ?? victimCol?.id ?? 'Rival';
          let banner: { tier: 'first' | 'double' | 'triple' | 'rampage' | 'shutdown'; title: string; sub: string } | null = null;
          if (!this.firstBlood) {
            this.firstBlood = true;
            banner = { tier: 'first', title: 'FIRST BLOOD!', sub: `${killerCol?.pub ?? killerName} draws first ink!` };
          } else if (multiCount === 2) {
            banner = { tier: 'double', title: 'DOUBLE SCOOP!', sub: `${killerName} ×2` };
          } else if (multiCount === 3) {
            banner = { tier: 'triple', title: 'TRIPLE EDITION!', sub: `${killerName} ×3` };
          } else if (multiCount >= 4) {
            banner = { tier: 'rampage', title: 'UNSTOPPABLE!', sub: `${killerName} ×${multiCount}` };
          } else if (victimStreak >= 3) {
            banner = { tier: 'shutdown', title: 'SHUT DOWN!', sub: `${killerName} ended ${victimName}'s streak!` };
          } else if (newStreak === 3) {
            banner = { tier: 'triple', title: 'KILLING SPREE!', sub: `${killerName} is on fire (3 KOs)` };
          } else if (newStreak >= 5) {
            banner = { tier: 'rampage', title: 'RAMPAGE!', sub: `${killerName} dominates (${newStreak} KOs)` };
          }
          if (banner) {
            this.hud.announce(banner.title, banner.sub, ev.by, ev.i, banner.tier);
            sfx.announce(banner.tier);
          }
        }
        if (ev.by === own) { this.hud.float(ev.x, ev.z, '+25', 'gold'); this.hud.stamp(`${COLLEGES[ev.i].id} out of print!`); }
        this.hud.ko(ev.by, ev.i);
        this.hud.news(ev.by, `eliminates ${COLLEGES[ev.i].id}${ev.drop ? ', and the Scoop is loose' : ''}`);
        break;
      }
      case 'pick':
        this.fx.burst(x, z, '#ffd54a', 10);
        if (ev.i === own) { sfx.pick(); this.hud.float(x, z, 'Scoop! Take it home', 'gold'); }
        break;
      case 'power': {
        const def = POWERS[ev.kind];
        this.fx.powerPickup(ev.x, ev.z, def.glow);
        if (ev.i === own) {
          sfx.powerUp(ev.kind);
          vibrate([16, 20, 24]);
          recordPowerUp();
          this.hud.float(ev.x, ev.z, `${def.icon} ${def.short}!`, 'gold');
          this.hud.stamp(`${def.icon} ${def.name.toUpperCase()}!`);
        }
        this.hud.news(ev.i, `activated ${def.name}!`);
        break;
      }
      case 'pub': {
        const n = (this.snaps.at(-1)!.f.find((f) => f.i === ev.i)?.pubs ?? 0);
        this.engine.campus.setDome(ev.i, domeRadius(n), true);
        this.fx.news(x, z, 22);
        this.fx.ring(x, z, glow, 9, 0.8);
        if (ev.i === own) { sfx.publish(); this.hud.float(x, z, 'Published! +100', 'gold'); }
        this.hud.news(ev.i, 'publishes a Scoop and grows its dome');
        break;
      }
      case 'dash': {
        const snapF = this.snaps.at(-1)?.f.find((q) => q.i === ev.i);
        let dx = snapF?.ax ?? 0, dz = snapF?.az ?? 1;
        if (ev.i === own && this.pred && (this.pred.dashX || this.pred.dashZ)) {
          dx = this.pred.dashX; dz = this.pred.dashZ;
        }
        this.fx.news(x, z, 3);
        this.fx.ring(x, z, glow, 2.6, 0.3);
        this.fx.dashTrail(x, z, dx, dz, COLLEGES[ev.i]?.color ?? '#38bdf8');
        sfx.dash(this.near(x, z));
        break;
      }
      case 'ult':
        v?.hero.ult();
        this.fx.special(ev.i, ev.x, ev.z);
        this.fx.news(ev.x, ev.z, 8);
        sfx.ult(ev.i);
        this.engine.addShake(0.5 * this.near(ev.x, ev.z));
        this.hud.news(ev.i, `runs a special issue: ${COLLEGES[ev.i].ultName}`);
        break;
      case 'spawn':
        this.fx.ring(x, z, glow, 3.4);
        this.fx.beam(x, z, glow, 1.6, 7);
        if (ev.i === own) sfx.respawn();
        break;
      case 'lead':
        this.hud.news(ev.i, 'takes the lead', true);
        if (this.started) sfx.chime();
        break;
    }
  }

  standings() {
    return [...(this.snaps.at(-1)?.f ?? [])].sort((a, b) => b.score - a.score || b.pubs - a.pubs || b.kos - a.kos || a.deaths - b.deaths);
  }

  matchMeta() {
    return {
      bestStreak: this.bestOwnStreak,
      durationSeconds: this.matchStartedAt ? Math.max(0, (performance.now() - this.matchStartedAt) / 1000) : 0,
    };
  }

  playFinishClimax(): void {
    if (this.finishPlayed) return;
    this.finishPlayed = true;
    bgm.setIntense(false);
    sfx.matchFinish();
    this.hud.finishSplash();
    this.engine.addShake(0.65);
    const ownView = this.views.get(this.college);
    const x = this.pred?.x ?? ownView?.pos.x ?? 0;
    const z = this.pred?.z ?? ownView?.pos.z ?? 0;
    this.fx.finishBurst(x, z);
  }

  hideHud() { this.hud.root.classList.add('over'); }

  dispose() {
    socket.off('snap', this.onSnap);
    bgm.setIntense(false);
    this.engine.zoom = 1;
    this.input.dispose();
    this.hud.root.remove();
    const { scene } = this.engine;
    scene.remove(this.fx.group);
    for (const v of this.views.values()) { scene.remove(v.group); v.dispose(); }
    for (const v of this.scoops.values()) scene.remove(v.group);
    for (const v of this.powers.values()) scene.remove(v.group);
    this.powers.clear();
    for (const v of this.shots.values()) scene.remove(v.mesh);
    for (const s of this.own) scene.remove(s.view.mesh);
  }
}
