import { io, type Socket } from 'socket.io-client';
import type { ClientToServer, Reply, RoomInfo, ServerToClient } from '../../shared/protocol';

// Per-tab identity: lets a dropped player reclaim their seat, while two tabs stay two players.
function readToken() {
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    const old = sessionStorage.getItem('token');
    if (old) return old;
    sessionStorage.setItem('token', fresh);
  } catch { /* storage blocked: reconnecting still works until the tab closes */ }
  return fresh;
}
const token = readToken();

export const socket: Socket<ServerToClient, ClientToServer> = io({ transports: ['websocket', 'polling'] });
export const net = { room: null as RoomInfo | null, ping: 0, name: '' };

export const me = () => net.room?.players.find((p) => p.slot === net.room!.you);

const remember = (code: string | null) => {
  try { if (code) sessionStorage.setItem('room', code); else sessionStorage.removeItem('room'); } catch { /* storage blocked */ }
};
const request = (ev: 'create' | 'join', code?: string) =>
  new Promise<Reply>((resolve) => {
    socket.timeout(6000).emit(ev, { name: net.name, token, code }, (err: Error | null, r: Reply) => {
      const reply: Reply = err ? { ok: false, error: 'The server did not answer. Check your connection.' } : r;
      if (reply.ok) remember(reply.code);
      resolve(reply);
    });
  });
export const createRoom = () => request('create');
export const joinRoom = (code: string) => request('join', code);
export function leaveRoom() {
  socket.emit('leave');
  remember(null);
  net.room = null;
}
/** Room this tab was in before a refresh, if any. */
export const lastRoom = () => { try { return sessionStorage.getItem('room'); } catch { return null; } };
export const forgetRoom = () => remember(null);

socket.on('room', (r) => { net.room = r; });
setInterval(() => {
  if (!socket.connected) return;
  const t = performance.now();
  socket.emit('rtt', () => { net.ping = Math.round(performance.now() - t); });
}, 2000);
