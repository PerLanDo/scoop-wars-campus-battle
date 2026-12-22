/** Arena power-ups that spawn around campus and grant temporary combat boosts. */
export type PowerKind = 'shield' | 'power' | 'rapid' | 'haste' | 'armor' | 'ult';

export const POWER_KINDS: readonly PowerKind[] = ['shield', 'power', 'rapid', 'haste', 'armor', 'ult'];

export interface PowerDef {
  kind: PowerKind;
  name: string;
  short: string;
  desc: string;
  color: string;
  glow: string;
  icon: string;
  duration: number;
}

export const POWERS: Record<PowerKind, PowerDef> = {
  shield: {
    kind: 'shield',
    name: 'Aegis Barrier',
    short: 'SHIELD',
    desc: 'Energy barrier absorbs 65% of incoming damage for 8s.',
    color: '#0ea5e9',
    glow: '#38bdf8',
    icon: '🛡️',
    duration: 8,
  },
  power: {
    kind: 'power',
    name: 'Weapon Overcharge',
    short: 'POWER +55%',
    desc: 'Supercharges your weapon for +55% bullet damage for 8s.',
    color: '#e11d48',
    glow: '#fb7185',
    icon: '🔥',
    duration: 8,
  },
  rapid: {
    kind: 'rapid',
    name: 'Hyper Velocity',
    short: '2× BULLET',
    desc: 'Doubles bullet speed (2×) and boosts fire rate for 8s.',
    color: '#eab308',
    glow: '#fde047',
    icon: '⚡',
    duration: 8,
  },
  haste: {
    kind: 'haste',
    name: 'Turbo Sprint',
    short: 'TURBO WALK',
    desc: '+42% faster movement speed and 2× dash recharge for 8s.',
    color: '#10b981',
    glow: '#34d399',
    icon: '💨',
    duration: 8,
  },
  armor: {
    kind: 'armor',
    name: 'Iron Press',
    short: 'RESIST 50%',
    desc: '50% enemy bullet resistance, slow immunity & +750 HP for 9s.',
    color: '#7c3aed',
    glow: '#a78bfa',
    icon: '💎',
    duration: 9,
  },
  ult: {
    kind: 'ult',
    name: 'Breaking Surge',
    short: 'ULT +45%',
    desc: 'Instantly grants +45% Special Issue charge and +1200 HP.',
    color: '#f59e0b',
    glow: '#fbbf24',
    icon: '★',
    duration: 0,
  },
};
