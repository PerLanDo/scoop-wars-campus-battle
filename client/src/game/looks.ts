import { ball, box, cyl, hoop, slab, soft, starShape, type Kit } from './build';
import type { BoneName } from './Hero';

type V3 = [number, number, number];
type On = (bone: BoneName) => Kit;

/** How each fighter holds its weapon, plus the back details its painting cannot show. */
export interface Look {
  /** Right grip in chest space. `dual` mirrors the weapon; `gripL` is the off hand on the weapon. */
  hold: V3; dual?: boolean; gripL?: V3;
  /** Recoil strength. */
  kick: number;
  pants: string;
  extras: (on: On) => void;
}

const STEEL = '#7d8794', WHITE = '#f5f7fa';

export const LOOKS: Look[] = [
  { // CCS: folded M, the side players see most
    hold: [-0.4, 0.34, 0.6], dual: true, kick: 0.8, pants: '#25272c',
    extras(on) {
      on('chest').add(slab([[-0.24, -0.16], [-0.24, 0.16], [-0.12, 0.16], [0, 0], [0.12, 0.16], [0.24, 0.16], [0.24, -0.16], [0.13, -0.16], [0.13, 0.02], [0, -0.14], [-0.13, 0.02], [-0.13, -0.16]], 0.05), WHITE, [0, 0.34, -0.3]);
    },
  },
  { // COE: leather pack with a glowing nib
    hold: [-0.52, 0.42, 0.3], kick: 1.5, pants: '#35322f',
    extras(on) {
      on('chest').add(soft(0.5, 0.48, 0.2, 0.08), '#6b4a30', [0, 0.3, -0.34]).add(soft(0.4, 0.14, 0.08, 0.03), '#8a6240', [0, 0.4, -0.45])
        .glow(slab([[0, -0.13], [0.07, 0.02], [0.04, 0.12], [-0.04, 0.12], [-0.07, 0.02]], 0.04), '#ff8a3a', [0, 0.2, -0.45]);
    },
  },
  { // CSM: twin quantum vials and coat tails
    hold: [-0.34, 0.1, 0.42], gripL: [0.42, 0.12, 0.2], kick: 0.9, pants: '#26262c',
    extras(on) {
      const chest = on('chest').add(soft(0.5, 0.46, 0.16, 0.06), '#4a3d63', [0, 0.32, -0.33]);
      for (const x of [0.13, -0.13]) chest.add(cyl(0.09, 0.09, 0.42, 10), '#c98aff', [x, 0.38, -0.46]).add(cyl(0.1, 0.1, 0.07, 10), STEEL, [x, 0.61, -0.46]).add(cyl(0.1, 0.1, 0.07, 10), STEEL, [x, 0.15, -0.46]);
      on('hips').add(soft(0.36, 0.62, 0.06, 0.03), '#e4e2ee', [0.19, -0.2, -0.24], [0.16, 0, 0.08]).add(soft(0.36, 0.62, 0.06, 0.03), '#e4e2ee', [-0.19, -0.2, -0.24], [0.16, 0, -0.08])
        .add(soft(0.05, 0.55, 0.4, 0.02), '#f3f2f8', [0.38, -0.18, -0.06], [0, 0, 0.12]).add(soft(0.05, 0.55, 0.4, 0.02), '#f3f2f8', [-0.38, -0.18, -0.06], [0, 0, -0.12]);
    },
  },
  { // CEBA: hood and gold star
    hold: [-0.44, 0.32, 0.48], kick: 1.15, pants: '#222a3a',
    extras(on) {
      on('chest').add(ball(0.32, 12), '#fff3d4', [0, 0.58, -0.24], [0, 0, 0], [1.05, 0.5, 0.55]).add(slab(starShape(8, 0.2, 0.11), 0.05), '#e8a812', [0, 0.24, -0.3]);
    },
  },
  { // CED: half cape with the compass star
    hold: [-0.2, 0.4, 0.42], gripL: [0.12, 0.02, 0.4], kick: 1.3, pants: '#243048',
    extras(on) {
      on('back').add(slab([[-0.36, 0], [0.36, 0], [0.52, -0.95], [0.18, -1.08], [-0.2, -1], [-0.5, -1.1]], 0.05), '#ffffff', [0, 0, -0.06]).add(slab([[0.44, -0.72], [0.52, -0.95], [0.18, -1.08], [-0.2, -1], [-0.5, -1.1], [-0.46, -0.84], [-0.2, -0.78], [0.18, -0.86]], 0.06), '#17407c', [0, 0, -0.06])
        .add(slab(starShape(4, 0.24, 0.07), 0.05), '#17407c', [0, -0.4, -0.095]);
    },
  },
  { // CASS: hood and broadcast rings
    hold: [-0.36, 0.36, 0.42], gripL: [0.3, 0.02, 0.16], kick: 1, pants: '#26282b',
    extras(on) {
      on('chest').add(ball(0.32, 12), '#efe9da', [0, 0.58, -0.24], [0, 0, 0], [1.05, 0.5, 0.55]).glow(hoop(0.17, 0.025), '#eafff0', [0, 0.23, -0.3]).glow(hoop(0.1, 0.025), '#eafff0', [0, 0.23, -0.3]).glow(ball(0.04, 6), '#eafff0', [0, 0.23, -0.3]);
    },
  },
  { // CHS: healing canisters
    hold: [-0.3, 0.16, 0.46], gripL: [0.32, 0.02, 0.24], kick: 0.7, pants: '#dde4ec',
    extras(on) {
      const chest = on('chest').add(soft(0.6, 0.52, 0.16, 0.07), '#1791dd', [0, 0.32, -0.33]);
      for (const x of [0.16, -0.16]) chest.add(cyl(0.12, 0.12, 0.46, 12), '#6fe0ff', [x, 0.4, -0.48]).add(cyl(0.13, 0.13, 0.08, 12), WHITE, [x, 0.66, -0.48]).add(cyl(0.13, 0.13, 0.08, 12), WHITE, [x, 0.14, -0.48]);
      chest.add(box(0.07, 0.24, 0.05), WHITE, [0, 0.4, -0.61]).add(box(0.24, 0.07, 0.05), WHITE, [0, 0.4, -0.61]);
    },
  },
];
