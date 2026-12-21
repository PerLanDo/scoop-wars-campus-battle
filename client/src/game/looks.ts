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

export const LOOKS: Look[] = [
  { hold: [-0.42, 0.26, 0.6], dual: true, kick: 0.8, pants: '#25272c' }, // CCS
  { hold: [-0.52, 0.42, 0.3], kick: 1.5, pants: '#35322f' }, // COE
  { hold: [-0.34, 0.1, 0.42], gripL: [0.42, 0.12, 0.2], kick: 0.9, pants: '#34323c' }, // CSM
  { hold: [-0.44, 0.22, 0.48], kick: 1.15, pants: '#222a3a' }, // CEBA
  { hold: [-0.22, 0.3, 0.42], gripL: [0.12, 0.02, 0.4], kick: 1.3, pants: '#243048' }, // CED
  { hold: [-0.38, 0.2, 0.42], gripL: [0.3, 0.02, 0.16], kick: 1, pants: '#26282b' }, // CASS
  { hold: [-0.3, 0.16, 0.46], gripL: [0.32, 0.02, 0.24], kick: 0.7, pants: '#dde4ec' }, // CHS
];
