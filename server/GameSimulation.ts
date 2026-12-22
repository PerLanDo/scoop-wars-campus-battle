import { COLLEGES, type ShotType } from '../shared/colleges.ts';
import { POWER_KINDS, POWERS, type PowerKind } from '../shared/powers.ts';
import type { FighterSnap, GameEvent, Phase, Snapshot } from '../shared/protocol.ts';
import {
  BASES, COUNTDOWN_SECONDS, DT, FIGHTER_R, MATCH_SECONDS, MAX_HP, RESPAWN_SECONDS, SPAWNS, ULT_RADIUS,
  SHOT_R, domeRadius, isBlocked, resolveCollisions, segmentDistance, stepMove,
  type Command, type MoveState, type Vec,
} from '../shared/world.ts';
import { botCommand, newBrain, type BotBrain } from './bot.ts';

const SCOOP_COUNT = 4;
const SCOOP_PICKUP_R = 1.8;
const POWER_COUNT = 4;
const POWER_PICKUP_R = 1.9;
const POWER_RESPAWN_T = 6.5;
const PUBLISH_SCORE = 100;
const KO_SCORE = 25;
const TRIGGER_MEMORY = 0.1; // seconds; covers uneven delivery, so a tap is never lost
const ROCKET_SPLASH_R = 4;
const DOME_HEAL_PER_SEC = 550;
const SHIELD_DAMAGE = 0.35;
const ARMOR_DAMAGE = 0.5;

export interface Fighter extends MoveState {
  i: number; name: string; bot: boolean; female: boolean; brain: BotBrain;
  ax: number; az: number;
  hp: number; ult: number; carry: boolean;
  fireCd: number; slowT: number; stunT: number; shieldT: number; boostT: number;
  powerT: number; rapidT: number; hasteT: number; armorT: number; respawnT: number;
  score: number; pubs: number; kos: number; deaths: number;
  queue: Command[]; budget: number; ack: number; last: Command | null; silentT: number;
  /** Latest pull of the trigger, honoured for a moment if the weapon is about to be ready. */
  want: Command | null; wantT: number;
}
/** Who fills a seat. `female` picks the character art and never affects the rules. */
export interface Entry { college: number; name: string; bot: boolean; female?: boolean }
export interface Scoop extends Vec { id: number }
export interface PowerUp extends Vec { id: number; kind: PowerKind }
interface Shot extends Vec {
  id: number; owner: number; type: ShotType; dmg: number; vx: number; vz: number; life: number; hit: Set<number>;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);

/** Server-authoritative match. Clients only ever send Commands; everything else is decided here. */
export class GameSimulation {
  fighters: Fighter[] = [];
  scoops: Scoop[] = [];
  powers: PowerUp[] = [];
  phase: Phase = 'countdown';
  left = COUNTDOWN_SECONDS;
  private shots: Shot[] = [];
  private events: GameEvent[] = [];
  private time = 0;
  private powerTimer = 1.5;
  private nextId = 1;
  private leader = -1;

  constructor(entries: Entry[], private rand: () => number = Math.random, private seconds = MATCH_SECONDS) {
    for (const e of entries) {
      const s = SPAWNS[e.college], d = Math.hypot(s.x, s.z);
      this.fighters.push({
        i: e.college, name: e.name, bot: e.bot, female: e.female === true, brain: newBrain(), x: s.x, z: s.z, ax: -s.x / d, az: -s.z / d,
        dashT: 0, dashCd: 0, dashX: 0, dashZ: 0, hp: MAX_HP, ult: 30, carry: false,
        fireCd: 0, slowT: 0, stunT: 0, shieldT: 0, boostT: 0, powerT: 0, rapidT: 0, hasteT: 0, armorT: 0, respawnT: 0,
        score: 0, pubs: 0, kos: 0, deaths: 0, queue: [], budget: 0, ack: 0, last: null, silentT: 0, want: null, wantT: 0,
      });
    }
    while (this.scoops.length < SCOOP_COUNT) this.spawnScoop();
  }

  fighter(college: number) { return this.fighters.find((f) => f.i === college); }

