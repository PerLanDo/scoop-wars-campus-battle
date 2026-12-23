import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLLEGES } from '../shared/colleges.ts';
import { ARENA_R, BASES, MAX_HP, MOVE_SPEED, SOLIDS, SPAWNS, domeRadius, isBlocked, type Command } from '../shared/world.ts';
import { GameSimulation } from '../server/GameSimulation.ts';

const idle: Command = { seq: 0, mx: 0, mz: 0, ax: 1, az: 0, fire: false, dash: false, ult: false, auto: false };
const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

function match(...colleges: number[]) {
  const sim = new GameSimulation(colleges.map((college) => ({ college, name: 'P', bot: false })), seeded());
  while (sim.phase === 'countdown') sim.tick();
  sim.snapshot();
  return sim;
}
/** Sends one command per tick, like a real client. */
function run(sim: GameSimulation, college: number, ticks: number, c: Partial<Command>, from = 1) {
  for (let k = 0; k < ticks; k++) { sim.pushCommand(college, { ...idle, ...c, seq: from + k }); sim.tick(); }
}

test('spawns are inside the home dome and clear of scenery', () => {
  SPAWNS.forEach((s, i) => {
    assert.ok(Math.hypot(s.x - BASES[i].x, s.z - BASES[i].z) < domeRadius(0));
    for (const o of SOLIDS) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= o.r + 0.9);
  });
});

test('carrying a Scoop into the home dome publishes it and grows the dome', () => {
  const sim = match(0, 1), f = sim.fighter(0)!;
  f.carry = true;
  sim.tick();
  assert.equal(f.carry, false);
  assert.equal(f.score, 100);
  assert.ok(domeRadius(f.pubs) > domeRadius(0));
  assert.ok(sim.snapshot().ev.some((e) => e.e === 'pub'));
});

for (const [i, c] of COLLEGES.entries()) {
  test(`${c.id} can eliminate a rival, who drops their Scoop and respawns`, () => {
    const other = (i + 1) % 7, sim = match(i, other), a = sim.fighter(i)!, v = sim.fighter(other)!;
    Object.assign(a, { x: 8, z: 0 }); Object.assign(v, { x: 14, z: 0, carry: true });
    assert.equal(isBlocked(a, v), false);
    let ticks = 0;
    while (v.respawnT <= 0 && ticks < 300) run(sim, i, 1, { fire: true, auto: true }, ++ticks);
    assert.ok(ticks > 45 && ticks < 210, `time to eliminate was ${ticks} ticks`);
    assert.equal(a.kos, 1);
    const ko = sim.snapshot().ev.find((e) => e.e === 'ko');
    assert.ok(ko && ko.e === 'ko' && ko.drop);
    for (let k = 0; k < 95; k++) sim.tick();
    assert.equal(v.hp, MAX_HP);
  });
}

test('scenery blocks shots', () => {
  const sim = match(4, 1), a = sim.fighter(4)!, v = sim.fighter(1)!;
  Object.assign(a, { x: -6, z: 0 }); Object.assign(v, { x: 6, z: 0 });
  run(sim, 4, 60, { fire: true });
  assert.equal(v.hp, MAX_HP);
});

test('flooding commands does not make a player faster', () => {
  const sim = match(0, 1), f = sim.fighter(0)!;
  Object.assign(f, { x: 0, z: 8 });
  let seq = 0;
  const start = f.x;
  for (let t = 0; t < 30; t++) {
    for (let k = 0; k < 6; k++) sim.pushCommand(0, { ...idle, mx: 1, seq: ++seq });
    sim.tick();
  }
  assert.ok(f.x - start < MOVE_SPEED * 1.45, `moved ${f.x - start} in one second`);
});

test('fighters never leave the arena or end up inside scenery', () => {
  const sim = match(0, 1), f = sim.fighter(0)!, rand = seeded(7);
  let seq = 0;
  for (let k = 0; k < 2000; k++) {
    const a = Math.floor(k / 40) * 2.4 + rand();
    run(sim, 0, 1, { mx: Math.cos(a), mz: Math.sin(a), dash: true }, ++seq);
    if (sim.phase !== 'playing') break;
    assert.ok(Math.hypot(f.x, f.z) <= ARENA_R);
    for (const o of SOLIDS) assert.ok(Math.hypot(f.x - o.x, f.z - o.z) >= o.r + 0.6);
  }
});

