import type { Socket } from 'socket.io-client';
import { RoomManager } from '../../../server/RoomManager';
import type { ClientToServer, ServerToClient } from '../../../shared/protocol';

type Fn = (...a: any[]) => void;
/** One end of a connection that never leaves the device. Messages arrive in order, just after the sender has finished. */
class End {
  connected = true;
  other!: End;
  private subs = new Map<string, Fn[]>();
  on(ev: string, fn: Fn) { this.subs.set(ev, [...(this.subs.get(ev) ?? []), fn]); return this; }
  off(ev: string, fn: Fn) { this.subs.set(ev, (this.subs.get(ev) ?? []).filter((f) => f !== fn)); return this; }
  emit(ev: string, ...a: unknown[]) { queueMicrotask(() => { for (const f of this.other.subs.get(ev) ?? []) f(...a); }); return this; }
  /** The real one adds an error to the reply when time runs out, which cannot happen here. */
  timeout(_ms: number) { return { emit: (ev: string, arg: unknown, cb: Fn) => this.emit(ev, arg, (r: unknown) => cb(null, r)) }; }
  disconnect() { return this; }
}

/** The whole server, bots included, running inside the app. Swapped in for online.ts by `vite build --mode offline`. */
export function connect(): Socket<ServerToClient, ClientToServer> {
  const client = new End(), server = new End();
  client.other = server; server.other = client;
  const io = { engine: { clientsCount: 1 }, on: (_ev: string, join: Fn) => join(server) };
  new RoomManager(io as unknown as ConstructorParameters<typeof RoomManager>[0]);
  return client as unknown as Socket<ServerToClient, ClientToServer>;
}