  /** Hands a fighter to a human (join/rejoin) or to a bot (disconnect). */
  setControl(college: number, bot: boolean, name?: string) {
    const f = this.fighter(college);
    if (!f) return;
    f.bot = bot; f.queue = []; f.budget = 0; f.ack = 0; f.last = f.want = null;
    if (name) f.name = name;
  }

  pushCommand(college: number, c: Command) {
    const f = this.fighter(college);
    if (!f || f.bot || c.seq <= (f.queue.at(-1)?.seq ?? f.ack)) return;
    f.queue.push(c);
    if (f.queue.length > 15) f.queue.shift();
  }

  tick() {
    this.time += DT * 1000;
    if (this.phase === 'podium') return;
    this.left -= DT;
    if (this.phase === 'countdown') {
      // Consume input so clients' prediction stays in sync, but nobody moves yet.
      for (const f of this.fighters) { f.ack = f.queue.at(-1)?.seq ?? f.ack; f.queue = []; }
      if (this.left <= 0) { this.phase = 'playing'; this.left = this.seconds; }
      return;
    }
    if (this.left <= 0) { this.left = 0; this.phase = 'podium'; return; }

    for (const f of this.fighters) this.tickFighter(f);
    this.tickShots();
    while (this.scoops.length + this.fighters.filter((f) => f.carry).length < SCOOP_COUNT) this.spawnScoop();
    if (this.powers.length < POWER_COUNT) {
      this.powerTimer -= DT;
      if (this.powerTimer <= 0) {
        this.spawnPower();
        this.powerTimer = this.powers.length < POWER_COUNT ? 2.2 : POWER_RESPAWN_T;
      }
    }
    this.checkLeader();
  }

  private speedMul(f: Fighter) {
    if (f.stunT > 0) return 0;
    const slow = f.slowT > 0 && f.armorT <= 0 ? 0.55 : 1;
    return (f.carry ? 0.85 : 1) * slow * (f.boostT > 0 ? 1.35 : 1) * (f.hasteT > 0 ? 1.42 : 1);
  }

  private tickFighter(f: Fighter) {
    if (f.respawnT > 0) {
      f.ack = f.queue.at(-1)?.seq ?? f.ack; f.queue = [];
      f.respawnT -= DT;
      if (f.respawnT <= 0) this.respawn(f);
      return;
    }
    for (const k of ['fireCd', 'slowT', 'stunT', 'shieldT', 'boostT', 'powerT', 'rapidT', 'hasteT', 'armorT'] as const) f[k] = Math.max(0, f[k] - DT);
    if (f.hasteT > 0 && f.dashCd > 0) f.dashCd = Math.max(0, f.dashCd - DT);
    f.ult = Math.min(100, f.ult + 3 * DT);

    if (f.bot) {
      this.apply(f, botCommand(f, this, this.rand));
    } else {
      // Each command is one tick of movement. The budget stops a modified client from
      // sending extra commands to run faster, while still absorbing network jitter.
      f.budget = Math.min(9, f.budget + 1.1); // a backlog after a signal drop clears in about two seconds
      f.silentT = f.queue.length ? 0 : f.silentT + DT;
      f.wantT -= DT;
      while (f.queue.length && f.budget >= 1) {
        f.budget--;
        const c = f.queue.shift()!;
        f.ack = c.seq; f.last = c;
        this.apply(f, c);
        if (c.fire) { f.want = c; f.wantT = TRIGGER_MEMORY; }
      }
      if (f.last?.fire && f.silentT < 0.4) { f.want = f.last; f.wantT = TRIGGER_MEMORY; } // still held, the next command is late
      if (f.want && f.wantT > 0 && f.stunT <= 0 && this.fire(f, f.want)) f.want = null;
    }

    const home = BASES[f.i];
    if (dist(f, home) < domeRadius(f.pubs)) {
      f.hp = Math.min(MAX_HP, f.hp + DOME_HEAL_PER_SEC * DT);
      if (f.carry) this.publish(f);
    }
    if (!f.carry) {
      const k = this.scoops.findIndex((s) => dist(s, f) < SCOOP_PICKUP_R);
      if (k >= 0) { this.scoops.splice(k, 1); f.carry = true; this.events.push({ e: 'pick', i: f.i }); }
    }
    for (let pk = this.powers.findIndex((p) => dist(p, f) < POWER_PICKUP_R); pk >= 0; pk = this.powers.findIndex((p) => dist(p, f) < POWER_PICKUP_R)) {
      const p = this.powers.splice(pk, 1)[0];
      this.applyPower(f, p.kind, p.x, p.z);
    }
  }

