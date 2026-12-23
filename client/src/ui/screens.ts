import { COLLEGES, type College } from '../../../shared/colleges';
import type { LeaderboardData, LeaderboardSort } from '../../../shared/leaderboard';
import { POWERS, POWER_KINDS } from '../../../shared/powers';
import type { FighterSnap, PlayerInfo, RoomInfo, RosterEntry } from '../../../shared/protocol';
import { isMuted, setMuted, sfx, unlockAudio } from '../audio';
import { fetchLeaderboard, sortLeaderboardPlayers } from '../leaderboard';
import { createRoom, joinRoom, leaveRoom, me, net, socket } from '../net';
import { getSettings, resetSettings, updateSettings, type ControlSize, type QualityMode } from '../settings';
import { goFullscreen } from '../stage';
import { charactersPlayedCount, favoriteFighter, formatPlayTime, loadStats, resetStats } from '../stats';
import { $, asset, esc, fighterId, hasCard, isTouch, offline, portrait, toast } from '../util';
import { ICON } from './icons';

const ui = $('#ui');
const crest = (c: College) => asset(`crest-${c.id.toLowerCase()}`);
const vars = (c: College) => `--c:${c.color};--trim:${c.trim};--glow:${c.glow}`;

const miniSvg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICON_PROFILE = miniSvg('<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0114 0"/>');
const ICON_POWERS = miniSvg('<path d="M13 2L5 13h6l-1 9 9-12h-6z"/>');

const LOAD_TIPS = [
  'Grab Golden Scoops near the Silahis Tower and deliver them to your dome for +100 points!',
  'Power-Up orbs spawn across campus — grab Aegis Barrier or Weapon Overcharge before a clash!',
  'Hyper Velocity doubles your bullet speed (2×) and boosts fire rate for 8 seconds!',
  'Turbo Sprint grants +42% faster movement and 2× dash recharge to outrun rivals!',
  'Iron Press gives 50% bullet resistance, slow immunity, and +750 instant HP!',
  'Breaking Surge instantly charges +45% of your Special Issue meter and heals +1200 HP!',
  'Your college dome heals you — retreat home when low or carrying a Scoop!',
];

export function onTap(sel: string, fn: () => void) {
  const el = $(sel);
  if (el) el.onclick = () => { sfx.tap(); fn(); };
}

// ---------------------------------------------------------------- loaders
export function showBootLoader(): { setProgress: (pct: number, label: string) => void; done: () => Promise<void> } {
  $('.loader.boot')?.remove();
  const stageEl = $('#stage');
  const el = document.createElement('section');
  el.className = 'loader boot';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  let tipIdx = Math.floor(Math.random() * LOAD_TIPS.length);
  let crestIdx = Math.floor(Math.random() * COLLEGES.length);
  const firstCol = COLLEGES[crestIdx];
  el.style.cssText = vars(firstCol);
  el.innerHTML = `
    <div class="loader-bg" aria-hidden="true"></div>
    <div class="loader-inner">
      <img class="loader-logo" src="${asset('logo')}" alt="Scoop Wars: Campus Battle" />
      <div class="loader-crest" aria-hidden="true">
        <i class="ring ring-a"></i>
        <i class="ring ring-b"></i>
        <img class="crest-img" src="${crest(firstCol)}" alt="" />
      </div>
      <div class="loader-bar-wrap">
        <div class="loader-head">
          <span class="loader-label">Initializing 3D Engine…</span>
          <b class="loader-pct">0%</b>
        </div>
        <div class="loader-track"><div class="loader-fill" style="width:0%"></div></div>
      </div>
      <p class="loader-tip"><b>PRESS TIP</b><span>${esc(LOAD_TIPS[tipIdx])}</span></p>
    </div>`;
  stageEl.append(el);

  const labelEl = $('.loader-label', el);
  const pctEl = $('.loader-pct', el);
  const fillEl = $('.loader-fill', el);
  const tipSpan = $('.loader-tip span', el);
  const crestImg = $<HTMLImageElement>('.crest-img', el);

  const tipTimer = window.setInterval(() => {
    tipIdx = (tipIdx + 1) % LOAD_TIPS.length;
    crestIdx = (crestIdx + 1) % COLLEGES.length;
    const nextCol = COLLEGES[crestIdx];
    el.style.cssText = vars(nextCol);
    crestImg.src = crest(nextCol);
    tipSpan.textContent = LOAD_TIPS[tipIdx];
  }, 2400);

  let finished = false;
  const setProgress = (pct: number, label: string) => {
    if (finished) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    labelEl.textContent = label;
    pctEl.textContent = `${clamped}%`;
    fillEl.style.width = `${clamped}%`;
  };

  const done = () => new Promise<void>((resolve) => {
    if (finished) { resolve(); return; }
    setProgress(100, 'Ready!');
    finished = true;
    clearInterval(tipTimer);
    window.setTimeout(() => {
      el.classList.add('out');
      window.setTimeout(() => {
        el.remove();
        resolve();
      }, 320);
    }, 120);
  });

  return { setProgress, done };
}

