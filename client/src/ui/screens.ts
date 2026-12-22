import { COLLEGES, type College } from '../../../shared/colleges';
import type { FighterSnap, PlayerInfo, RoomInfo } from '../../../shared/protocol';
import { isMuted, setMuted, sfx, unlockAudio } from '../audio';
import { createRoom, joinRoom, leaveRoom, me, net, socket } from '../net';
import { goFullscreen } from '../stage';
import { $, asset, esc, fighterId, hasCard, isTouch, offline, portrait, toast } from '../util';
import { ICON } from './icons';

const ui = $('#ui');
const crest = (c: College) => asset(`crest-${c.id.toLowerCase()}`);
const vars = (c: College) => `--c:${c.color};--trim:${c.trim};--glow:${c.glow}`;

export function onTap(sel: string, fn: () => void) {
  const el = $(sel);
  if (el) el.onclick = () => { sfx.tap(); fn(); };
}

// ---------------------------------------------------------------- splash
export function showSplash(next: () => void) {
  ui.innerHTML = `
    <section class="splash" style="background-image:url(${asset('splash')})">
      <img class="logo" src="${asset('logo')}" alt="Scoop Wars: Campus Battle" />
      <button id="enter" class="btn gold big">Tap to enter campus</button>
      <p class="tagline">Own the turf. Break the story.</p>
    </section>`;
  $('#enter').onclick = () => {
    unlockAudio();
    sfx.chime();
    if (isTouch) goFullscreen();
    next();
  };
}

// ---------------------------------------------------------------- menu
export function showMenu(prefill = '') {
  lastCalloutCollege = -1;
  ui.innerHTML = `
    <section class="splash menu" style="background-image:url(${asset('splash')})">
      <img class="logo small" src="${asset('logo')}" alt="Scoop Wars: Campus Battle" />
      <form class="panel" id="menuForm" autocomplete="off">
        <label>Your name<input id="name" maxlength="14" value="${esc(net.name)}" placeholder="Student" /></label>
        ${offline ? `<button type="submit" class="btn gold">Play against bots</button>
        <div class="or">with friends, using the internet</div>
        <a class="btn" href="https://scoop-wars.onrender.com/">Open the online game</a>` : `<button type="button" id="create" class="btn gold">Create a room</button>
        <div class="or">or join your group</div>
        <div class="row">
          <input id="code" aria-label="Room code" maxlength="10" value="${esc(prefill)}" placeholder="Room code" autocapitalize="characters" />
          <button type="submit" id="join" class="btn">Join</button>
        </div>`}
      </form>
    </section>`;
  const go = async (fn: () => ReturnType<typeof createRoom>) => {
    sfx.tap();
    net.name = $<HTMLInputElement>('#name').value.trim() || 'Student';
    try { localStorage.setItem('name', net.name); } catch { /* storage blocked */ }
    const buttons = ui.querySelectorAll('button');
    buttons.forEach((b) => { b.disabled = true; });
    const r = await fn();
    buttons.forEach((b) => { b.disabled = false; });
    if (!r.ok) toast(r.error);
  };
  if (!offline) $('#create').onclick = () => void go(createRoom);
  $('#menuForm').onsubmit = (e) => {
    e.preventDefault();
    if (offline) { void go(createRoom); return; }
    const code = $<HTMLInputElement>('#code').value.trim();
    if (!code) { toast('Type the 4-letter room code first.'); return; }
    void go(() => joinRoom(code));
  };
}

// ---------------------------------------------------------------- lobby
const dps = (c: College) => (c.dmg * c.volley.length) / c.fireCd;
const best = (f: (c: College) => number) => Math.max(...COLLEGES.map(f));
const STATS: [string, (c: College) => number, (c: College) => string][] = [
  ['Damage', (c) => c.dmg * c.volley.length, (c) => String(c.dmg * c.volley.length)],
  ['Fire rate', (c) => 1 / c.fireCd, (c) => `${(1 / c.fireCd).toFixed(1)}/s`],
  ['Range', (c) => c.range, (c) => `${c.range} m`],
  ['Damage / sec', dps, (c) => String(Math.round(dps(c)))],
];