  private applyPower(f: Fighter, kind: PowerKind, x: number, z: number) {
    const dur = POWERS[kind].duration;
    if (kind === 'shield') f.shieldT = Math.max(f.shieldT, dur);
    else if (kind === 'power') f.powerT = Math.max(f.powerT, dur);
    else if (kind === 'rapid') f.rapidT = Math.max(f.rapidT, dur);
    else if (kind === 'haste') f.hasteT = Math.max(f.hasteT, dur);
    else if (kind === 'armor') { f.armorT = Math.max(f.armorT, dur); f.slowT = 0; this.heal(f, 750); }
    else if (kind === 'ult') { f.ult = Math.min(100, f.ult + 45); this.heal(f, 1200); }
    this.events.push({ e: 'power', i: f.i, kind, x: r2(x), z: r2(z) });
  }

  private apply(f: Fighter, c: Command) {
    if (stepMove(f, c, this.speedMul(f))) this.events.push({ e: 'dash', i: f.i });
    if (f.stunT > 0) return;
    f.ax = c.ax; f.az = c.az;
    if (c.ult && f.ult >= 100) this.ultimate(f);
    if (f.bot && c.fire) this.fire(f, c);
  }

  /** Nearest visible rival within reach. */
  target(f: Fighter, range: number): Fighter | null {
    let best: Fighter | null = null, bd = range;
    for (const o of this.fighters) {
      if (o === f || o.respawnT > 0) continue;
      const d = dist(o, f);
      if (d < bd && !isBlocked(f, o)) { bd = d; best = o; }
    }
    return best;
  }

  private fire(f: Fighter, c: Command) {
    if (f.fireCd > 0) return false;
    const col = COLLEGES[f.i];
    f.fireCd = col.fireCd * (f.boostT > 0 ? 0.55 : 1) * (f.rapidT > 0 ? 0.72 : 1);
    if (c.auto) {
      const t = this.target(f, col.range + 2);
      if (t) { const d = dist(t, f) || 1; f.ax = (t.x - f.x) / d; f.az = (t.z - f.z) / d; }
    }
    const a = Math.atan2(f.az, f.ax);
    const dmg = Math.round(col.dmg * (f.powerT > 0 ? 1.55 : 1));
    const speed = col.speed * (f.rapidT > 0 ? 2 : 1);
    const range = col.range * (f.rapidT > 0 ? 1.25 : 1);
    for (const [da, side] of col.volley) {
      this.shoot(f, a + da, side, col.shot, dmg, speed, range);
    }
    return true;
  }

  private shoot(f: Fighter, a: number, side: number, type: ShotType, dmg: number, speed: number, range: number) {
    const cx = Math.cos(a), cz = Math.sin(a);
    const s: Shot = {
      id: this.nextId++, owner: f.i, type, dmg, x: f.x - cz * side, z: f.z + cx * side,
      vx: cx * speed, vz: cz * speed, life: range / speed, hit: new Set(),
    };
    this.shots.push(s);
    this.events.push({ e: 'shot', id: s.id, i: f.i, x: r2(s.x), z: r2(s.z), vx: r2(s.vx), vz: r2(s.vz), life: r2(s.life), type });
  }

