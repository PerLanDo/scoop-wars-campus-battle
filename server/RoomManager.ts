import type { Server, Socket } from 'socket.io';
import { COLLEGES } from '../shared/colleges.ts';
import type { ClientToServer, Hello, Phase, Reply, ServerToClient } from '../shared/protocol.ts';
import { pack, unpackCommand, withSelf } from '../shared/wire.ts';
import { DT, MATCH_SECONDS } from '../shared/world.ts';
import { GameSimulation, type Entry } from './GameSimulation.ts';

type IO = Server<ClientToServer, ServerToClient>;
type Sock = Socket<ClientToServer, ServerToClient>;

const MAX_ROOMS = 200;
const SECONDS = Number(process.env.MATCH_SECONDS) || MATCH_SECONDS; // shorten for testing
const LOBBY_GRACE_MS = 20_000; // how long a dropped player keeps their lobby seat
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L

interface Player {
  slot: number; token: string; name: string; college: number; female: boolean; ready: boolean;
  sock: Sock | null; dropTimer?: NodeJS.Timeout;
}

const cleanName = (s: unknown) => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 14) || 'Student';

export class Room {
  players: Player[] = [];
  bots = true;
  sim: GameSimulation | null = null;
  private acc = 0;
  private nextSlot = 0;
  private phase: Phase = 'lobby';

  constructor(readonly code: string, private readonly onMatchEnd?: (sim: GameSimulation) => void) {}

  get connected() { return this.players.filter((p) => p.sock); }
  private get host() { return this.connected[0] ?? this.players[0]; }
  private freeCollege() { return COLLEGES.findIndex((_, i) => !this.players.some((p) => p.college === i)); }

  sync() {
    const roster = (this.sim?.fighters ?? []).map((f) => ({ i: f.i, n: f.name, bot: f.bot, female: f.female }));
    for (const p of this.connected) {
      p.sock!.emit('room', {
        code: this.code, phase: this.phase, bots: this.bots, you: p.slot, roster,
        players: this.players.map((q) => ({
          slot: q.slot, name: q.name, college: q.college, female: q.female, ready: q.ready, host: q === this.host, connected: !!q.sock,
        })),
      });
    }
  }

  join(sock: Sock, hello: Hello): string | null {
    let p = this.players.find((q) => q.token === hello.token);
    if (p) {
      clearTimeout(p.dropTimer);
      if (p.sock && p.sock !== sock) p.sock.disconnect(true);
      p.sock = sock; p.name = cleanName(hello.name);
    } else {
      const active = this.phase === 'countdown' || this.phase === 'playing';
      // Late arrivals take over a bot; without bots there is no fighter for them.
      const college = active
        ? (this.sim!.fighters.find((f) => f.bot && !this.players.some((q) => q.college === f.i))?.i ?? -1)
        : this.freeCollege();
      if (college < 0) return active ? 'That match already started. Try again in a minute.' : 'That room is full (7 players).';
      p = { slot: this.nextSlot++, token: hello.token, name: cleanName(hello.name), college, female: active && this.sim!.fighter(college)!.female, ready: false, sock };
      this.players.push(p);
    }
    this.sim?.setControl(p.college, false, p.name);
    this.sync();
    return null;
  }

  /** `gone` = left on purpose; otherwise the seat is held so they can reconnect. */
  drop(p: Player, gone: boolean) {
    p.sock = null;
    clearTimeout(p.dropTimer);
    this.sim?.setControl(p.college, true, gone ? `${COLLEGES[p.college].id} Bot` : undefined);
    if (gone) this.remove(p);
    else if (this.phase === 'lobby') p.dropTimer = setTimeout(() => { this.remove(p); this.sync(); }, LOBBY_GRACE_MS);
    this.sync();
  }
  private remove(p: Player) { this.players = this.players.filter((q) => q !== p); }

  setCollege(p: Player, i: number) {
    if (this.phase !== 'lobby' || !COLLEGES[i] || p.ready) return;
    if (this.players.some((q) => q !== p && q.college === i)) { p.sock?.emit('toast', `${COLLEGES[i].id} is already taken.`); return; }
    p.college = i;
    this.sync();
  }
  setCharacter(p: Player, female: boolean) { if (this.phase === 'lobby' && !p.ready) { p.female = female; this.sync(); } }
  setReady(p: Player, v: boolean) { if (this.phase === 'lobby') { p.ready = v; this.sync(); } }
  setBots(p: Player, v: boolean) { if (this.phase === 'lobby' && p === this.host) { this.bots = v; this.sync(); } }

  start(p: Player) {
    if (this.phase !== 'lobby' || p !== this.host) return;
    const waiting = this.connected.filter((q) => q !== p && !q.ready);
    if (waiting.length) { p.sock?.emit('toast', `Waiting for ${waiting.map((q) => q.name).join(', ')} to ready up.`); return; }
    if (!this.bots && this.connected.length < 2) { p.sock?.emit('toast', 'Turn on AI bots or wait for another player.'); return; }
    for (const q of this.players) if (!q.sock) { clearTimeout(q.dropTimer); this.remove(q); }

    this.sim = new GameSimulation(COLLEGES.flatMap((c, i): Entry[] => {
      const q = this.players.find((x) => x.college === i);
      return q ? [{ college: i, name: q.name, bot: false, female: q.female }] : this.bots ? [{ college: i, name: `${c.id} Bot`, bot: true, female: Math.random() < 0.5 }] : [];
    }), Math.random, SECONDS);
    this.acc = 0;
    this.phase = 'countdown';
    this.sync();
  }

