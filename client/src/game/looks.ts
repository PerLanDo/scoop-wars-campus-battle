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
  hold: V3; gripL?: V3; back?: V3;
}
/** Sculpted fighters are a trial: off in the game unless the address has ?sculpt. */
const trial = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('sculpt');
export const sculpted = { on: trial !== null };
export const SCULPTS: Record<string, Sculpted> = {
  'ccs-m': {
    center: 167, sole: 682, axis: 632, scale: 0.00525,
    hips: [167, 470, 626], chest: [167, 430, 626], head: [167, 292, 630],
    shoulder: [231, 334, 615], elbow: [254, 399, 617], hand: [263, 476, 636], thigh: [198, 480, 626], knee: [211, 553, 624],
    hold: [-0.36, 0.24, 0.52],
  },
  'coe-m': {
    center: 228, sole: 686, axis: 729, scale: 0.00546,
    hips: [228, 469, 733], chest: [228, 428, 733], head: [228, 262, 727],
    shoulder: [288, 293, 720], elbow: [309, 373, 716], hand: [328, 469, 737], thigh: [262, 477, 734], knee: [271, 545, 728],
    hold: [-0.27, 0.12, 0.36], gripL: [0.05, 0, 0.31],
  },
  'csm-m': {
    center: 154, sole: 672, axis: 653, scale: 0.00538,
    hips: [154, 470, 646], chest: [154, 434, 646], head: [154, 280, 646],
    shoulder: [216, 312, 623], elbow: [234, 374, 616], hand: [231, 455, 617], thigh: [186, 490, 645], knee: [200, 545, 638],
    hold: [-0.34, 0.06, 0.25], gripL: [0.065, 0.24, 0.19],
  },
  'ceba-m': {
    center: 162, sole: 703, axis: 624, scale: 0.00514,
    hips: [162, 474, 624], chest: [162, 428, 624], head: [162, 258, 622],
    shoulder: [225, 302, 604], elbow: [249, 380, 604], hand: [258, 468, 632], thigh: [194, 484, 624], knee: [205, 552, 621],
    hold: [-0.44, 0.12, 0.44],
  },
  'ced-m': {
    center: 180, sole: 703, axis: 671, scale: 0.0053,
    hips: [180, 470, 668], chest: [180, 430, 668], head: [180, 262, 668], back: [208, 284, 642],
    shoulder: [239, 306, 652], elbow: [260, 380, 647], hand: [271, 462, 675], thigh: [214, 480, 668], knee: [223, 555, 665],
    hold: [-0.22, 0.26, 0.38], gripL: [0.14, 0.02, 0.34],
  },
  'cass-m': {
    center: 202, sole: 703, axis: 681, scale: 0.00506,
    hips: [202, 474, 684], chest: [202, 428, 684], head: [202, 256, 682],
    shoulder: [270, 300, 670], elbow: [289, 372, 668], hand: [301, 464, 684], thigh: [237, 480, 688], knee: [248, 556, 680],
    hold: [-0.28, 0.2, 0.22], gripL: [0.06, -0.02, 0.2],
  },
  'chs-m': {
    center: 148, sole: 698, axis: 616, scale: 0.0052,
    hips: [148, 474, 616], chest: [148, 434, 614], head: [148, 244, 614],
    shoulder: [210, 296, 605], elbow: [234, 376, 605], hand: [244, 470, 610], thigh: [180, 484, 616], knee: [191, 553, 614],
    hold: [-0.24, 0.26, 0.36], gripL: [0.12, 0.06, 0.36],
  },
  'ccs-f': {
    center: 188, sole: 677, axis: 690, scale: 0.00577,
    hips: [188, 460, 688], chest: [188, 421, 688], head: [188, 300, 688],
    shoulder: [246.5, 338, 678.5], elbow: [267.5, 395, 680], hand: [276, 470, 697.5], thigh: [216.5, 470, 688.5], knee: [228, 549, 687],
    hold: [-0.36, 0.24, 0.52],
  },
  'coe-f': {
    center: 160, sole: 692, axis: 626, scale: 0.0055,
    hips: [160, 470, 630], chest: [160, 428, 630], head: [160, 272, 624],
    shoulder: [217, 302, 617], elbow: [236, 377, 614], hand: [254, 470, 634], thigh: [192, 478, 631], knee: [201, 548, 625],
    hold: [-0.24, 0.13, 0.34], gripL: [0.05, 0, 0.29],
  },
  'csm-f': {
    center: 163, sole: 675, axis: 653, scale: 0.00625,
    hips: [163, 498, 647], chest: [163, 466, 647], head: [163, 331, 646],
    shoulder: [217, 357, 627], elbow: [232, 413, 620], hand: [230, 484, 621], thigh: [189, 514, 646], knee: [203, 558, 640],
    hold: [-0.34, 0.06, 0.25], gripL: [0.065, 0.24, 0.19],
  },
  'ceba-f': {
    center: 186, sole: 681, axis: 650, scale: 0.0053,
    hips: [186, 454, 646], chest: [186, 404, 648], head: [186, 262, 643],
    shoulder: [241, 298, 631], elbow: [265, 376, 628], hand: [279, 452, 654], thigh: [219, 470, 646], knee: [230, 536, 642],
    hold: [-0.42, 0.12, 0.44],
  },
  'ced-f': {
    center: 174, sole: 701, axis: 657, scale: 0.0055,
    hips: [174, 466, 654], chest: [174, 426, 654], head: [174, 266, 652], back: [200, 288, 632],
    shoulder: [229, 304, 638], elbow: [244, 380, 634], hand: [261, 460, 661], thigh: [206, 474, 654], knee: [217, 550, 650],
    hold: [-0.22, 0.26, 0.38], gripL: [0.14, 0.02, 0.34],
  },
  'cass-f': {
    center: 201, sole: 699, axis: 655, scale: 0.00527,
    hips: [201, 462, 654], chest: [201, 418, 654], head: [201, 258, 654],
    shoulder: [261, 304, 640], elbow: [281, 370, 638], hand: [298, 455, 656], thigh: [235, 468, 655], knee: [246, 548, 646],
    hold: [-0.28, 0.2, 0.22], gripL: [0.06, -0.02, 0.2],
  },
  'chs-f': {
    center: 156, sole: 690, axis: 611, scale: 0.00543,
    hips: [156, 464, 611], chest: [156, 420, 608], head: [156, 252, 610],
    shoulder: [205, 290, 602], elbow: [223, 365, 601], hand: [235, 455, 602], thigh: [184, 474, 611], knee: [194, 543, 609],
    hold: [-0.23, 0.24, 0.36], gripL: [0.11, 0.06, 0.36],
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
