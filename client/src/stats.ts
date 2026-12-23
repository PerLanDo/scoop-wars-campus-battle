import { COLLEGES } from '../../shared/colleges';
import { fighterId } from './util';

const KEY = 'scoop_wars_career_v1';

export interface FighterRecord {
  matches: number;
  wins: number;
  kos: number;
  deaths: number;
  pubs: number;
  playSeconds: number;
}

export interface CareerStats {
  matches: number;
  wins: number;
  top3: number;
  playSeconds: number;
  kos: number;
  deaths: number;
  bestStreak: number;
  pubs: number;
  powers: number;
  bestScore: number;
  byFighter: Record<string, FighterRecord>;
}

const empty = (): CareerStats => ({
  matches: 0,
  wins: 0,
  top3: 0,
  playSeconds: 0,
  kos: 0,
  deaths: 0,
  bestStreak: 0,
  pubs: 0,
  powers: 0,
  bestScore: 0,
  byFighter: {},
});

let cache: CareerStats | null = null;

export function loadStats(): CareerStats {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CareerStats>;
      cache = { ...empty(), ...parsed, byFighter: { ...(parsed.byFighter ?? {}) } };
      return cache;
    }
  } catch { /* storage blocked or corrupted */ }
  cache = empty();
  return cache;
}

function save(s: CareerStats) {
  cache = s;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
}

function slot(s: CareerStats, key: string): FighterRecord {
  return (s.byFighter[key] ??= { matches: 0, wins: 0, kos: 0, deaths: 0, pubs: 0, playSeconds: 0 });
}

export function recordPowerUp(): void {
  const s = loadStats();
  s.powers++;
  save(s);
}

export function addPlayTime(seconds: number, college: number, female: boolean): void {
  if (seconds <= 0 || !Number.isFinite(seconds)) return;
  const s = loadStats();
  s.playSeconds += seconds;
  const col = COLLEGES[college];
  if (col) slot(s, fighterId(col.id, female)).playSeconds += seconds;
  save(s);
}

export interface MatchSummary {
  college: number;
  female: boolean;
  rank: number;
  score: number;
  kos: number;
  deaths: number;
  pubs: number;
  bestStreak: number;
  durationSeconds: number;
}

export function recordMatch(m: MatchSummary): void {
  const s = loadStats();
  s.matches++;
  if (m.rank === 1) s.wins++;
  if (m.rank >= 1 && m.rank <= 3) s.top3++;
  s.kos += m.kos;
  s.deaths += m.deaths;
  s.pubs += m.pubs;
  if (m.bestStreak > s.bestStreak) s.bestStreak = m.bestStreak;
  if (m.score > s.bestScore) s.bestScore = m.score;
  if (m.durationSeconds > 0) s.playSeconds += m.durationSeconds;

  const col = COLLEGES[m.college];
  if (col) {
    const f = slot(s, fighterId(col.id, m.female));
    f.matches++;
    if (m.rank === 1) f.wins++;
    f.kos += m.kos;
    f.deaths += m.deaths;
    f.pubs += m.pubs;
    if (m.durationSeconds > 0) f.playSeconds += m.durationSeconds;
  }
  save(s);
}

export function resetStats(): void {
  save(empty());
}

export function charactersPlayedCount(s: CareerStats = loadStats()): number {
  return Object.values(s.byFighter).filter((f) => f.matches > 0 || f.playSeconds >= 5).length;
}

export function favoriteFighter(s: CareerStats = loadStats()): { id: string; rec: FighterRecord } | null {
  let best: { id: string; rec: FighterRecord } | null = null;
  for (const [id, rec] of Object.entries(s.byFighter)) {
    if (rec.matches <= 0 && rec.playSeconds < 5) continue;
    if (!best || rec.matches > best.rec.matches || (rec.matches === best.rec.matches && rec.playSeconds > best.rec.playSeconds)) {
      best = { id, rec };
    }
  }
  return best;
}

export function formatPlayTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = sec / 3600;
  if (hrs >= 10) return `${hrs.toFixed(1)}h`;
  if (hrs >= 1) return `${hrs.toFixed(2)}h`;
  const mins = Math.floor(sec / 60);
  if (mins >= 1) return `${mins}m ${sec % 60}s`;
  return `${sec}s`;
}
