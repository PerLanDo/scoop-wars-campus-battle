export interface PlayerLeaderboardEntry {
  id: string;
  name: string;
  college: number;
  matches: number;
  wins: number;
  top3: number;
  score: number;
  bestScore: number;
  kos: number;
  deaths: number;
  pubs: number;
  updatedAt: number;
}

export interface CollegeStanding {
  college: number;
  wins: number;
  matches: number;
  score: number;
  kos: number;
  pubs: number;
}

export interface LeaderboardData {
  source: 'live' | 'local';
  updatedAt: number;
  totalMatches: number;
  players: PlayerLeaderboardEntry[];
  colleges: CollegeStanding[];
}

export type LeaderboardSort = 'score' | 'wins' | 'kos' | 'bestScore';
