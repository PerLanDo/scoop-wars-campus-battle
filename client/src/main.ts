import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/unifrakturcook/700.css';
import './style.css';
import type { FighterSnap, RoomInfo } from '../../shared/protocol';
import { bgm, sfx } from './audio';
import { Battle } from './game/Battle';
import { Engine } from './game/Engine';
import { onlyFighters, preloadFighters } from './game/Hero';
import { forgetRoom, joinRoom, lastRoom, me, net, socket } from './net';
import { applyDocumentFlags } from './settings';
import { recordMatch } from './stats';
import { chatLog, closeDrawer, showBootLoader, showLobby, showMatchLoader, showMenu, showPodium, showSplash } from './ui/screens';
import { $, toast } from './util';

const invited = new URLSearchParams(location.search).get('room') ?? '';
try { net.name = localStorage.getItem('name') ?? ''; } catch { /* storage blocked */ }

let engine: Engine | null = null;
let battle: Battle | null = null;
let podiumShown = false;
let podiumRevealed = false;
let podiumTimer = 0;
let matchLoader: ReturnType<typeof showMatchLoader> | null = null;
let matchLoaderTimers: number[] = [];
let entered = false;

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

async function boot() {
  applyDocumentFlags();
  const loader = showBootLoader();
  loader.setProgress(15, 'Initializing 3D Engine…');
  await nextFrame();

  try {
    engine = new Engine();
  } catch (e) {
    console.error(e);
  }

  if (import.meta.env.DEV || location.hash === '#debug') Object.assign(window, { scoop: { engine, net } });

  if (!engine?.webgl2) {
    await loader.done();
    $('#ui').innerHTML = '<section class="splash"><p class="fatal">This game needs WebGL2. Update your browser or turn on hardware acceleration, then reload.</p></section>';
    return;
  }

  loader.setProgress(35, 'Building Campus Arena…');
  await wait(140);

  loader.setProgress(75, 'Loading College Fighters…');
  // Fighters download while the player is still on the title screen and menu.
  (window.requestIdleCallback ?? setTimeout)(() => preloadFighters());
  await wait(180);

  showSplash(() => {
    entered = true;
    if (net.room) route(net.room);
    else { bgm.play('lobby'); showMenu(invited); }
  });
  await loader.done();
}

void boot();

function clearMatchLoader() {
  matchLoaderTimers.forEach((t) => clearTimeout(t));
  matchLoaderTimers = [];
  matchLoader = null;
  $('.loader.match')?.remove();
}

function endBattle() {
  clearTimeout(podiumTimer);
  podiumTimer = 0;
  clearMatchLoader();
  battle?.dispose();
  battle = null;
  podiumShown = false;
  podiumRevealed = false;
}

function revealPodium(table: FighterSnap[], room: RoomInfo) {
  if (!battle || !engine) return;
  podiumRevealed = true;
  battle.hideHud();
  const myCollege = me()?.college;
  const rank = table.findIndex((f) => f.i === myCollege) + 1;
  if (rank === 1) { sfx.victory(); bgm.play('podium'); }
  else if (rank >= 2 && rank <= 3) { sfx.chime(); bgm.play('podium'); }
  else { sfx.defeat(); bgm.play('defeat'); }
  $('.podium')?.remove();
  showPodium(table, room);
  engine.showcase.podium(table.slice(0, 3));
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
  if (!battle && room.phase !== 'podium') {
    const myCollege = me()!.college;
    onlyFighters(room.roster.map((f): [number, boolean] => [f.i, f.female]).sort(([a], [b]) => +(b === myCollege) - +(a === myCollege)));
    clearMatchLoader();
    const ml = (matchLoader = showMatchLoader(room.roster, myCollege));
    ml.setProgress(28, 'Syncing campus roster…');
    battle = new Battle(engine);
    bgm.play('battle');
    matchLoaderTimers.push(
      window.setTimeout(() => { if (matchLoader === ml) ml.setProgress(64, 'Loading 3D fighters & power-ups…'); }, 240),
      window.setTimeout(() => { if (matchLoader === ml) ml.setProgress(90, 'Locking in broadcast feed…'); }, 560),
      window.setTimeout(() => {
        if (matchLoader !== ml) return;
        void ml.done().then(() => { if (matchLoader === ml) matchLoader = null; });
      }, 820),
    );
  }
  if (room.phase !== 'podium') return;
  const table = battle?.standings() ?? [];
  if (!table.length) { showLobbyWait(); return; }
  if (!podiumShown) {
    podiumShown = true;
    clearMatchLoader();
    battle!.playFinishClimax();
    const myCollege = me()?.college;
    const myRow = myCollege !== undefined ? table.find((f) => f.i === myCollege) : undefined;
    const rank = myRow ? table.indexOf(myRow) + 1 : 0;
    const meta = battle!.matchMeta();
    if (myRow) {
      recordMatch({
        college: myRow.i,
        female: myRow.female,
        rank,
        score: myRow.score,
        kos: myRow.kos,
        deaths: myRow.deaths,
        pubs: myRow.pubs,
        bestStreak: meta.bestStreak,
        durationSeconds: meta.durationSeconds,
      });
    }
    preloadFighters(); // the match is over, the connection is free again
    clearTimeout(podiumTimer);
    podiumTimer = window.setTimeout(() => {
      podiumTimer = 0;
      if (!battle || !net.room || net.room.phase !== 'podium') return;
      revealPodium(table, net.room);
    }, 1150);
    return;
  }
  if (podiumRevealed) {
    $('.podium')?.remove(); // the host may have changed, so redraw the buttons
    showPodium(table, room);
  }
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

let last = performance.now();
function loop(now: number) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000;
  last = now;
  if (!engine) return;
  if (battle && !podiumRevealed) { battle.frame(t, dt); engine.render(t, dt); }
  else if (engine.showcase.active) engine.renderShowcase(t, dt); // the menu is plain HTML; do not burn battery behind it
}
requestAnimationFrame(loop);