export function showMatchLoader(roster: RosterEntry[], myCollege: number): { setProgress: (pct: number, label: string) => void; done: () => Promise<void> } {
  $('.loader.match')?.remove();
  const stageEl = $('#stage');
  const el = document.createElement('section');
  el.className = 'loader match';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');

  const ordered = [...roster].sort((a, b) => a.i - b.i);
  const powerTip = POWERS[POWER_KINDS[Math.floor(Math.random() * POWER_KINDS.length)]];

  el.innerHTML = `
    <div class="loader-bg" aria-hidden="true"></div>
    <div class="match-inner">
      <header class="match-head">
        <span class="match-kicker">LIVE CAMPUS BROADCAST</span>
        <h2>PRESS EDITION STARTING — DEPLOYING TO CAMPUS</h2>
      </header>
      <div class="match-grid">
        ${ordered.map((entry) => {
          const col = COLLEGES[entry.i] ?? COLLEGES[0];
          const isMe = entry.i === myCollege;
          const fid = fighterId(col.id, entry.female);
          return `<article class="mcard${isMe ? ' me-card' : ''}" style="${vars(col)}">
            ${isMe ? '<span class="you-tag">YOU</span>' : entry.bot ? '<span class="bot-tag">BOT</span>' : ''}
            <img class="mcard-face" src="${portrait(fid)}" alt="" />
            <div class="mcard-foot">
              <img class="mcard-crest" src="${crest(col)}" alt="" />
              <div class="mcard-meta">
                <strong>${col.id}</strong>
                <span>${esc(entry.n)}</span>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>
      <div class="match-bottom">
        <div class="loader-bar-wrap">
          <div class="loader-head">
            <span class="loader-label">Deploying fighters to campus…</span>
            <b class="loader-pct">15%</b>
          </div>
          <div class="loader-track"><div class="loader-fill" style="width:15%"></div></div>
        </div>
        <div class="power-strip" style="--p-c:${powerTip.color};--p-g:${powerTip.glow}">
          <span class="ps-ico">${powerTip.icon}</span>
          <p><b>${esc(powerTip.name)}</b> — ${esc(powerTip.desc)}</p>
        </div>
      </div>
    </div>`;
  stageEl.append(el);

  const labelEl = $('.loader-label', el);
  const pctEl = $('.loader-pct', el);
  const fillEl = $('.loader-fill', el);
  let finished = false;

  const setProgress = (pct: number, label: string) => {
    if (finished) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    labelEl.textContent = label;
    pctEl.textContent = `${clamped}%`;
    fillEl.style.width = `${clamped}%`;
  };

  const done = () => new Promise<void>((resolve) => {
    if (finished) { resolve(); return; }
    setProgress(100, 'Arena live!');
    finished = true;
    window.setTimeout(() => {
      el.classList.add('out');
      window.setTimeout(() => {
        el.remove();
        resolve();
      }, 320);
    }, 90);
  });

  return { setProgress, done };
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
function careerStripHtml() {
  const s = loadStats();
  const played = charactersPlayedCount(s);
  return `
    <div class="cs-stats">
      <div><small>Hours</small><b>${formatPlayTime(s.playSeconds)}</b></div>
      <div><small>KOs / Deaths</small><b>${s.kos} / ${s.deaths}</b></div>
      <div><small>Wins</small><b>${s.wins}</b></div>
      <div><small>Chars</small><b>${played}/${COLLEGES.length * 2}</b></div>
    </div>
    <div class="cs-actions">
      <button type="button" id="openCareer" class="btn career-btn">${ICON_PROFILE}Career &amp; Power-Ups</button>
      <button type="button" id="openLeaderboard" class="btn gold lb-btn">${ICON.trophy}Leaderboard</button>
      <button type="button" id="openSettings" class="btn ghost">${ICON.gear}Settings</button>
    </div>`;
}

function refreshCareerStrip() {
  const strip = $('.career-strip');
  if (!strip) return;
  strip.innerHTML = careerStripHtml();
  onTap('#openCareer', () => openProfile('overview'));
  onTap('#openLeaderboard', () => openLeaderboard());
  onTap('#openSettings', () => openSettings());
}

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
      <div class="career-strip" aria-label="Press Pass Career Stats">${careerStripHtml()}</div>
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
  onTap('#openCareer', () => openProfile('overview'));
  onTap('#openLeaderboard', () => openLeaderboard());
  onTap('#openSettings', () => openSettings());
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
let activeProfileTab: 'overview' | 'fighters' | 'powers' = 'overview';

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
        <button id="profile" class="btn ghost">${ICON_PROFILE}Career</button>
        <button id="leaderboard" class="btn ghost">${ICON.trophy}Ranks</button>
        <button id="powers" class="btn ghost">${ICON_POWERS}Power-Ups</button>
        ${offline ? '' : `<button id="chat" class="btn ghost">${ICON.chat}Chat</button>`}
        <button id="help" class="btn ghost">${ICON.help}How to play</button>
        <button id="settings" class="btn ghost">${ICON.gear}Settings</button>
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
  onTap('#profile', () => openProfile('overview'));
  onTap('#leaderboard', () => openLeaderboard());
  onTap('#powers', () => openProfile('powers'));
  onTap('#chat', openChat);
  onTap('#help', openHelp);
  onTap('#settings', () => openSettings());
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
  if (drawerOpen === 'profile') openProfile(activeProfileTab);
  if (drawerOpen === 'settings') openSettings();
  if (drawerOpen === 'leaderboard') openLeaderboard();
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
function drawer(kind: string, title: string, body: string, panelClass = '') {
  // Outside #ui on purpose, so lobby re-renders do not wipe half-typed chat.
  $('#drawer')?.remove();
  const el = document.createElement('div');
  el.id = 'drawer';
  el.dataset.kind = kind;
  el.innerHTML = `<div class="panel${panelClass ? ` ${panelClass}` : ''}" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button class="btn ghost" id="closeDrawer">Close</button></header>${body}</div>`;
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

function parseFighterId(id: string) {
  const female = id.endsWith('-f');
  const code = id.slice(0, -2).toUpperCase();
  const col = COLLEGES.find((c) => c.id === code) ?? COLLEGES[0];
  return { col, female };
}

export function openProfile(initialTab: 'overview' | 'fighters' | 'powers' = 'overview'): void {
  activeProfileTab = initialTab;
  const s = loadStats();
  const totalFighters = COLLEGES.length * 2;
  const playedCount = charactersPlayedCount(s);
  const winRate = s.matches > 0 ? Math.round((s.wins / s.matches) * 100) : 0;
  const kd = s.deaths > 0 ? (s.kos / s.deaths).toFixed(2) : s.kos > 0 ? `${s.kos}.00` : '0.00';
  const fav = favoriteFighter(s);

  const overviewHtml = () => {
    let favHtml = `<div class="fav-card empty">
      <div class="fav-info"><small>FAVORITE CHARACTER</small><b>No matches recorded yet</b><p>Play a campus battle to build your Press Dossier.</p></div>
    </div>`;
    if (fav) {
      const { col, female } = parseFighterId(fav.id);
      favHtml = `<div class="fav-card" style="${vars(col)}">
        <img class="fav-face" src="${portrait(fav.id)}" alt="" />
        <div class="fav-info">
          <small>FAVORITE CHARACTER</small>
          <div class="fav-title"><img src="${crest(col)}" alt="" /><b>${col.id} · ${esc(col.role)}</b><span>${female ? 'Female' : 'Male'}</span></div>
          <p>${fav.rec.matches} ${fav.rec.matches === 1 ? 'match' : 'matches'} · ${fav.rec.wins}W · ${fav.rec.kos} KOs · ${formatPlayTime(fav.rec.playSeconds)}</p>
        </div>
      </div>`;
    }
    return `
      <div class="dos-overview">
        <div class="dos-grid">
          <div class="dstat hi"><small>Time Played</small><b>${formatPlayTime(s.playSeconds)}</b><span>Campus hours</span></div>
          <div class="dstat hi"><small>Characters Played</small><b>${playedCount} / ${totalFighters}</b><span>${Math.round((playedCount / totalFighters) * 100)}% roster</span></div>
          <div class="dstat"><small>Matches &amp; Win Rate</small><b>${s.matches}</b><span>${winRate}% WR · ${s.wins}W · ${s.top3} Top 3</span></div>
          <div class="dstat"><small>Total KOs</small><b>${s.kos}</b><span>Rivals knocked out</span></div>
          <div class="dstat"><small>Deaths &amp; K/D</small><b>${s.deaths}</b><span>K/D ${kd}</span></div>
          <div class="dstat"><small>Best Kill Streak</small><b>${s.bestStreak}</b><span>Peak rampage</span></div>
          <div class="dstat"><small>Scoops Published</small><b>${s.pubs}</b><span>Front-page stories</span></div>
          <div class="dstat"><small>Power-Ups Grabbed</small><b>${s.powers}</b><span>Campus boosts</span></div>
          <div class="dstat"><small>Highest Score</small><b>${s.bestScore}</b><span>Personal best</span></div>
        </div>
        <div class="dos-foot">
          ${favHtml}
          <button type="button" id="resetStatsBtn" class="btn ghost danger-btn">Reset Stats</button>
        </div>
      </div>`;
  };

  const fightersHtml = () => {
    const cards: string[] = [];
    for (const col of COLLEGES) {
      for (const female of [false, true]) {
        const fid = fighterId(col.id, female);
        const rec = s.byFighter[fid];
        const played = !!rec && (rec.matches > 0 || rec.playSeconds >= 5);
        cards.push(`
          <article class="fcard ${played ? 'played' : 'unplayed'}" style="${vars(col)}">
            <div class="fcard-top">
              <img class="fcard-face" src="${portrait(fid)}" alt="" />
              <img class="fcard-crest" src="${crest(col)}" alt="" />
              <span class="fcard-badge">${played ? 'PLAYED' : 'NEW'}</span>
            </div>
            <div class="fcard-body">
              <div class="fcard-name"><strong>${col.id}</strong><span>${female ? 'Female' : 'Male'}</span></div>
              <div class="fcard-nums">
                <span>${rec?.matches ?? 0}M · ${rec?.wins ?? 0}W</span>
                <span>${rec?.kos ?? 0} KO · ${formatPlayTime(rec?.playSeconds ?? 0)}</span>
              </div>
            </div>
          </article>`);
      }
    }
    return `<div class="dos-fighters">${cards.join('')}</div>`;
  };

  const powersHtml = () => `
    <div class="dos-powers">
      ${POWER_KINDS.map((kind) => {
        const p = POWERS[kind];
        return `<article class="pcard" style="--p-c:${p.color};--p-g:${p.glow}">
          <div class="pcard-ico" aria-hidden="true">${p.icon}</div>
          <div class="pcard-info">
            <div class="pcard-head">
              <b>${esc(p.name)}</b>
              <span class="pcard-short">${esc(p.short)}</span>
              <em class="pcard-dur">${p.duration > 0 ? `${p.duration}s` : 'Instant'}</em>
            </div>
            <p>${esc(p.desc)}</p>
          </div>
        </article>`;
      }).join('')}
    </div>`;

  const body = `
    <nav class="dos-tabs" role="tablist" aria-label="Press Dossier sections">
      <button type="button" role="tab" data-tab="overview" class="${initialTab === 'overview' ? 'on' : ''}" aria-selected="${initialTab === 'overview'}">Overview</button>
      <button type="button" role="tab" data-tab="fighters" class="${initialTab === 'fighters' ? 'on' : ''}" aria-selected="${initialTab === 'fighters'}">14 Fighters (${playedCount}/${totalFighters})</button>
      <button type="button" role="tab" data-tab="powers" class="${initialTab === 'powers' ? 'on' : ''}" aria-selected="${initialTab === 'powers'}">Power-Ups</button>
    </nav>
    <div class="dos-body">
      ${initialTab === 'overview' ? overviewHtml() : initialTab === 'fighters' ? fightersHtml() : powersHtml()}
    </div>`;

  drawer('profile', 'Press Dossier', body, 'dossier');
  const root = $('#drawer');
  root.querySelectorAll<HTMLButtonElement>('.dos-tabs button').forEach((btn) => {
    btn.onclick = () => {
      sfx.tap();
      const tab = btn.dataset.tab as 'overview' | 'fighters' | 'powers';
      if (tab && tab !== activeProfileTab) openProfile(tab);
    };
  });

  const resetBtn = $<HTMLButtonElement>('#resetStatsBtn', root);
  if (resetBtn) {
    let armed = false;
    let armTimer = 0;
    resetBtn.onclick = () => {
      sfx.tap();
      if (!armed) {
        armed = true;
        resetBtn.textContent = 'Confirm Reset?';
        resetBtn.classList.add('armed');
        armTimer = window.setTimeout(() => {
          armed = false;
          resetBtn.textContent = 'Reset Stats';
          resetBtn.classList.remove('armed');
        }, 4000);
        return;
      }
      clearTimeout(armTimer);
      resetStats();
      refreshCareerStrip();
      toast('Career stats reset.');
      openProfile('overview');
    };
  }
}

// ---------------------------------------------------------------- settings
type SettingsTab = 'audio' | 'graphics' | 'controls';
let activeSettingsTab: SettingsTab = 'audio';

const QUALITY_INFO: Record<QualityMode, string> = {
  auto: 'Auto adapts resolution and effects to your device.',
  high: 'Full resolution, sharp shadows, and maximum campus detail.',
  medium: 'Balanced clarity and smooth frame rate on most devices.',
  low: 'Low saves battery & boosts FPS on older phones.',
};

function syncMuteButtons() {
  const muted = isMuted();
  document.querySelectorAll<HTMLElement>('.snd').forEach((el) => {
    el.innerHTML = muted ? ICON.mute : ICON.sound;
    el.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  });
}

export function openSettings(): void {
  if ($('#drawer')?.dataset.kind === 'settings') return;

  const body = `
    <nav class="set-tabs" role="tablist" aria-label="Settings sections">
      <button type="button" role="tab" data-tab="audio" class="${activeSettingsTab === 'audio' ? 'on' : ''}" aria-selected="${activeSettingsTab === 'audio'}">Audio</button>
      <button type="button" role="tab" data-tab="graphics" class="${activeSettingsTab === 'graphics' ? 'on' : ''}" aria-selected="${activeSettingsTab === 'graphics'}">Graphics</button>
      <button type="button" role="tab" data-tab="controls" class="${activeSettingsTab === 'controls' ? 'on' : ''}" aria-selected="${activeSettingsTab === 'controls'}">Controls</button>
    </nav>
    <div class="set-body"></div>
    <footer class="set-foot">
      <button type="button" id="setReset" class="btn ghost danger-btn">Reset Defaults</button>
      <button type="button" id="setDone" class="btn gold">Done</button>
    </footer>`;

  drawer('settings', 'Settings', body, 'settings-box');
  const root = $('#drawer');
  const bodyEl = $('.set-body', root);

  const renderTab = () => {
    const s = getSettings();
    root.querySelectorAll<HTMLButtonElement>('.set-tabs button').forEach((b) => {
      const on = b.dataset.tab === activeSettingsTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });

    if (activeSettingsTab === 'audio') {
      const soundOn = !isMuted();
      bodyEl.innerHTML = `
        <div class="srow">
          <div class="srow-info"><b>Master Sound</b><small>Toggle all game music and sound effects</small></div>
          <label class="switch"><input type="checkbox" id="setSound" ${soundOn ? 'checked' : ''} /><i></i></label>
        </div>
        <div class="srow stack">
          <div class="srow-head"><b>Background Music (BGM)</b><span class="sval" id="setBgmVal">${s.bgmVol}%</span></div>
          <input type="range" class="srange" id="setBgm" min="0" max="100" step="1" value="${s.bgmVol}" style="--pct:${s.bgmVol}%" aria-label="Background Music Volume" />
        </div>
        <div class="srow stack">
          <div class="srow-head"><b>Sound Effects (SFX)</b><span class="sval" id="setSfxVal">${s.sfxVol}%</span></div>
          <input type="range" class="srange" id="setSfx" min="0" max="100" step="1" value="${s.sfxVol}" style="--pct:${s.sfxVol}%" aria-label="Sound Effects Volume" />
        </div>
        <div class="srow">
          <div class="srow-info"><b>Sound Preview</b><small>Play a chime to test your current SFX volume</small></div>
          <button type="button" id="setTestSfx" class="btn ghost set-test">Test Sound</button>
        </div>`;

      const snd = $<HTMLInputElement>('#setSound', bodyEl);
      snd.onchange = () => {
        setMuted(!snd.checked);
        syncMuteButtons();
        if (snd.checked) { unlockAudio(); sfx.tap(); }
      };

      const bgmEl = $<HTMLInputElement>('#setBgm', bodyEl);
      const bgmVal = $('#setBgmVal', bodyEl);
      bgmEl.oninput = () => {
        const v = Number(bgmEl.value);
        bgmEl.style.setProperty('--pct', `${v}%`);
        bgmVal.textContent = `${v}%`;
        updateSettings({ bgmVol: v });
      };

      const sfxEl = $<HTMLInputElement>('#setSfx', bodyEl);
      const sfxVal = $('#setSfxVal', bodyEl);
      sfxEl.oninput = () => {
        const v = Number(sfxEl.value);
        sfxEl.style.setProperty('--pct', `${v}%`);
        sfxVal.textContent = `${v}%`;
        updateSettings({ sfxVol: v });
      };

      $('#setTestSfx', bodyEl).onclick = () => {
        unlockAudio();
        if (isMuted()) { toast('Master Sound is muted.'); return; }
        sfx.powerUp('ult');
      };
      return;
    }

    if (activeSettingsTab === 'graphics') {
      const qualities: [QualityMode, string][] = [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
      bodyEl.innerHTML = `
        <div class="srow stack">
          <div class="srow-head">
            <b>Graphics Quality</b>
            <small id="setQualDesc">${QUALITY_INFO[s.quality]}</small>
          </div>
          <div class="seg" role="group" aria-label="Graphics Quality">
            ${qualities.map(([q, label]) => `<button type="button" data-q="${q}" class="${s.quality === q ? 'on' : ''}" aria-pressed="${s.quality === q}">${label}</button>`).join('')}
          </div>
        </div>
        <div class="srow">
          <div class="srow-info"><b>Show FPS &amp; Ping</b><small>Display live frame rate and latency in battle</small></div>
          <label class="switch"><input type="checkbox" id="setPerf" ${s.showPerf ? 'checked' : ''} /><i></i></label>
        </div>
        <div class="srow">
          <div class="srow-info"><b>Camera Shake &amp; Recoil</b><small>Dynamic screen kick on shots, blasts, and KOs</small></div>
          <label class="switch"><input type="checkbox" id="setShake" ${s.cameraShake ? 'checked' : ''} /><i></i></label>
        </div>
        <div class="srow">
          <div class="srow-info"><b>Reduced Flash &amp; Motion</b><small>Disables hit flashes, KO vignettes, and pulsing overlays</small></div>
          <label class="switch"><input type="checkbox" id="setCalm" ${s.reducedMotion ? 'checked' : ''} /><i></i></label>
        </div>`;

      const qualDesc = $('#setQualDesc', bodyEl);
      bodyEl.querySelectorAll<HTMLButtonElement>('.seg button').forEach((btn) => {
        btn.onclick = () => {
          sfx.tap();
          const quality = btn.dataset.q as QualityMode;
          updateSettings({ quality });
          bodyEl.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) => {
            const on = b === btn;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
          });
          qualDesc.textContent = QUALITY_INFO[quality];
        };
      });

      const perf = $<HTMLInputElement>('#setPerf', bodyEl);
      perf.onchange = () => { sfx.tap(); updateSettings({ showPerf: perf.checked }); };

      const shake = $<HTMLInputElement>('#setShake', bodyEl);
      shake.onchange = () => { sfx.tap(); updateSettings({ cameraShake: shake.checked }); };

      const calm = $<HTMLInputElement>('#setCalm', bodyEl);
      calm.onchange = () => { sfx.tap(); updateSettings({ reducedMotion: calm.checked }); };
      return;
    }

    // Controls tab
    const sizes: [ControlSize, string][] = [['compact', 'Compact'], ['normal', 'Normal'], ['large', 'Large']];
    bodyEl.innerHTML = `
      <div class="srow">
        <div class="srow-info"><b>Auto-Aim Assist</b><small>Lock onto nearby rivals automatically when firing</small></div>
        <label class="switch"><input type="checkbox" id="setAim" ${s.autoAim ? 'checked' : ''} /><i></i></label>
      </div>
      <div class="srow">
        <div class="srow-info"><b>Touch Controls Size</b><small>Scale joystick and action buttons on touchscreens</small></div>
        <div class="seg" role="group" aria-label="Touch Controls Size">
          ${sizes.map(([sz, label]) => `<button type="button" data-cs="${sz}" class="${s.controlSize === sz ? 'on' : ''}" aria-pressed="${s.controlSize === sz}">${label}</button>`).join('')}
        </div>
      </div>
      <div class="srow">
        <div class="srow-info"><b>Left-Handed Layout</b><small>Swaps joystick and action buttons on screen</small></div>
        <label class="switch"><input type="checkbox" id="setLeft" ${s.leftHanded ? 'checked' : ''} /><i></i></label>
      </div>
      <div class="srow">
        <div class="srow-info"><b>Haptic Vibration</b><small>Subtle mobile feedback on hits, dashes, and specials</small></div>
        <label class="switch"><input type="checkbox" id="setHaptics" ${s.haptics ? 'checked' : ''} /><i></i></label>
      </div>
      <div class="srow">
        <div class="srow-info"><b>Player Display Name</b><small>Saved immediately for your next match</small></div>
        <input type="text" id="setName" class="set-name" maxlength="14" value="${esc(net.name)}" placeholder="Student" autocomplete="off" aria-label="Player Display Name" />
      </div>`;

    const aim = $<HTMLInputElement>('#setAim', bodyEl);
    aim.onchange = () => { sfx.tap(); updateSettings({ autoAim: aim.checked }); };

    bodyEl.querySelectorAll<HTMLButtonElement>('.seg button').forEach((btn) => {
      btn.onclick = () => {
        sfx.tap();
        const controlSize = btn.dataset.cs as ControlSize;
        updateSettings({ controlSize });
        bodyEl.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', String(on));
        });
      };
    });

    const left = $<HTMLInputElement>('#setLeft', bodyEl);
    left.onchange = () => { sfx.tap(); updateSettings({ leftHanded: left.checked }); };

    const haptics = $<HTMLInputElement>('#setHaptics', bodyEl);
    haptics.onchange = () => { sfx.tap(); updateSettings({ haptics: haptics.checked }); };

    const nameEl = $<HTMLInputElement>('#setName', bodyEl);
    nameEl.oninput = () => {
      const trimmed = nameEl.value.trim();
      net.name = trimmed || 'Student';
      try { localStorage.setItem('name', trimmed); } catch { /* storage blocked */ }
      const menuInput = $<HTMLInputElement>('#name');
      if (menuInput) menuInput.value = nameEl.value;
    };
  };

  root.querySelectorAll<HTMLButtonElement>('.set-tabs button').forEach((btn) => {
    btn.onclick = () => {
      sfx.tap();
      const tab = btn.dataset.tab as SettingsTab;
      if (tab && tab !== activeSettingsTab) {
        activeSettingsTab = tab;
        renderTab();
      }
    };
  });

  onTap('#setReset', () => {
    resetSettings();
    setMuted(false);
    syncMuteButtons();
    renderTab();
    toast('Settings restored to defaults.');
  });
  onTap('#setDone', closeDrawer);

  renderTab();
}

// ---------------------------------------------------------------- leaderboard
type LeaderboardTab = 'players' | 'colleges';
let activeLbTab: LeaderboardTab = 'players';
let activeLbSort: LeaderboardSort = 'score';

export function openLeaderboard(initialTab?: LeaderboardTab): void {
  if (initialTab) activeLbTab = initialTab;
  if ($('#drawer')?.dataset.kind === 'leaderboard') return;

  const body = `
    <div class="lb-meta">
      <div class="lb-status" id="lbStatus"><i class="dot"></i><span>Loading campus rankings…</span></div>
      <button type="button" id="lbRefresh" class="btn ghost lb-ref">↻ Refresh</button>
    </div>
    <nav class="lb-tabs" role="tablist" aria-label="Leaderboard sections">
      <button type="button" role="tab" data-tab="players" class="${activeLbTab === 'players' ? 'on' : ''}" aria-selected="${activeLbTab === 'players'}">Top Reporters</button>
      <button type="button" role="tab" data-tab="colleges" class="${activeLbTab === 'colleges' ? 'on' : ''}" aria-selected="${activeLbTab === 'colleges'}">7-College War</button>
    </nav>
    <div class="lb-body" id="lbBody"><p class="lb-empty">Fetching latest standings…</p></div>
    <footer class="lb-foot" id="lbFoot"></footer>`;

  drawer('leaderboard', 'Campus Leaderboard', body, 'lb-box');
  const root = $('#drawer');
  const bodyEl = $('#lbBody', root);
  const footEl = $('#lbFoot', root);
  const statusEl = $('#lbStatus', root);
  let data: LeaderboardData | null = null;

  const render = () => {
    if (!root.isConnected || !data) return;
    root.querySelectorAll<HTMLButtonElement>('.lb-tabs button').forEach((b) => {
      const on = b.dataset.tab === activeLbTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });

    const isLive = data.source === 'live';
    statusEl.className = `lb-status ${isLive ? 'live' : 'local'}`;
    statusEl.innerHTML = `<i class="dot"></i><span>${isLive ? 'LIVE SERVER' : 'LOCAL / OFFLINE'} · ${data.totalMatches} ${data.totalMatches === 1 ? 'match' : 'matches'} recorded</span>`;

    const myName = (net.name || 'Student').trim().toLowerCase();

    if (activeLbTab === 'players') {
      const sorted = sortLeaderboardPlayers(data.players, activeLbSort);
      const myIdx = sorted.findIndex((p) => p.id === myName || p.name.trim().toLowerCase() === myName);
      const myEntry = myIdx >= 0 ? sorted[myIdx] : null;
      const sorts: [LeaderboardSort, string][] = [
        ['score', 'Total Score'],
        ['wins', 'Wins'],
        ['kos', 'Elims'],
        ['bestScore', 'Best Match'],
      ];

      if (!sorted.length) {
        bodyEl.innerHTML = `
          <div class="lb-empty-card">
            <div class="lb-empty-ico">${ICON.trophy}</div>
            <b>No Ranked Reporters Yet</b>
            <p>Finish a match to put your name and college publication on the Campus Leaderboard!</p>
          </div>`;
      } else {
        const top3 = sorted.slice(0, 3);
        const podiumHtml = `
          <div class="lb-podium">
            ${top3.map((p, idx) => {
              const col = COLLEGES[p.college] ?? COLLEGES[0];
              const medal = idx === 0 ? 'gold' : idx === 1 ? 'silver' : 'bronze';
              const isMe = p.id === myName || p.name.trim().toLowerCase() === myName;
              const metric = activeLbSort === 'wins' ? `${p.wins}W` : activeLbSort === 'kos' ? `${p.kos} KOs` : activeLbSort === 'bestScore' ? `${p.bestScore} Best` : `${p.score.toLocaleString()} pts`;
              return `<article class="lb-top ${medal}${isMe ? ' is-me' : ''}" style="${vars(col)}">
                <span class="lb-rank">#${idx + 1}</span>
                <img class="lb-crest" src="${crest(col)}" alt="" />
                <div class="lb-top-info">
                  <strong>${esc(p.name)}${isMe ? ' <em>YOU</em>' : ''}</strong>
                  <small>${col.id} · ${esc(col.pub)}</small>
                </div>
                <b class="lb-top-val">${metric}</b>
              </article>`;
            }).join('')}
          </div>`;

        const tableHtml = `
          <div class="lb-table-wrap">
            <table class="lb-table">
              <thead><tr><th>#</th><th>Reporter</th><th>College</th><th>Wins</th><th>K/D</th><th>Scoops</th><th>Best</th><th>Score</th></tr></thead>
              <tbody>
                ${sorted.map((p, idx) => {
                  const col = COLLEGES[p.college] ?? COLLEGES[0];
                  const isMe = p.id === myName || p.name.trim().toLowerCase() === myName;
                  const kd = p.deaths > 0 ? (p.kos / p.deaths).toFixed(1) : p.kos > 0 ? `${p.kos}.0` : '0.0';
                  return `<tr class="${isMe ? 'me-row' : ''}" style="${vars(col)}">
                    <td class="rk rk-${idx + 1}">${idx + 1}</td>
                    <td class="nm"><b>${esc(p.name)}</b>${isMe ? '<span class="you-pill">YOU</span>' : ''}</td>
                    <td class="cl"><img src="${crest(col)}" alt="" /><span>${col.id}</span></td>
                    <td>${p.wins}</td>
                    <td>${kd}</td>
                    <td>${p.pubs}</td>
                    <td>${p.bestScore.toLocaleString()}</td>
                    <td class="sc"><b>${p.score.toLocaleString()}</b></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`;

        bodyEl.innerHTML = `
          <div class="lb-sorts" role="group" aria-label="Sort leaderboard by">
            ${sorts.map(([k, label]) => `<button type="button" data-sort="${k}" class="${activeLbSort === k ? 'on' : ''}">${label}</button>`).join('')}
          </div>
          ${podiumHtml}
          ${tableHtml}`;

        bodyEl.querySelectorAll<HTMLButtonElement>('.lb-sorts button').forEach((btn) => {
          btn.onclick = () => {
            sfx.tap();
            activeLbSort = btn.dataset.sort as LeaderboardSort;
            render();
          };
        });
      }

      footEl.innerHTML = myEntry
        ? `<div class="lb-me-bar"><span>Your Standing</span><b>#${myIdx + 1} · ${esc(myEntry.name)}</b><span>${myEntry.wins}W · ${myEntry.kos} KOs · ${myEntry.score.toLocaleString()} pts</span></div>`
        : `<div class="lb-me-bar dim"><span>Your Standing (${esc(net.name || 'Student')})</span><b>Unranked — finish a match to climb the board!</b></div>`;
      return;
    }

    // 7-College War standings
    const maxScore = Math.max(1, ...data.colleges.map((c) => c.score));
    bodyEl.innerHTML = `
      <div class="lb-colleges">
        ${data.colleges.map((row, idx) => {
          const col = COLLEGES[row.college] ?? COLLEGES[0];
          const pct = Math.max(4, Math.round((row.score / maxScore) * 100));
          return `<article class="lb-col-row${idx === 0 && row.score > 0 ? ' leader' : ''}" style="${vars(col)}">
            <span class="lb-col-rk">#${idx + 1}</span>
            <img class="lb-col-crest" src="${crest(col)}" alt="" />
            <div class="lb-col-main">
              <div class="lb-col-head">
                <b>${col.id}</b>
                <span class="lb-col-pub">${esc(col.pub)}</span>
                <em class="lb-col-score">${row.score.toLocaleString()} pts</em>
              </div>
              <div class="lb-col-bar"><i style="width:${row.score > 0 ? pct : 0}%"></i></div>
              <div class="lb-col-stats">
                <span><b>${row.wins}</b> Wins</span>
                <span><b>${row.pubs}</b> Scoops</span>
                <span><b>${row.kos}</b> KOs</span>
                <span><b>${row.matches}</b> Matches</span>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>`;

    const lead = data.colleges[0];
    const leadCol = lead && lead.score > 0 ? COLLEGES[lead.college] : null;
    footEl.innerHTML = leadCol
      ? `<div class="lb-me-bar"><span>Campus Leader</span><b style="color:${leadCol.trim}">${leadCol.id} · ${esc(leadCol.pub)}</b><span>${lead.wins}W · ${lead.pubs} Scoops · ${lead.score.toLocaleString()} pts</span></div>`
      : `<div class="lb-me-bar dim"><span>7-College Territory War</span><b>Play a match to claim campus dominance for your college!</b></div>`;
  };

  const load = async (announce = false) => {
    data = await fetchLeaderboard(net.name);
    if (!root.isConnected) return;
    render();
    if (announce) toast('Leaderboard updated.');
  };

  root.querySelectorAll<HTMLButtonElement>('.lb-tabs button').forEach((btn) => {
    btn.onclick = () => {
      sfx.tap();
      const tab = btn.dataset.tab as LeaderboardTab;
      if (tab && tab !== activeLbTab) {
        activeLbTab = tab;
        render();
      }
    };
  });

  onTap('#lbRefresh', () => { void load(true); });
  void load(false);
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
        <button id="podiumLb" class="btn ghost">${ICON.trophy}Leaderboard</button>
        ${you?.host ? '<button id="again" class="btn gold">Back to lobby</button>' : '<p>Waiting for the host to return to the lobby</p>'}
      </div>
    </div>`;
  ui.append(el);
  onTap('#again', () => socket.emit('toLobby'));
  onTap('#podiumLb', () => openLeaderboard('players'));
  onTap('#quit', () => { leaveRoom(); chatLog.length = 0; document.dispatchEvent(new Event('left-room')); });
}

export function muteButton(el: HTMLElement) {
  const draw = () => { el.innerHTML = isMuted() ? ICON.mute : ICON.sound; el.setAttribute('aria-label', isMuted() ? 'Turn sound on' : 'Turn sound off'); };
  el.onclick = () => { setMuted(!isMuted()); syncMuteButtons(); };
  draw();
}
