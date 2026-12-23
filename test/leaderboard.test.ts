import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GameSimulation } from '../server/GameSimulation.ts';
import { LeaderboardStore } from '../server/Leaderboard.ts';

test('LeaderboardStore records human players, tracks all 7 colleges, and persists to disk', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scoop-lb-'));
  const file = join(dir, 'leaderboard.json');
  try {
    const store = new LeaderboardStore(file);
    const sim = new GameSimulation([
      { college: 0, name: 'Alice', bot: false, female: true },
      { college: 1, name: 'Bob', bot: false, female: false },
      { college: 2, name: 'CSM Bot', bot: true, female: true },
    ]);

    // Simulate match results directly on fighters
    sim.fighters[0].score = 1850;
    sim.fighters[0].kos = 6;
    sim.fighters[0].deaths = 1;
    sim.fighters[0].pubs = 3;

    sim.fighters[1].score = 1200;
    sim.fighters[1].kos = 3;
    sim.fighters[1].deaths = 2;
    sim.fighters[1].pubs = 2;

    sim.fighters[2].score = 900;
    sim.fighters[2].kos = 2;
    sim.fighters[2].deaths = 4;
    sim.fighters[2].pubs = 1;

    store.recordMatch(sim);
    store.flush();

    const snap = store.snapshot();
    assert.equal(snap.totalMatches, 1);
    assert.equal(snap.players.length, 2, 'bots should not appear on player leaderboard');
    assert.equal(snap.players[0].name, 'Alice');
    assert.equal(snap.players[0].wins, 1);
    assert.equal(snap.players[0].score, 1850);
    assert.equal(snap.players[1].name, 'Bob');
    assert.equal(snap.players[1].wins, 0);

    // CCS (college 0) won match 1
    assert.equal(snap.colleges[0].college, 0);
    assert.equal(snap.colleges[0].wins, 1);
    assert.equal(snap.colleges[0].pubs, 3);

    // Reload from disk and verify persistence
    const reloaded = new LeaderboardStore(file);
    const snap2 = reloaded.snapshot();
    assert.equal(snap2.totalMatches, 1);
    assert.equal(snap2.players.length, 2);
    assert.equal(snap2.players[0].name, 'Alice');
    assert.equal(snap2.players[0].bestScore, 1850);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the board stays bounded however many names are used, keeping recent players', () => {
  const store = new LeaderboardStore(null);
  for (let k = 0; k < 230; k++) store.recordMatch(new GameSimulation([{ college: 0, name: `P${k}`, bot: false }]));
  const held = (store as unknown as { players: Map<string, unknown> }).players;
  assert.equal(held.size, 200);
  assert.ok(held.has('p229'));
});