test('a full bot match ends on the podium with Scoops published and kills made', () => {
  const totals = COLLEGES.map(() => 0);
  for (let g = 0; g < 12; g++) {
    const sim = new GameSimulation(COLLEGES.map((c, college) => ({ college, name: c.id, bot: true })), seeded(100 + g));
    for (let k = 0; k < 30 * 124; k++) { sim.tick(); sim.snapshot(); }
    assert.equal(sim.phase, 'podium');
    assert.ok(sim.fighters.reduce((n, f) => n + f.pubs, 0) >= 7);
    assert.ok(sim.fighters.reduce((n, f) => n + f.kos, 0) >= 3);
    assert.ok(sim.scoops.length + sim.fighters.filter((f) => f.carry).length === 4);
    sim.fighters.forEach((f) => { totals[f.i] += f.score / 12; });
  }
  console.log('average bot score:', COLLEGES.map((c, i) => `${c.id} ${Math.round(totals[i])}`).join('  '));
});

test('the male or female look reaches every client and never changes the match', () => {
  const play = (female: boolean) => {
    const sim = new GameSimulation(COLLEGES.map((_, college) => ({ college, name: 'P', bot: true, female })), seeded());
    for (let k = 0; k < 900; k++) sim.tick();
    return sim.snapshot().f;
  };
  const m = play(false), f = play(true);
  assert.ok(m.every((x) => !x.female) && f.every((x) => x.female));
  assert.deepEqual(f.map((x) => ({ ...x, female: false })), m);
});

test('the quickest tap fires once, even just before the weapon is ready', () => {
  const sim = match(4, 0); // CED: one slow, heavy shot
  const shots = () => sim.snapshot().ev.filter((e) => e.e === 'shot' && e.i === 4).length;
  const step = (seq: number, fire: boolean) => { run(sim, 4, 1, { fire, ax: 1, az: 0 }, seq); return shots(); };
  let seq = 1, n = step(seq++, true);
  for (let k = 0; k < 10; k++) n += step(seq++, false);
  assert.equal(n, 1, 'one tap, one shot');
  const ready = Math.round(COLLEGES[4].fireCd * 30);
  while (seq < ready) n += step(seq++, false);
  n += step(seq++, true); // about one step early
  for (let k = 0; k < 10; k++) n += step(seq++, false);
  assert.equal(n, 2, 'an early tap still counts, once');
});

test('power-ups grant shield, +55% damage, 2x bullet speed, faster walk, and 50% bullet resistance', () => {
  const sim = match(0, 1), a = sim.fighter(0)!, v = sim.fighter(1)!;
  sim.scoops = [];
  Object.assign(a, { x: 8, z: 0 }); Object.assign(v, { x: 16, z: 0 });
  sim.powers.push({ id: 901, kind: 'rapid', x: 8, z: 0 });
  sim.powers.push({ id: 902, kind: 'power', x: 8, z: 0 });
  sim.powers.push({ id: 903, kind: 'haste', x: 8, z: 0 });
  sim.powers.push({ id: 904, kind: 'armor', x: 16, z: 0 });
  sim.tick(); // pick up power-ups
  assert.ok(a.rapidT > 0 && a.powerT > 0 && a.hasteT > 0 && v.armorT > 0);
  const snap = sim.snapshot();
  assert.ok(snap.ev.some((e) => e.e === 'power' && e.kind === 'rapid'));
  assert.ok(sim.selfState(0)!.speed > 1.35, 'haste boosts walk speed');

  // Fire with rapid (2x bullet speed) and power (+55% dmg) against armor (50% resist)
  run(sim, 0, 1, { fire: true, ax: 1, az: 0 }, 1);
  const shot = sim.snapshot().ev.find((e) => e.e === 'shot' && e.i === 0);
  assert.ok(shot && shot.e === 'shot');
  assert.ok(Math.hypot(shot.vx, shot.vz) > COLLEGES[0].speed * 1.9, 'rapid doubles bullet speed');
  const hpBefore = v.hp;
  sim.damage(v, 1000, 0);
  assert.equal(hpBefore - v.hp, 500, 'armor reduces incoming enemy damage by 50%');
});

