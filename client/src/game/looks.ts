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
/** ?sculpt=all puts the sculpt on every fighter, to measure a full match. */
export const sculpted = { on: trial !== null, all: !!trial?.startsWith('all') };
export const SCULPTS: Record<string, Sculpted> = {
  'ccs-m': {
    center: 167, sole: 682, axis: 632, scale: 0.00525,
    hips: [167, 470, 626], chest: [167, 430, 626], head: [167, 292, 630],
    shoulder: [231, 334, 615], elbow: [254, 399, 617], hand: [263, 476, 636], thigh: [198, 480, 626], knee: [211, 553, 624],
    hold: [-0.3, 0.24, 0.56],
  },
  'coe-m': {
    center: 240, sole: 688, axis: 737, scale: 0.0053,
    hips: [240, 464, 732], chest: [240, 422, 732], head: [240, 272, 736],
    shoulder: [308, 320, 725], elbow: [324, 385, 725], hand: [322, 472, 732], thigh: [272, 474, 732], knee: [281, 545, 732],
    hold: [-0.46, 0.36, 0.28],
  },
  'csm-m': {
    center: 152, sole: 672, axis: 653, scale: 0.00538,
    hips: [152, 484, 648], chest: [152, 434, 648], head: [152, 290, 652],
    shoulder: [212, 318, 646], elbow: [225, 382, 646], hand: [226, 456, 652], thigh: [180, 495, 648], knee: [185, 550, 648],
    hold: [-0.32, 0.12, 0.38], gripL: [0.34, 0.12, 0.18],
  },
  'ceba-m': {
    center: 162, sole: 703, axis: 624, scale: 0.00514,
    hips: [162, 482, 619], chest: [162, 436, 619], head: [162, 285, 623],
    shoulder: [224, 312, 618], elbow: [238, 380, 618], hand: [242, 468, 624], thigh: [190, 488, 619], knee: [196, 552, 619],
    hold: [-0.36, 0.20, 0.44],
  },
  'ced-m': {
    center: 179, sole: 703, axis: 671, scale: 0.0051,
    hips: [179, 478, 666], chest: [179, 434, 666], head: [179, 270, 670], back: [179, 286, 646],
    shoulder: [240, 302, 665], elbow: [253, 375, 665], hand: [257, 464, 670], thigh: [208, 482, 666], knee: [213, 553, 666],
    hold: [-0.22, 0.26, 0.38], gripL: [0.14, 0.02, 0.34],
  },
  'cass-m': {
    center: 202, sole: 705, axis: 681, scale: 0.00508,
    hips: [202, 484, 676], chest: [202, 440, 676], head: [202, 262, 680],
    shoulder: [268, 306, 675], elbow: [284, 384, 675], hand: [288, 468, 680], thigh: [232, 490, 676], knee: [238, 555, 676],
    hold: [-0.34, 0.18, 0.38], gripL: [0.26, 0.04, 0.14],
  },
  'chs-m': {
    center: 148, sole: 698, axis: 616, scale: 0.0051,
    hips: [148, 484, 611], chest: [148, 444, 611], head: [148, 248, 615],
    shoulder: [210, 300, 610], elbow: [224, 375, 610], hand: [230, 466, 615], thigh: [176, 490, 611], knee: [182, 553, 611],
    hold: [-0.28, 0.16, 0.42], gripL: [0.28, 0.02, 0.22],
  },
  'ccs-f': {
    center: 188, sole: 677, axis: 690, scale: 0.0054,
    hips: [188, 472, 685], chest: [188, 430, 685], head: [188, 303, 689],
    shoulder: [248, 340, 682], elbow: [262, 400, 682], hand: [268, 472, 688], thigh: [214, 480, 685], knee: [220, 548, 685],
    hold: [-0.3, 0.24, 0.56],
  },
  'coe-f': {
    center: 160, sole: 692, axis: 626, scale: 0.00525,
    hips: [160, 470, 621], chest: [160, 428, 621], head: [160, 277, 625],
    shoulder: [218, 324, 618], elbow: [232, 385, 618], hand: [236, 470, 624], thigh: [186, 478, 621], knee: [192, 548, 621],
    hold: [-0.46, 0.36, 0.28],
  },
  'csm-f': {
    center: 163, sole: 675, axis: 653, scale: 0.00625,
    hips: [163, 512, 648], chest: [163, 462, 648], head: [163, 336, 652],
    shoulder: [212, 355, 646], elbow: [224, 415, 646], hand: [228, 480, 652], thigh: [186, 520, 648], knee: [190, 570, 648],
    hold: [-0.32, 0.12, 0.38], gripL: [0.34, 0.12, 0.18],
  },
  'ceba-f': {
    center: 186, sole: 681, axis: 650, scale: 0.00525,
    hips: [186, 456, 645], chest: [186, 416, 645], head: [186, 272, 649],
    shoulder: [242, 306, 644], elbow: [256, 370, 644], hand: [260, 456, 649], thigh: [212, 462, 645], knee: [218, 535, 645],
    hold: [-0.36, 0.20, 0.44],
  },
  'ced-f': {
    center: 174, sole: 701, axis: 657, scale: 0.0051,
    hips: [174, 476, 652], chest: [174, 434, 652], head: [174, 272, 656], back: [174, 288, 632],
    shoulder: [230, 304, 651], elbow: [244, 376, 651], hand: [248, 462, 656], thigh: [200, 482, 652], knee: [206, 553, 652],
    hold: [-0.22, 0.26, 0.38], gripL: [0.14, 0.02, 0.34],
  },
  'cass-f': {
    center: 201, sole: 701, axis: 655, scale: 0.0051,
    hips: [201, 482, 650], chest: [201, 438, 650], head: [201, 262, 654],
    shoulder: [260, 306, 649], elbow: [276, 382, 649], hand: [281, 466, 654], thigh: [228, 488, 650], knee: [234, 553, 650],
    hold: [-0.34, 0.18, 0.38], gripL: [0.26, 0.04, 0.14],
  },
  'chs-f': {
    center: 156, sole: 690, axis: 611, scale: 0.00515,
    hips: [156, 480, 606], chest: [156, 440, 606], head: [156, 252, 610],
    shoulder: [212, 300, 605], elbow: [226, 374, 605], hand: [232, 462, 610], thigh: [182, 486, 606], knee: [188, 550, 606],
    hold: [-0.28, 0.16, 0.42], gripL: [0.28, 0.02, 0.22],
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