export const chatLog: { name: string; college: number; text: string }[] = [];
let lastCalloutCollege = -1;
let heroDragged = false;

export function showLobby(room: RoomInfo) {
  const you = me()!, c = COLLEGES[you.college];
  const collegeChanged = you.college !== lastCalloutCollege;
  lastCalloutCollege = you.college;
  const others = room.players.filter((p) => p !== you && p.connected);
  const readyCount = others.filter((p) => p.ready).length;
  const canStart = readyCount === others.length && (room.bots || others.length > 0);
  const drawerOpen = !!$('#drawer') && $('#drawer').dataset.kind;

  const players = room.players.length, spare = COLLEGES.length - players, focus = document.activeElement?.closest<HTMLElement>('#ui button, #ui input');
  const focused = focus && (focus.id ? `#${focus.id}` : focus.dataset.i ? `.cards [data-i="${focus.dataset.i}"]` : `.who [data-f="${focus.dataset.f}"]`);
  const face = (i: number, female: boolean) => portrait(fighterId(COLLEGES[i].id, female));

  ui.innerHTML = `
    <section class="lobby" style="${vars(c)}">
      <header>
        <button id="leave" class="btn ghost">${ICON.back}Leave</button>
        ${offline ? '' : `<button id="copy" class="roomcode" title="Copy the invite link"><small>Room code</small><b>${esc(room.code)}</b>${ICON.copy}</button>`}
        <p class="count"><b>${players}</b> ${players === 1 ? 'player' : 'players'}${spare ? ` <i></i> <b>${spare}</b> ${room.bots ? (spare === 1 ? 'bot' : 'bots') : 'open'}` : ''}</p>
        ${offline ? '' : `<button id="chat" class="btn ghost">${ICON.chat}Chat</button>`}
        <button id="help" class="btn ghost">${ICON.help}How to play</button>
      </header>

      <div class="cols">
        <div class="panel info">
          <div class="title"><img src="${crest(c)}" alt="" /><div><h2>${c.role}</h2><p class="full">${esc(c.name)}</p></div></div>
          <p class="pub">Writes for <b>${esc(c.pub)}</b></p>
          <div class="skill"><span>${ICON.dash}</span><div><b>${c.dashName}</b>Quick dash out of danger.</div></div>
          <div class="skill"><span>${ICON.special}</span><div><b>${c.ultName}</b>${c.ultDesc}</div></div>
        </div>
        <div class="hero" role="img" aria-label="${c.id} ${c.role}"><i></i><p class="wait">Loading fighter</p>
          <div class="drag-hint${heroDragged ? ' faded' : ''}" aria-hidden="true">↻ Drag to rotate 360°</div>
          <div class="hero-callout${collegeChanged ? ' enter' : ''}">
            <div class="hc-top"><span class="hc-code">${c.id}</span><b class="hc-pub">${esc(c.pub)}</b></div>
            <p class="hc-role">${esc(c.role)} · ${esc(c.weapon)}</p>
            <p class="hc-ult">★ ${esc(c.ultName)}</p>
          </div>
          <div class="who" role="group" aria-label="Character">
            ${[false, true].map((f) => `<button data-f="${f ? 1 : ''}" class="${f === you.female ? 'on' : ''}" aria-pressed="${f === you.female}" ${you.ready ? 'disabled' : ''}><img src="${face(you.college, f)}" alt="" />${f ? 'Female' : 'Male'}</button>`).join('')}
          </div>
        </div>
        <div class="panel weapon">
          <h2>${c.weapon}</h2>
          <p class="full">${WEAPON_NOTE[c.shot]}</p>
          ${STATS.map(([n, f, show]) => `<div class="stat"><span>${n}</span><b>${show(c)}</b><i style="--v:${f(c) / best(f)}"></i></div>`).join('')}
        </div>
      </div>

      <nav class="cards" aria-label="Choose your college">
        ${COLLEGES.map((col, i) => {
          const p = room.players.find((q) => q.college === i), mine = p === you;
          const status = !p ? '' : !p.connected ? 'Offline' : p.host ? 'Host' : p.ready ? 'Ready' : 'Not ready';
          return `<button data-i="${i}" style="${vars(col)}" class="${mine ? 'on' : p ? 'taken' : ''}" aria-pressed="${mine}" aria-label="${col.id}, ${p ? `${esc(p.name)}, ${status}` : room.bots ? 'bot' : 'open'}" ${(p && !mine) || you.ready ? 'disabled' : ''}>
            ${hasCard(fighterId(col.id, p?.female ?? you.female)) ? `<img class="art" src="${asset(`card-${fighterId(col.id, p?.female ?? you.female)}`)}" alt="" /><img class="crest" src="${crest(col)}" alt="" />` : `<img class="big" src="${crest(col)}" alt="" />`}<strong>${col.id}</strong>
            <span class="seat"><b>${p ? (mine ? 'You' : esc(p.name)) : room.bots ? 'Bot' : 'Open'}</b><em class="${p?.ready ? 'ok' : ''}">${status}</em></span></button>`;
        }).join('')}
      </nav>

      <footer>
        ${you.host
          ? `<label class="switch" ${offline ? 'hidden' : ''}><input type="checkbox" id="bots" ${room.bots ? 'checked' : ''} /><i></i>Fill empty slots with AI bots</label>
             <button id="start" class="btn gold big" ${canStart ? '' : 'aria-disabled="true"'}>Start match</button>
             <p>${others.length ? `${readyCount} of ${others.length} ready` : offline ? 'You against six bots' : 'Share the room code to invite your group'}</p>`
          : `<p>${room.bots ? 'Bots will fill empty slots' : 'No bots this match'}</p>
             <button id="ready" class="btn big ${you.ready ? '' : 'gold'}">${you.ready ? 'Cancel ready' : 'Ready up'}</button>
             <p>${you.ready ? 'Waiting for the host to start' : 'Pick a fighter, then ready up'}</p>`}
      </footer>
    </section>`;
  if (focused) $(focused)?.focus({ preventScroll: true });

  const heroEl = $('.lobby .hero');
  if (heroEl) {
    let dragStartX: number | null = null;
    heroEl.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement | null)?.closest('.who')) return;
      dragStartX = e.clientX;
      heroEl.classList.add('dragging');
    });
    const endDrag = () => { dragStartX = null; heroEl.classList.remove('dragging'); };
    heroEl.addEventListener('pointermove', (e) => {
      if (dragStartX === null) return;
      if (Math.abs(e.clientX - dragStartX) > 8 && !heroDragged) {
        heroDragged = true;
        $('.drag-hint', heroEl)?.classList.add('faded');
      }
    });
    heroEl.addEventListener('pointerup', endDrag);
    heroEl.addEventListener('pointercancel', endDrag);
    heroEl.addEventListener('pointerleave', endDrag);
  }

  // Shown at once; the server's answer confirms it, or puts it back if someone else was faster.
  const choose = (change: Partial<PlayerInfo>, playTap = true) => { if (playTap) sfx.tap(); Object.assign(you, change); document.dispatchEvent(new Event('room-changed')); };
  onTap('#leave', () => { leaveRoom(); chatLog.length = 0; showMenu(); });
  onTap('#copy', () => {
    const link = `${location.origin}/?room=${room.code}`;
    if (!navigator.clipboard) { toast(`Room code: ${room.code}`); return; }
    navigator.clipboard.writeText(link).then(() => toast('Invite link copied.'), () => toast(`Room code: ${room.code}`));
  });
  onTap('#chat', openChat);
  onTap('#help', openHelp);
  onTap('#start', () => socket.emit('start'));
  const readyBtn = $('#ready');
  if (readyBtn) {
    readyBtn.onclick = () => {
      const lockingIn = !you.ready;
      if (lockingIn) {
        window.dispatchEvent(new Event('lobby-lockin'));
      } else {
        sfx.tap();
      }
      socket.emit('ready', lockingIn);
    };
  }
  const bots = $<HTMLInputElement>('#bots');
  if (bots) bots.onchange = () => socket.emit('bots', bots.checked);
  ui.querySelectorAll<HTMLButtonElement>('.cards button').forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.i);
      socket.emit('college', i);
      choose({ college: i }, false);
    };
  });
  ui.querySelectorAll<HTMLButtonElement>('.who button').forEach((b) => {
    b.onclick = () => { socket.emit('character', !!b.dataset.f); choose({ female: !!b.dataset.f }, false); };
  });
  // The lobby re-renders whenever anyone changes something; keep an open drawer open.
  if (drawerOpen === 'chat') openChat();
  if (drawerOpen === 'help') openHelp();
}
const WEAPON_NOTE: Record<College['shot'], string> = {
  rapid: 'Two quick bolts per shot',
  rocket: 'Explodes and hurts everyone close by',
  slow: 'Orbs that slow whoever they hit',
  spread: 'Three-way fan, deadly up close',
  sniper: 'Slow, heavy, very long range',
  pierce: 'Waves that pass through every rival',
  leech: 'Darts that heal you on every hit',
};

