import { COLLEGES } from '../../shared/colleges';
import type { CollegeStanding, LeaderboardData, LeaderboardSort, PlayerLeaderboardEntry } from '../../shared/leaderboard';
import { favoriteFighter, loadStats } from './stats';

function localCollegeFromFighterId(id: string): number {
  const prefix = id.split('-')[0]?.toUpperCase();
  const idx = COLLEGES.findIndex((c) => c.id === prefix);
  return idx >= 0 ? idx : 0;
}

/** Points per published Scoop and per knockout, as in server/GameSimulation.ts. */
const points = (pubs: number, kos: number) => pubs * 100 + kos * 25;

export function buildLocalLeaderboard(playerName: string): LeaderboardData {
  const stats = loadStats();
  const fav = favoriteFighter(stats);
  const favCol = fav ? localCollegeFromFighterId(fav.id) : 0;

  const colleges: CollegeStanding[] = COLLEGES.map((c, idx) => {
    const m = stats.byFighter[`${c.id.toLowerCase()}-m`];
    const f = stats.byFighter[`${c.id.toLowerCase()}-f`];
    const matches = (m?.matches ?? 0) + (f?.matches ?? 0);
    const wins = (m?.wins ?? 0) + (f?.wins ?? 0);
    const kos = (m?.kos ?? 0) + (f?.kos ?? 0);
    const pubs = (m?.pubs ?? 0) + (f?.pubs ?? 0);
    const score = points(pubs, kos);
    return { college: idx, wins, matches, score, kos, pubs };
  }).sort((a, b) => b.wins - a.wins || b.score - a.score || b.pubs - a.pubs);

  const players: PlayerLeaderboardEntry[] = [];
  if (stats.matches > 0) {
    const score = points(stats.pubs, stats.kos);
    players.push({
      id: (playerName || 'Student').trim().toLowerCase(),
      name: (playerName || 'Student').trim().slice(0, 14) || 'Student',
      college: favCol,
      matches: stats.matches,
      wins: stats.wins,
      top3: stats.top3,
      score,
      bestScore: stats.bestScore,
      kos: stats.kos,
      deaths: stats.deaths,
      pubs: stats.pubs,
      updatedAt: Date.now(),
    });
  }

  return {
    source: 'local',
    updatedAt: Date.now(),
    totalMatches: stats.matches,
    players,
    colleges,
  };
}

export async function fetchLeaderboard(playerName: string): Promise<LeaderboardData> {
  if (import.meta.env.MODE === 'offline') {
    return buildLocalLeaderboard(playerName);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch('/api/leaderboard', { cache: 'no-store', signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LeaderboardData;
    if (!data || !Array.isArray(data.players) || !Array.isArray(data.colleges)) {
      throw new Error('Invalid leaderboard payload');
    }
    // The free server forgets its board whenever it sleeps or restarts; this device's own record is better than an empty page.
    if (!data.totalMatches && loadStats().matches) return buildLocalLeaderboard(playerName);
    return { ...data, source: 'live' };
  } catch {
    return buildLocalLeaderboard(playerName);
  } finally {
    clearTimeout(timer);
  }
}

export function sortLeaderboardPlayers(players: PlayerLeaderboardEntry[], sort: LeaderboardSort): PlayerLeaderboardEntry[] {
  return [...players].sort((a, b) => {
    if (sort === 'wins') return b.wins - a.wins || b.score - a.score || b.kos - a.kos;
    if (sort === 'kos') return b.kos - a.kos || b.score - a.score || b.wins - a.wins;
    if (sort === 'bestScore') return b.bestScore - a.bestScore || b.score - a.score || b.wins - a.wins;
    return b.score - a.score || b.wins - a.wins || b.kos - a.kos;
  });
}
