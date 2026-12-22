import type { PackedCommand } from './wire.ts';
import type { MoveState } from './world.ts';
import type { ShotType } from './colleges.ts';
import type { PowerKind } from './powers.ts';

export type Phase = 'lobby' | 'countdown' | 'playing' | 'podium';

export interface PlayerInfo {
  slot: number; name: string; college: number;
  female: boolean; // which of the college's two characters; looks only
  ready: boolean; host: boolean; connected: boolean;
}
/** Who controls each fighter in the current match. */
export interface RosterEntry { i: number; n: string; bot: boolean; female: boolean }
export interface RoomInfo {
  code: string; phase: Phase; bots: boolean; players: PlayerInfo[]; you: number;
  roster: RosterEntry[]; // empty outside a match
}

export interface FighterSnap {
  i: number; // college index
  n: string; bot: boolean; female: boolean;
  x: number; z: number; ax: number; az: number;
  hp: number; ult: number;
  carry: boolean; slow: boolean; stun: boolean; shield: boolean; boost: boolean;
  power: boolean; rapid: boolean; haste: boolean; armor: boolean;
  dead: number; // seconds until respawn, 0 when alive
  score: number; pubs: number; kos: number; deaths: number;
}

export type GameEvent =
  | { e: 'shot'; id: number; i: number; x: number; z: number; vx: number; vz: number; life: number; type: ShotType }
  | { e: 'end'; id: number; x: number; z: number }
  | { e: 'dmg'; i: number; by: number; n: number }
  | { e: 'heal'; i: number; n: number }
  | { e: 'ko'; i: number; by: number; drop: boolean; x: number; z: number }
  | { e: 'pub'; i: number }
  | { e: 'pick'; i: number }
  | { e: 'power'; i: number; kind: PowerKind; x: number; z: number }
  | { e: 'dash'; i: number }
  | { e: 'ult'; i: number; x: number; z: number }
  | { e: 'spawn'; i: number }
  | { e: 'lead'; i: number };

export interface Snapshot {
  t: number; // simulation time, ms
  phase: Phase;
  left: number; // seconds left in the countdown or match
  f: FighterSnap[];
  s: [id: number, x: number, z: number][]; // loose Scoops
  p: [id: number, kind: PowerKind, x: number, z: number][]; // arena power-up orbs
  ev: GameEvent[];
  /** Own-fighter state for prediction, only sent to that player. */
  me?: { ack: number; move: MoveState; speed: number };
}

export type Reply = { ok: true; code: string } | { ok: false; error: string };
export interface Hello { name: string; token: string; code?: string }

export interface ClientToServer {
  create: (h: Hello, cb: (r: Reply) => void) => void;
  join: (h: Hello, cb: (r: Reply) => void) => void;
  leave: () => void;
  college: (i: number) => void;
  character: (female: boolean) => void;
  ready: (v: boolean) => void;
  bots: (v: boolean) => void;
  start: () => void;
  toLobby: () => void;
  chat: (text: string) => void;
  input: (c: PackedCommand) => void;
  rtt: (cb: () => void) => void;
}
export interface ServerToClient {
  room: (r: RoomInfo) => void;
  snap: (s: ArrayBuffer | Uint8Array) => void; // see wire.ts
  chat: (m: { name: string; college: number; text: string }) => void;
  toast: (text: string) => void;
}
