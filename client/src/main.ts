import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/unifrakturcook/700.css';
import './style.css';
import type { RoomInfo } from '../../shared/protocol';
import { bgm, sfx } from './audio';
import { Battle } from './game/Battle';
import { Engine } from './game/Engine';
import { onlyFighters, preloadFighters } from './game/Hero';
import { forgetRoom, joinRoom, lastRoom, me, net, socket } from './net';
import { chatLog, closeDrawer, showLobby, showMenu, showPodium, showSplash } from './ui/screens';
import { $, toast } from './util';

const invited = new URLSearchParams(location.search).get('room') ?? '';
try { net.name = localStorage.getItem('name') ?? ''; } catch { /* storage blocked */ }

let engine: Engine | null = null;
let battle: Battle | null = null;
let podiumShown = false;
let entered = false;

try {
  engine = new Engine();
} catch (e) {
  console.error(e);
}
// Fighters download while the player is still on the title screen and menu.
if (engine?.webgl2) (window.requestIdleCallback ?? setTimeout)(() => preloadFighters());
if (engine?.webgl2) showSplash(() => { entered = true; if (net.room) route(net.room); else { bgm.play('lobby'); showMenu(invited); } });
else $('#ui').innerHTML = '<section class="splash"><p class="fatal">This game needs WebGL2. Update your browser or turn on hardware acceleration, then reload.</p></section>';

function endBattle() {
  battle?.dispose();
  battle = null;
  podiumShown = false;
}

/** Shows whichever screen matches the room's phase. */
function route(room: RoomInfo) {
  if (!entered || !engine) return;
  if (room.phase === 'lobby') {
    preloadFighters(room.players.map((p) => [p.college, p.female]));
    endBattle();
    bgm.play('lobby');
    showLobby(room);
    engine.showcase.lobby(me()!.college, me()!.female);
    return;
  }
  closeDrawer();
  if (!battle && room.phase !== 'podium') { onlyFighters(room.roster.map((f): [number, boolean] => [f.i, f.female]).sort(([a], [b]) => +(b === me()!.college) - +(a === me()!.college))); battle = new Battle(engine); bgm.play('battle'); }
  if (room.phase !== 'podium') return;
  $('.podium')?.remove(); // the host may have changed, so redraw the buttons
  const table = battle?.standings() ?? [];
  if (!table.length) { showLobbyWait(); return; }
  if (!podiumShown) {
    battle!.hideHud();
    const myCollege = me()?.college;
    const rank = table.findIndex((f) => f.i === myCollege) + 1;
    if (rank === 1) { sfx.victory(); bgm.play('podium'); }
    else if (rank >= 2 && rank <= 3) { sfx.chime(); bgm.play('podium'); }
    else { sfx.defeat(); bgm.play('defeat'); }
  }
  podiumShown = true;
  preloadFighters(); // the match is over, the connection is free again
  showPodium(table, room);
  engine.showcase.podium(table.slice(0, 3));
}
function showLobbyWait() {
  $('#ui').innerHTML = '<section class="splash"><p class="fatal">That match just ended. Waiting for the host to return to the lobby.</p></section>';
}

socket.on('room', route);
document.addEventListener('room-changed', () => { if (net.room) route(net.room); });
window.addEventListener('lobby-lockin', () => engine?.showcase.lockIn());
socket.on('toast', toast);
document.addEventListener('left-room', () => { endBattle(); bgm.play('lobby'); showMenu(); });

socket.on('disconnect', () => { if (net.room) toast('Connection lost. Reconnecting…'); });
socket.on('connect', async () => {
  // Covers both a dropped connection and a page refresh.
  const code = net.room?.code ?? lastRoom();
  if (!code) return;
  const inRoom = !!net.room;
  const r = await joinRoom(code);
  if (r.ok) return;
  forgetRoom();
  net.room = null;
  if (inRoom) { chatLog.length = 0; endBattle(); bgm.play('lobby'); showMenu(); toast(r.error); }
});

if (import.meta.env.DEV || location.hash === '#debug') Object.assign(window, { scoop: { engine, net } });

let last = performance.now();
function loop(now: number) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000;
  last = now;
  if (!engine) return;
  if (battle && !podiumShown) { battle.frame(t, dt); engine.render(t, dt); }
  else if (engine.showcase.active) engine.renderShowcase(t, dt); // the menu is plain HTML; do not burn battery behind it
}
requestAnimationFrame(loop);