  private tickShots() {
    this.shots = this.shots.filter((s) => {
      const from = { x: s.x, z: s.z };
      s.x += s.vx * DT; s.z += s.vz * DT; s.life -= DT;
      const victims = this.fighters
        .filter((f) => f.i !== s.owner && f.respawnT <= 0 && !s.hit.has(f.i) && segmentDistance(from, s, f) < FIGHTER_R + SHOT_R)
        .sort((a, b) => dist(a, from) - dist(b, from));
      for (const v of victims) {
        if (isBlocked(from, v)) continue;
        s.hit.add(v.i);
        this.onHit(s, v);
        if (s.type !== 'pierce') return this.endShot(s, v);
      }
      if (isBlocked(from, s)) {
        if (s.type === 'rocket') this.splash(s, from, -1);
        return this.endShot(s, from);
      }
      return s.life > 0;
    });
  }

  private endShot(s: Shot, at: Vec) {
    this.events.push({ e: 'end', id: s.id, x: r2(at.x), z: r2(at.z) });
    return false;
  }

  private onHit(s: Shot, v: Fighter) {
    this.damage(v, s.dmg, s.owner);
    if (s.type === 'slow') v.slowT = Math.max(v.slowT, 1.2);
    if (s.type === 'rocket') this.splash(s, v, v.i);
    if (s.type === 'leech') {
      const o = this.fighter(s.owner);
      if (o && o.respawnT <= 0) this.heal(o, 120);
    }
  }

  private splash(s: Shot, at: Vec, except: number) {
    for (const o of this.fighters) {
      if (o.i !== s.owner && o.i !== except && o.respawnT <= 0 && dist(o, at) < ROCKET_SPLASH_R) this.damage(o, s.dmg * 0.55, s.owner);
    }
  }

  private heal(f: Fighter, n: number) {
    const given = Math.round(Math.min(n, MAX_HP - f.hp));
    if (given <= 0) return;
    f.hp += given;
    this.events.push({ e: 'heal', i: f.i, n: given });
  }

  damage(v: Fighter, amount: number, by: number) {
    if (v.respawnT > 0) return;
    const shieldMul = v.shieldT > 0 ? SHIELD_DAMAGE : 1;
    const armorMul = v.armorT > 0 ? ARMOR_DAMAGE : 1;
    const n = Math.round(amount * shieldMul * armorMul);
    v.hp -= n;
    this.events.push({ e: 'dmg', i: v.i, by, n });
    const a = this.fighter(by);
    if (a) a.ult = Math.min(100, a.ult + (n / MAX_HP) * 45);
    if (v.hp > 0) return;

    v.hp = 0; v.respawnT = RESPAWN_SECONDS; v.deaths++;
    this.events.push({ e: 'ko', i: v.i, by, drop: v.carry, x: r2(v.x), z: r2(v.z) });
    this.dropScoop(v);
    if (a) { a.kos++; a.score += KO_SCORE; a.ult = Math.min(100, a.ult + 15); }
  }

  private dropScoop(f: Fighter) {
    if (!f.carry) return;
    f.carry = false;
    // Land beside the fighter so a survivor does not instantly pick it back up.
    const a = this.rand() * Math.PI * 2, p = { x: f.x + Math.cos(a) * 2.4, z: f.z + Math.sin(a) * 2.4 };
    resolveCollisions(p);
    this.scoops.push({ id: this.nextId++, ...p });
  }

  private spawnScoop() {
    const a = this.rand() * Math.PI * 2, r = 5.5 + this.rand() * 6;
    const p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
    resolveCollisions(p);
    this.scoops.push({ id: this.nextId++, ...p });
  }

  private spawnPower() {
    let p = { x: 0, z: 18 };
    for (let tries = 0; tries < 8; tries++) {
      const a = this.rand() * Math.PI * 2, r = 16.5 + this.rand() * 7.5;
      p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
      resolveCollisions(p, 1.3);
      if (this.powers.every((q) => dist(q, p) > 7)) break;
    }
    const kind = POWER_KINDS[Math.floor(this.rand() * POWER_KINDS.length)];
    this.powers.push({ id: this.nextId++, kind, ...p });
  }

  private publish(f: Fighter) {
    f.carry = false; f.pubs++; f.score += PUBLISH_SCORE;
    f.ult = Math.min(100, f.ult + 25);
    this.events.push({ e: 'pub', i: f.i });
  }