// ---------------------------------------------------------------- drawers
function drawer(kind: string, title: string, body: string) {
  // Outside #ui on purpose, so lobby re-renders do not wipe half-typed chat.
  $('#drawer')?.remove();
  const el = document.createElement('div');
  el.id = 'drawer';
  el.dataset.kind = kind;
  el.innerHTML = `<div class="panel" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button class="btn ghost" id="closeDrawer">Close</button></header>${body}</div>`;
  $('#stage').append(el);
  el.onclick = (e) => { if (e.target === el) closeDrawer(); };
  onTap('#closeDrawer', closeDrawer);
}
export const closeDrawer = () => $('#drawer')?.remove();

const chatLines = () => chatLog.map((m) => `<p><b style="color:${COLLEGES[m.college].trim}">${esc(m.name)}</b> ${esc(m.text)}</p>`).join('') || '<p class="dim">No messages yet.</p>';
export function openChat() {
  if ($('#drawer')?.dataset.kind === 'chat') return;
  drawer('chat', 'Room chat', `
    <div class="log">${chatLines()}</div>
    <div class="quick">${['Rush the tower!', 'Guard my dome!', 'Ready up!', 'GG!'].map((t) => `<button class="btn ghost">${t}</button>`).join('')}</div>
    <form class="row"><input maxlength="120" placeholder="Message" aria-label="Message" /><button class="btn">Send</button></form>`);
  const el = $('#drawer'), input = $<HTMLInputElement>('form input', el);
  $('form', el).onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) socket.emit('chat', input.value);
    input.value = '';
  };
  el.querySelectorAll<HTMLButtonElement>('.quick button').forEach((b) => { b.onclick = () => socket.emit('chat', b.textContent!); });
  scrollLog();
}
const scrollLog = () => { const l = $('#drawer .log'); if (l) l.scrollTop = l.scrollHeight; };
socket.on('chat', (m) => {
  chatLog.push(m);
  if (chatLog.length > 50) chatLog.shift();
  const log = $('#drawer .log');
  if (log) { log.innerHTML = chatLines(); scrollLog(); } else toast(`${m.name}: ${m.text}`);
});

