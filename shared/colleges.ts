/** Single source of truth for the 7 colleges (colors from docs/BRAND_BOOK.md). */
export type ShotType = 'rapid' | 'rocket' | 'slow' | 'spread' | 'sniper' | 'pierce' | 'leech';

export interface College {
  id: string;
  name: string;
  pub: string;
  color: string; // authentic primary
  trim: string; // readability trim, used for text and borders
  glow: string; // used for domes, rings and projectiles; distinct for all 7
  role: string;
  dashName: string;
  weapon: string;
  shot: ShotType;
  /** Angle offset (rad) and sideways offset (units) of each projectile in a volley. */
  volley: [angle: number, side: number][];
  dmg: number; // per projectile
  fireCd: number;
  speed: number;
  range: number;
  ultName: string;
  ultDesc: string;
}

export const COLLEGES: readonly College[] = [
  {
    id: 'CCS', name: 'College of Computer Studies', pub: 'The Motherboard',
    color: '#0038FF', trim: '#38BDF8', glow: '#2F7BFF',
    role: 'Tech Striker', dashName: 'Blink Step', weapon: 'Twin Cyan Blaster', shot: 'rapid',
    volley: [[0, -0.35], [0, 0.35]], dmg: 170, fireCd: 0.22, speed: 34, range: 16,
    ultName: 'EMP Barrage', ultDesc: 'Damages and slows everyone nearby.',
  },
  {
    id: 'COE', name: 'College of Engineering', pub: "The Thu'um",
    color: '#9B0A1A', trim: '#F87171', glow: '#EF4444',
    role: 'Heavy Breaker', dashName: 'Turbo Thrust', weapon: 'Plasma Gear Launcher', shot: 'rocket',
    volley: [[0, 0]], dmg: 900, fireCd: 0.75, speed: 25, range: 17,
    ultName: 'Shockwave Slam', ultDesc: 'Knocks rivals back and makes them drop their Scoop.',
  },
  {
    id: 'CSM', name: 'College of Science & Mathematics', pub: 'Ad Infinitum',
    color: '#6B21A8', trim: '#C084FC', glow: '#B05CFF',
    role: 'Quantum Controller', dashName: 'Phase Shift', weapon: 'Quantum Lab Cannon', shot: 'slow',
    volley: [[0, 0]], dmg: 480, fireCd: 0.38, speed: 28, range: 17,
    ultName: 'Gravity Nova', ultDesc: 'Pulls Scoops to you and slows nearby rivals.',
  },
  {
    id: 'CEBA', name: 'College of Economics, Business & Accountancy', pub: 'Sindaw',
    color: '#EAB308', trim: '#FDE047', glow: '#FACC15',
    role: 'Market Raider', dashName: 'Bull Rush', weapon: 'Golden Spread Shot', shot: 'spread',
    volley: [[-0.2, 0], [0, 0], [0.2, 0]], dmg: 300, fireCd: 0.5, speed: 30, range: 13,
    ultName: 'Market Overdrive', ultDesc: '4.5 seconds of speed and rapid fire.',
  },
  {
    id: 'CED', name: 'College of Education', pub: 'Sidlak',
    color: '#0F3D7A', trim: '#93C5FD', glow: '#DCEBFF',
    role: 'Beacon Marksman', dashName: 'Flash Stride', weapon: 'Sidlak Light Rifle', shot: 'sniper',
    volley: [[0, 0]], dmg: 1000, fireCd: 0.8, speed: 46, range: 22,
    ultName: 'Beacon Flash', ultDesc: 'Damages and stuns everyone nearby.',
  },
  {
    id: 'CASS', name: 'College of Arts & Social Sciences', pub: 'CASSayuran',
    color: '#166534', trim: '#4ADE80', glow: '#22C55E',
    role: 'Sonic Trickster', dashName: 'Stage Vault', weapon: 'Sonic Ink Amplifier', shot: 'pierce',
    volley: [[0, 0]], dmg: 520, fireCd: 0.42, speed: 29, range: 16,
    ultName: 'Spotlight Burst', ultDesc: 'Fires a full ring of piercing sound waves.',
  },
  {
    id: 'CHS', name: 'College of Health Sciences', pub: 'The Caduceus',
    color: '#0284C7', trim: '#BAE6FD', glow: '#5FE3F5',
    role: 'Combat Medic', dashName: 'Triage Sprint', weapon: 'Bio-Dart Injector', shot: 'leech',
    volley: [[0, 0]], dmg: 400, fireCd: 0.32, speed: 31, range: 16,
    ultName: 'Vital Shield', ultDesc: 'Restores 1800 HP and shields you for 4.2 seconds.',
  },
];
