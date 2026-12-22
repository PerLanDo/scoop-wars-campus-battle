import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COAST_MS, Timeline } from '../client/src/game/Timeline.ts';
import { GameSimulation } from '../server/GameSimulation.ts';
import { COLLEGES } from '../shared/colleges.ts';
import type { Snapshot } from '../shared/protocol.ts';
import { pack, packCommand, unpack, unpackCommand, withSelf } from '../shared/wire.ts';

const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('snapshots survive the compact form for a whole match and stay small', () => {
  const sim = new GameSimulation(COLLEGES.map((c, college) => ({ college, name: `${c.id} Ñ`, bot: college > 0, female: college % 2 > 0 })), seeded(3), 60);
  const roster = sim.fighters.map((f) => ({ i: f.i, n: f.name, bot: f.bot, female: f.female }));
  const seen = new Set<string>();
  let bytes = 0, count = 0;
  while (sim.phase !== 'podium') {
    sim.tick();
    const a: Snapshot = JSON.parse(JSON.stringify(sim.snapshot())), me = sim.selfState(0), packed = withSelf(pack(a), me), b = unpack(packed, roster);
    bytes += packed.length; count++;
    // Aim is sent in steps of 1/127 and the respawn time in tenths of a second, rounded up.
    const loose = (s: Snapshot) => ({ ...s, me: undefined, f: s.f.map((f) => ({ ...f, ax: 0, az: 0, dead: Math.ceil(Math.round(f.dead * 1000) / 100) })) });
    assert.deepEqual(loose(b), loose(a));
    a.f.forEach((f, k) => { assert.ok(Math.abs(f.ax - b.f[k].ax) < 0.005 && Math.abs(f.az - b.f[k].az) < 0.005); assert.equal(f.dead > 0, b.f[k].dead > 0); });
    assert.deepEqual(b.me, me);
    for (const e of a.ev) seen.add(e.e);
  }
  for (const e of ['shot', 'end', 'dmg', 'ko', 'pub', 'ult']) assert.ok(seen.has(e), `${e} was covered`);
  assert.ok(bytes / count < 400, `average snapshot was ${Math.round(bytes / count)} bytes`);
});

test('commands survive packing and malformed ones are refused', () => {
  const c = { seq: 9, mx: 0.707, mz: -0.707, ax: 0, az: 1, fire: true, dash: false, ult: true, auto: false };
  assert.deepEqual(unpackCommand(packCommand(c)), c);
  for (const bad of [null, {}, [1, 2], [1, 2, 3, 4, 5, 'x'], [1, NaN, 0, 0, 0, 0], [1, 2, 3, 4, 5, 6, 7]]) assert.equal(unpackCommand(bad), null);
});

/** Plays 20 seconds at 60 frames a second; `lag` is each snapshot's delay in ms. Returns the share of frames in which rivals stand frozen. */
function watch(lag: (k: number) => number) {
  const tl = new Timeline(), due: [number, number][] = [];
  let newest = 0, last = 0, stuck = 0, frames = 0, arrived = 0;
  for (let k = 0; k < 600; k++) due.push([(arrived = Math.max(arrived, k * 33.3 + lag(k))), k * 33.3]); // in order, like TCP
  for (let now = 500; now < 19500; now += 16.7) {
    while (due.length && due[0][0] <= now) { const [at, t] = due.shift()!; tl.receive(t, at); newest = t; }
    const p = tl.advance(now);
    assert.ok(now < 600 || (p > last && p - last < 40), 'time never jumps or runs backwards');
    last = p;
    if (now > 5000) { frames++; if (p > newest + COAST_MS) stuck++; }
  }
  return { stuck: stuck / frames, delay: tl.delay };
}

test('a steady connection keeps rivals close to the present', () => {
  const r = watch(() => 80);
  assert.ok(r.delay <= 80, `delay ${r.delay}`);
  assert.equal(r.stuck, 0);
});

test('a shaky connection gets a bigger cushion instead of frozen rivals', () => {
  const r = watch((k) => 80 + (k % 60 < 6 ? 250 - (k % 60) * 33 : 0));
  assert.ok(r.delay > 100 && r.delay <= 400, `delay ${r.delay}`);
  assert.ok(r.stuck < 0.04, `stuck ${(r.stuck * 100).toFixed(1)}%`);
});
