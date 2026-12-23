/** Persistent player preferences (audio, graphics, controls, accessibility). */
export type QualityMode = 'auto' | 'high' | 'medium' | 'low';
export type ControlSize = 'compact' | 'normal' | 'large';

export interface GameSettings {
  bgmVol: number;        // 0..100
  sfxVol: number;        // 0..100
  quality: QualityMode;
  showPerf: boolean;
  cameraShake: boolean;
  reducedMotion: boolean;
  autoAim: boolean;
  controlSize: ControlSize;
  leftHanded: boolean;
  haptics: boolean;
}

const KEY = 'scoop_wars_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  bgmVol: 100,
  sfxVol: 100,
  quality: 'auto',
  showPerf: true,
  cameraShake: true,
  reducedMotion: false,
  autoAim: true,
  controlSize: 'normal',
  leftHanded: false,
  haptics: true,
};

let current: GameSettings | null = null;
const listeners = new Set<(s: GameSettings) => void>();

export function loadSettings(): GameSettings {
  if (current) return current;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<GameSettings>;
      current = {
        ...DEFAULT_SETTINGS,
        ...p,
        bgmVol: clampPct(p.bgmVol, DEFAULT_SETTINGS.bgmVol),
        sfxVol: clampPct(p.sfxVol, DEFAULT_SETTINGS.sfxVol),
      };
      return current;
    }
  } catch { /* storage blocked */ }
  current = { ...DEFAULT_SETTINGS };
  return current;
}

function clampPct(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback;
}

export function getSettings(): GameSettings {
  return loadSettings();
}

export function updateSettings(patch: Partial<GameSettings>): GameSettings {
  const next: GameSettings = {
    ...loadSettings(),
    ...patch,
  };
  next.bgmVol = clampPct(next.bgmVol, DEFAULT_SETTINGS.bgmVol);
  next.sfxVol = clampPct(next.sfxVol, DEFAULT_SETTINGS.sfxVol);
  current = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  applyDocumentFlags(next);
  listeners.forEach((fn) => fn(next));
  return next;
}

export function resetSettings(): GameSettings {
  return updateSettings({ ...DEFAULT_SETTINGS });
}

export function onSettingsChange(fn: (s: GameSettings) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Applies global DOM classes so CSS responds live to reducedMotion, controlSize, leftHanded, and showPerf. */
export function applyDocumentFlags(s: GameSettings = loadSettings()): void {
  const el = document.documentElement;
  el.classList.toggle('calm-fx', s.reducedMotion);
  el.classList.toggle('hide-perf', !s.showPerf);
  el.classList.toggle('left-hand', s.leftHanded);
  el.dataset.ctrlSize = s.controlSize;
}

/** Triggers subtle mobile haptic vibration when enabled in settings. */
export function vibrate(pattern: number | number[]): void {
  if (!loadSettings().haptics) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch { /* unsupported */ }
}
