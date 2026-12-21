type V3 = [number, number, number];

/** How each fighter holds and fires its weapon. */
export interface Look {
  /** Right grip in chest space. `dual` mirrors the weapon; `gripL` is the off hand on the weapon. */
  hold: V3; dual?: boolean; gripL?: V3;
  /** Recoil strength. */
  kick: number;
  /** Trouser color, for the hip joint between the painted parts. */
  pants: string;
}

/** Joint positions of a sculpted fighter, in design sheet pixels: front x, y, side x. Left side only; the right mirrors it. */
export interface Sculpted {
  center: number; sole: number; axis: number; scale: number;
  hips: V3; chest: V3; head: V3; shoulder: V3; elbow: V3; hand: V3; thigh: V3; knee: V3;
  hold: V3;
}
/** Sculpted fighters are a trial: off in the game unless the address has ?sculpt. */
const trial = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('sculpt');
/** ?sculpt=all puts the sculpt on every fighter, to measure a full match. */
export const sculpted = { on: trial !== null, all: !!trial?.startsWith('all') };
export const SCULPTS: Record<string, Sculpted> = {
  'ccs-m': {
    center: 167, sole: 682, axis: 632, scale: 0.00525,
    hips: [167, 470, 626], chest: [167, 430, 626], head: [167, 292, 630],
    shoulder: [231, 334, 615], elbow: [254, 399, 617], hand: [263, 476, 636], thigh: [198, 480, 626], knee: [211, 553, 624],
    hold: [-0.3, 0.24, 0.56],
  },
};

export const LOOKS: Look[] = [
  { hold: [-0.42, 0.26, 0.6], dual: true, kick: 0.8, pants: '#25272c' }, // CCS
  { hold: [-0.52, 0.42, 0.3], kick: 1.5, pants: '#35322f' }, // COE
  { hold: [-0.34, 0.1, 0.42], gripL: [0.42, 0.12, 0.2], kick: 0.9, pants: '#34323c' }, // CSM
  { hold: [-0.44, 0.22, 0.48], kick: 1.15, pants: '#222a3a' }, // CEBA
  { hold: [-0.22, 0.3, 0.42], gripL: [0.12, 0.02, 0.4], kick: 1.3, pants: '#243048' }, // CED
  { hold: [-0.38, 0.2, 0.42], gripL: [0.3, 0.02, 0.16], kick: 1, pants: '#26282b' }, // CASS
  { hold: [-0.3, 0.16, 0.46], gripL: [0.32, 0.02, 0.24], kick: 0.7, pants: '#dde4ec' }, // CHS
];