  toLobby(p: Player) {
    if (this.phase !== 'podium' || p !== this.host) return;
    this.phase = 'lobby'; this.sim = null;
    for (const q of [...this.players]) { q.ready = false; if (!q.sock) this.remove(q); }
    this.sync();
  }

  chat(p: Player, text: unknown) {
    const t = String(text ?? '').trim().slice(0, 120);
    if (t) for (const q of this.connected) q.sock!.emit('chat', { name: p.name, college: p.college, text: t });
  }

  input(p: Player, packed: unknown) {
    const c = unpackCommand(packed);
    if (!c) return;
    const m = Math.max(1, Math.hypot(c.mx, c.mz)), a = Math.hypot(c.ax, c.az) || 1;
    this.sim?.pushCommand(p.college, {
      ...c, mx: c.mx / m, mz: c.mz / m, ax: c.ax / a, az: c.az / a,
    });
  }

  advance(dt: number) {
    if (!this.sim || this.phase === 'podium') return;
    this.acc = Math.min(this.acc + dt, 0.25);
    let ticked = false;
    while (this.acc >= DT) { this.acc -= DT; this.sim.tick(); ticked = true; }
    if (!ticked) return;
    const shared = pack(this.sim.snapshot());
    for (const p of this.connected) p.sock!.emit('snap', withSelf(shared, this.sim.selfState(p.college)));
    if (this.sim.phase !== this.phase) {
      this.phase = this.sim.phase;
      if (this.phase === 'podium') this.onMatchEnd?.(this.sim);
      this.sync();
    }
  }
}

export class RoomManager {
  private rooms = new Map<string, Room>();

  constructor(private io: IO, private readonly hooks?: { onMatchEnd?: (sim: GameSimulation) => void }) {
    io.on('connection', (s) => this.wire(s));
    let last = performance.now();
    setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000;
      last = now;
      for (const room of this.rooms.values()) room.advance(dt);
    }, 1000 / 90);
    // Rooms are kept briefly after everyone drops, so a whole group can survive a network blip.
    const empty = new Map<string, number>();
    setInterval(() => {
      for (const [code, room] of this.rooms) {
        if (room.connected.length) { empty.delete(code); continue; }
        const n = (empty.get(code) ?? 0) + 1;
        empty.set(code, n);
        if (n > 3) { this.rooms.delete(code); empty.delete(code); }
      }
    }, 15_000);
  }

  get stats() { return { rooms: this.rooms.size, players: this.io.engine.clientsCount }; }

  private newCode() {
    for (;;) {
      const code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * CODE_CHARS.length)]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }

  private wire(sock: Sock) {
    let room: Room | null = null;
    const me = () => room?.players.find((p) => p.sock === sock);
    const act = (fn: (r: Room, p: Player) => void) => { const p = me(); if (room && p) fn(room, p); };
    const leave = (gone: boolean) => { act((r, p) => r.drop(p, gone)); room = null; };

    const enter = (hello: Hello, target: Room | undefined, cb: (r: Reply) => void) => {
      if (typeof cb !== 'function') return;
      if (typeof hello?.token !== 'string' || hello.token.length < 8 || hello.token.length > 64) return cb({ ok: false, error: 'Bad request.' });
      if (!target) return cb({ ok: false, error: 'No room with that code.' });
      if (room !== target) leave(true);
      const error = target.join(sock, hello);
      if (error) return cb({ ok: false, error });
      room = target;
      cb({ ok: true, code: target.code });
    };

    sock.on('create', (hello, cb) => {
      if (this.rooms.size >= MAX_ROOMS) return cb?.({ ok: false, error: 'The server is full right now.' });
      const r = new Room(this.newCode(), this.hooks?.onMatchEnd);
      enter(hello, r, (reply) => { if (reply.ok) this.rooms.set(r.code, r); cb?.(reply); });
    });
    sock.on('join', (hello, cb) => {
      const code = String(hello?.code ?? '').toUpperCase().replace(/^#?(SCOOP-)?/, '').trim();
      enter(hello, this.rooms.get(code), cb);
    });
    sock.on('leave', () => leave(true));
    sock.on('disconnect', () => leave(false));
    sock.on('college', (i) => act((r, p) => r.setCollege(p, i)));
    sock.on('character', (v) => act((r, p) => r.setCharacter(p, v === true)));
    sock.on('ready', (v) => act((r, p) => r.setReady(p, v === true)));
    sock.on('bots', (v) => act((r, p) => r.setBots(p, v === true)));
    sock.on('start', () => act((r, p) => r.start(p)));
    sock.on('toLobby', () => act((r, p) => r.toLobby(p)));
    let lastChat = 0;
    sock.on('chat', (t) => { if (Date.now() - lastChat > 400) { lastChat = Date.now(); act((r, p) => r.chat(p, t)); } });
    sock.on('input', (c) => act((r, p) => r.input(p, c)));
    sock.on('rtt', (cb) => { if (typeof cb === 'function') cb(); });
  }
}
