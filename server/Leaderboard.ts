import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { COLLEGES } from '../shared/colleges.ts';
import type { CollegeStanding, LeaderboardData, PlayerLeaderboardEntry } from '../shared/leaderboard.ts';
import type { GameSimulation } from './GameSimulation.ts';

interface StoredPlayer extends PlayerLeaderboardEntry {
  collegeCounts: Record<number, number>;
}

interface PersistedState {
  version: 1;
  updatedAt: number;
  totalMatches: number;
  players: StoredPlayer[];
  colleges: CollegeStanding[];
}

const MAX_STORED_PLAYERS = 200;
const TOP_PLAYERS = 30;

function emptyColleges(): CollegeStanding[] {
  return COLLEGES.map((_, college) => ({ college, wins: 0, matches: 0, score: 0, kos: 0, pubs: 0 }));
}

export class LeaderboardStore {
  private players = new Map<string, StoredPlayer>();
  private colleges: CollegeStanding[] = emptyColleges();
  private totalMatches = 0;
  private updatedAt = Date.now();
  private saveTimer: NodeJS.Timeout | null = null;

  constructor(private readonly filePath: string | null = join(process.cwd(), 'data', 'leaderboard.json')) {
    this.load();
  }

  private load() {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<PersistedState>;
      if (typeof raw.totalMatches === 'number') this.totalMatches = raw.totalMatches;
      if (typeof raw.updatedAt === 'number') this.updatedAt = raw.updatedAt;
      if (Array.isArray(raw.colleges) && raw.colleges.length === COLLEGES.length) {
        this.colleges = raw.colleges.map((c, idx) => ({
          college: idx,
          wins: Number(c.wins) || 0,
          matches: Number(c.matches) || 0,
          score: Number(c.score) || 0,
          kos: Number(c.kos) || 0,
          pubs: Number(c.pubs) || 0,
        }));
      }
      if (Array.isArray(raw.players)) {
        for (const p of raw.players) {
          if (!p?.id || !p?.name) continue;
          this.players.set(p.id, {
            id: String(p.id),
            name: String(p.name).slice(0, 14),
            college: Math.max(0, Math.min(COLLEGES.length - 1, Number(p.college) || 0)),
            matches: Number(p.matches) || 0,
            wins: Number(p.wins) || 0,
            top3: Number(p.top3) || 0,
            score: Number(p.score) || 0,
            bestScore: Number(p.bestScore) || 0,
            kos: Number(p.kos) || 0,
            deaths: Number(p.deaths) || 0,
            pubs: Number(p.pubs) || 0,
            updatedAt: Number(p.updatedAt) || Date.now(),
            collegeCounts: p.collegeCounts && typeof p.collegeCounts === 'object' ? { ...p.collegeCounts } : { [Number(p.college) || 0]: Number(p.matches) || 1 },
          });
        }
      }
    } catch {
      // Ignore corrupt or unreadable leaderboard file and start fresh.
    }
  }

  private scheduleSave() {
    if (!this.filePath) return;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 300);
    this.saveTimer.unref?.();
  }

  flush() {
    if (!this.filePath) return;
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      const ranked = [...this.players.values()]
        .sort((a, b) => b.score - a.score || b.wins - a.wins || b.kos - a.kos)
        .slice(0, MAX_STORED_PLAYERS);
      const state: PersistedState = {
        version: 1,
        updatedAt: this.updatedAt,
        totalMatches: this.totalMatches,
        players: ranked,
        colleges: this.colleges,
      };
      writeFileSync(this.filePath, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // Read-only filesystem or transient IO error; keep in-memory leaderboard running.
    }
  }

  recordMatch(sim: GameSimulation): void {
    const fighters = [...sim.fighters];
    if (!fighters.length) return;
    fighters.sort((a, b) => b.score - a.score || b.pubs - a.pubs || b.kos - a.kos);

    const now = Date.now();
    this.totalMatches++;
    this.updatedAt = now;

    fighters.forEach((f, idx) => {
      const rank = idx + 1;
      const col = this.colleges[f.i];
      if (col) {
        col.matches++;
        if (rank === 1) col.wins++;
        col.score += Math.max(0, Math.round(f.score));
        col.kos += Math.max(0, Math.round(f.kos));
        col.pubs += Math.max(0, Math.round(f.pubs));
      }

      if (f.bot) return;
      const clean = f.name.trim().slice(0, 14) || 'Student';
      const id = clean.toLowerCase();
      let entry = this.players.get(id);
      if (!entry) {
        entry = {
          id,
          name: clean,
          college: f.i,
          matches: 0,
          wins: 0,
          top3: 0,
          score: 0,
          bestScore: 0,
          kos: 0,
          deaths: 0,
          pubs: 0,
          updatedAt: now,
          collegeCounts: {},
        };
        this.players.set(id, entry);
      }

      const sc = Math.max(0, Math.round(f.score));
      entry.name = clean;
      entry.matches++;
      if (rank === 1) entry.wins++;
      if (rank <= 3) entry.top3++;
      entry.score += sc;
      if (sc > entry.bestScore) entry.bestScore = sc;
      entry.kos += Math.max(0, Math.round(f.kos));
      entry.deaths += Math.max(0, Math.round(f.deaths));
      entry.pubs += Math.max(0, Math.round(f.pubs));
      entry.updatedAt = now;
      entry.collegeCounts[f.i] = (entry.collegeCounts[f.i] ?? 0) + 1;

      // Favorite college = highest play count for this reporter
      let favCollege = f.i;
      let favCount = -1;
      for (const [k, cnt] of Object.entries(entry.collegeCounts)) {
        if (cnt > favCount) {
          favCount = cnt;
          favCollege = Number(k);
        }
      }
      entry.college = favCollege;
    });

    // Names are free to choose, so keep the list from growing without end: drop whoever has been away longest.
    while (this.players.size > MAX_STORED_PLAYERS) {
      const oldest = [...this.players.values()].reduce((a, b) => (b.updatedAt < a.updatedAt ? b : a));
      this.players.delete(oldest.id);
    }
    this.scheduleSave();
  }

  snapshot(): LeaderboardData {
    const players: PlayerLeaderboardEntry[] = [...this.players.values()]
      .sort((a, b) => b.score - a.score || b.wins - a.wins || b.kos - a.kos)
      .slice(0, TOP_PLAYERS)
      .map(({ collegeCounts: _ignored, ...rest }) => rest);

    const colleges = [...this.colleges].sort(
      (a, b) => b.wins - a.wins || b.score - a.score || b.pubs - a.pubs,
    );

    return {
      source: 'live',
      updatedAt: this.updatedAt,
      totalMatches: this.totalMatches,
      players,
      colleges,
    };
  }
}
