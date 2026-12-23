import { COLLEGES } from '../shared/colleges.ts';
import { BASES, MAX_HP, SOLIDS, ULT_RADIUS, WALLS, domeRadius, type Command, type Vec } from '../shared/world.ts';
import type { Fighter, GameSimulation } from './GameSimulation.ts';

export interface BotBrain { aimError: number; thinkT: number; fire: boolean; healing: boolean; strafe: number }
export const newBrain = (): BotBrain => ({ aimError: 0, thinkT: 0, fire: false, healing: false, strafe: 1 });

const obstacles = [...SOLIDS, ...WALLS.map((w) => ({ x: w.x, z: w.z, r: w.hw }))];

/** Heads for `to`, curving around whatever is in the way. */
function steer(f: Fighter, to: Vec): Vec {
  let dx = to.x - f.x, dz = to.z - f.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.5) return { x: 0, z: 0 };
  dx /= d; dz /= d;
  for (const o of obstacles) {
    const ox = o.x - f.x, oz = o.z - f.z, ahead = ox * dx + oz * dz;
    const clear = o.r + 1.5;
    if (ahead <= 0 || ahead > Math.min(d, clear + 3)) continue;
    const side = ox * dz - oz * dx; // signed distance of the obstacle from our path
    if (Math.abs(side) >= clear) continue;
    const s = side >= 0 ? -1 : 1, od = Math.hypot(ox, oz) || 1;
    dx = (s * oz) / od; dz = (-s * ox) / od; // slide along the tangent
    break;
  }
  return { x: dx, z: dz };
}

/** Beatable on purpose: bots react slowly, aim loosely and pause between bursts. */
export function botCommand(f: Fighter, sim: GameSimulation, rand: () => number): Command {
  const b = f.brain, home = BASES[f.i], col = COLLEGES[f.i];
  const enemy = sim.target(f, col.range * 0.9);
  if ((b.thinkT -= 1 / 30) <= 0) {
    b.thinkT = 0.35 + rand() * 0.5;
    b.fire = rand() < 0.6;
    b.aimError = (rand() - 0.5) * 0.34;
    b.strafe = rand() < 0.5 ? -1 : 1;
  }
  if (f.hp < MAX_HP * 0.3) b.healing = true;
  if (f.hp > MAX_HP * 0.85) b.healing = false;

  let goal: Vec = { x: 0, z: 0 }, best = Infinity;
  if (f.carry || b.healing) {
    // Aim for the near edge of the dome, not the building in the middle of it.
    const d = Math.hypot(home.x, home.z), k = (d - domeRadius(f.pubs) + 1.5) / d;
    goal = { x: home.x * k, z: home.z * k };
  } else {
    for (const s of sim.scoops) {
      const d = Math.hypot(s.x - f.x, s.z - f.z);
      if (d < best) { best = d; goal = s; }
    }
    for (const p of sim.powers) {
      const d = Math.hypot(p.x - f.x, p.z - f.z);
      if (d < 9.5 && d < best * 0.9) { best = d; goal = p; }
    }
    // Chasing a rival who carries a Scoop beats walking to a far-off one.
    if (enemy?.carry && best > 6) goal = enemy;
  }

  const m = steer(f, goal);
  let ax = m.x || f.ax, az = m.z || f.az;
  if (enemy) {
    const dx = enemy.x - f.x, dz = enemy.z - f.z, a = Math.atan2(dz, dx) + b.aimError, d = Math.hypot(dx, dz) || 1;
    ax = Math.cos(a); az = Math.sin(a);
    if (!f.carry && !b.healing) { m.x += (-dz / d) * b.strafe * 0.6; m.z += (dx / d) * b.strafe * 0.6; }
  }
  const len = Math.max(1, Math.hypot(m.x, m.z)), near = enemy ? Math.hypot(enemy.x - f.x, enemy.z - f.z) : Infinity;
  const wantsUlt = col.id === 'CHS' ? f.hp < MAX_HP * 0.5 : near < ULT_RADIUS * 0.8;
  return {
    seq: 0, mx: (m.x / len) * 0.88, mz: (m.z / len) * 0.88, ax, az, auto: false,
    fire: !!enemy && b.fire, ult: wantsUlt && rand() < 0.03,
    dash: !!enemy && (f.carry || b.healing) && rand() < 0.03,
  };
}