  private respawn(f: Fighter) {
    const s = SPAWNS[f.i];
    Object.assign(f, {
      x: s.x, z: s.z, hp: MAX_HP, respawnT: 0, dashT: 0, dashCd: 0, fireCd: 0, slowT: 0, stunT: 0, boostT: 0,
      powerT: 0, rapidT: 0, hasteT: 0, armorT: 0,
      shieldT: 1.2, // brief spawn protection
    });
    this.events.push({ e: 'spawn', i: f.i });
  }

  private ultimate(f: Fighter) {
    f.ult = 0;
    this.events.push({ e: 'ult', i: f.i, x: r2(f.x), z: r2(f.z) });
    const near = this.fighters.filter((o) => o !== f && o.respawnT <= 0 && dist(o, f) < ULT_RADIUS);
    switch (COLLEGES[f.i].id) {
      case 'CCS':
        for (const o of near) { o.slowT = 2.8; this.damage(o, 1100, f.i); }
        break;
      case 'COE':
        for (const o of near) {
          const d = dist(o, f) || 1, dx = (o.x - f.x) / d, dz = (o.z - f.z) / d;
          // Small steps so nobody is shoved through a wall.
          for (let k = 0; k < 10; k++) { o.x += dx * 0.6; o.z += dz * 0.6; resolveCollisions(o); }
          this.dropScoop(o);
          this.damage(o, 1300, f.i);
        }
        break;
      case 'CSM':
        for (const s of this.scoops) {
          if (dist(s, f) < ULT_RADIUS * 1.7) { s.x += (f.x - s.x) * 0.75; s.z += (f.z - s.z) * 0.75; resolveCollisions(s); }
        }
        for (const o of near) { o.slowT = 3.2; this.damage(o, 900, f.i); }
        break;
      case 'CEBA': f.boostT = 4.5; break;
      case 'CED':
        for (const o of near) { o.stunT = 1.5; this.damage(o, 850, f.i); }
        break;
      case 'CASS':
        for (let k = 0; k < 14; k++) this.shoot(f, (k / 14) * Math.PI * 2, 0, 'pierce', 900, 26, 14);
        break;
      case 'CHS': f.shieldT = 4.2; this.heal(f, 1800); break;
    }
  }

  standings() {
    return [...this.fighters].sort((a, b) => b.score - a.score || b.pubs - a.pubs || b.kos - a.kos || a.deaths - b.deaths);
  }

  private checkLeader() {
    const [a, b] = this.standings();
    if (a.score > (b?.score ?? 0) && a.i !== this.leader) {
      this.leader = a.i;
      this.events.push({ e: 'lead', i: a.i });
    }
  }

  /** State shared by everyone. Call once per broadcast: it drains the event list. */
  snapshot(): Snapshot {
    const ev = this.events;
    this.events = [];
    return {
      t: Math.round(this.time), phase: this.phase, left: r2(this.left), ev,
      s: this.scoops.map((s) => [s.id, r2(s.x), r2(s.z)]),
      p: this.powers.map((p) => [p.id, p.kind, r2(p.x), r2(p.z)]),
      f: this.fighters.map((f): FighterSnap => ({
        i: f.i, n: f.name, bot: f.bot, female: f.female, x: r2(f.x), z: r2(f.z), ax: r2(f.ax), az: r2(f.az),
        hp: Math.round(f.hp), ult: Math.floor(f.ult), carry: f.carry,
        slow: f.slowT > 0 && f.armorT <= 0, stun: f.stunT > 0, shield: f.shieldT > 0, boost: f.boostT > 0,
        power: f.powerT > 0, rapid: f.rapidT > 0, haste: f.hasteT > 0, armor: f.armorT > 0,
        dead: r2(Math.max(0, f.respawnT)), score: f.score, pubs: f.pubs, kos: f.kos, deaths: f.deaths,
      })),
    };
  }

  /** Full-precision state one player needs to predict their own movement. */
  selfState(college: number): Snapshot['me'] {
    const f = this.fighter(college);
    if (!f) return undefined;
    const { x, z, dashT, dashCd, dashX, dashZ } = f;
    return { ack: f.ack, move: { x, z, dashT, dashCd, dashX, dashZ }, speed: this.speedMul(f) };
  }
}