export function openHelp() {
  if ($('#drawer')?.dataset.kind === 'help') return;
  drawer('help', 'How to play', `
    <ol class="help">
      <li>Grab a <b>Golden Scoop</b> near the Silahis Tower.</li>
      <li>Carry it into your own dome to <b>publish</b> it: +100 points, and your dome grows.</li>
      <li>Knock out rivals for +25. If they were carrying a Scoop, they drop it.</li>
      <li>Your dome heals you. The highest score after 2 minutes wins.</li>
    </ol>
    <table class="keys">
      <tr><th></th><th>Phone</th><th>Laptop</th></tr>
      <tr><td>Move</td><td>Left thumb</td><td>W A S D or arrows</td></tr>
      <tr><td>Fire</td><td>Hold Fire (aims for you)</td><td>Mouse, or Space to auto-aim</td></tr>
      <tr><td>Dash</td><td>Dash button</td><td>Shift</td></tr>
      <tr><td>Special issue</td><td>Special button at 100%</td><td>E</td></tr>
    </table>`);
}

// ---------------------------------------------------------------- podium
export function showPodium(standings: FighterSnap[], room: RoomInfo) {
  const you = me();
  const [first] = standings, w = COLLEGES[first.i];
  const mostKos = [...standings].sort((a, b) => b.kos - a.kos)[0];
  const rank = you ? standings.findIndex((f) => f.i === you.college) + 1 : 0;
  const tier = rank === 1 ? 'victory' : rank >= 2 && rank <= 3 ? 'top3' : 'defeat';
  const crestTitle = tier === 'victory' ? 'VICTORY!' : tier === 'top3' ? 'TOP 3 FINISH!' : 'DEFEAT';
  const crestSub = tier === 'victory' ? 'CAMPUS CHAMPION · #1' : tier === 'top3' ? `RANK #${rank} ON THE PODIUM` : `RANK #${rank || standings.length} · RECLAIM THE SCOOP`;
  const myCol = you ? COLLEGES[you.college] : w;
  const el = document.createElement('section');
  el.className = 'podium';
  el.setAttribute('style', vars(w));
  el.innerHTML = `
    <div class="paper">
      <p class="mast">Silahis</p>
      <p class="dateline"><span>Extra edition</span><span>Room ${esc(room.code)}</span><span>Final score</span></p>
      <h1>${esc(w.pub)} wins campus!</h1>
      <p class="deck">${esc(first.n)} (${w.id}) published ${first.pubs} ${first.pubs === 1 ? 'Scoop' : 'Scoops'} for ${first.score} points.
        ${mostKos.kos ? `${esc(mostKos.n)} (${COLLEGES[mostKos.i].id}) led with ${mostKos.kos} ${mostKos.kos === 1 ? 'knockout' : 'knockouts'}.` : ''}</p>
      <table><tr><th></th><th>College</th><th>Player</th><th>Scoops</th><th>KOs</th><th>Points</th></tr>
        ${standings.map((f, k) => `<tr class="${f.i === you?.college ? 'you' : ''}"><td>${k + 1}</td>
          <td><img src="${crest(COLLEGES[f.i])}" alt="" />${COLLEGES[f.i].id}</td><td>${esc(f.n)}</td><td>${f.pubs}</td><td>${f.kos}</td><td><b>${f.score}</b></td></tr>`).join('')}
      </table>
    </div>
    <div class="winners">
      <div class="podium-crest ${tier}" style="${vars(myCol)}">
        <div class="podium-rays" aria-hidden="true"></div>
        <div class="podium-badge"><img src="${crest(myCol)}" alt="" /></div>
        <div class="podium-banner">
          <i class="p-wing left" aria-hidden="true"></i>
          <h2 class="podium-title">${crestTitle}</h2>
          <i class="p-wing right" aria-hidden="true"></i>
        </div>
        <p class="podium-sub">${crestSub}</p>
      </div>
      <div class="stand">
        ${[1, 0, 2].map((k) => (standings[k] ? `<figure class="p${k + 1}" style="${vars(COLLEGES[standings[k].i])}"><figcaption>${k + 1}<small>${COLLEGES[standings[k].i].id}</small></figcaption></figure>` : '')).join('')}
      </div>
      <div class="row">
        <button id="quit" class="btn ghost">${offline ? 'Main menu' : 'Leave room'}</button>
        ${you?.host ? '<button id="again" class="btn gold">Back to lobby</button>' : '<p>Waiting for the host to return to the lobby</p>'}
      </div>
    </div>`;
  ui.append(el);
  onTap('#again', () => socket.emit('toLobby'));
  onTap('#quit', () => { leaveRoom(); chatLog.length = 0; document.dispatchEvent(new Event('left-room')); });
}

export function muteButton(el: HTMLElement) {
  const draw = () => { el.innerHTML = isMuted() ? ICON.mute : ICON.sound; el.setAttribute('aria-label', isMuted() ? 'Turn sound on' : 'Turn sound off'); };
  el.onclick = () => { setMuted(!isMuted()); draw(); };
  draw();
}
