// Adds lobby card art: node scripts/cards.mjs <folder with card_<id>.png files>. See docs/CARD_ART.md.
// Writes card-<id>.webp and a square crop of the face, face-<id>.webp, for the small pictures.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';

const dir = process.argv[2], out = 'client/public/assets';
const found = readdirSync(dir).map((f) => [f, /^card[_-]((?:ccs|coe|csm|ceba|ced|cass|chs)[_-][mf])\.(png|jpe?g|webp)$/i.exec(f)]).filter(([, m]) => m);
await Promise.all(found.map(async ([f, m]) => {
  const id = m[1].toLowerCase().replace('_', '-'), img = sharp(`${dir}/${f}`), { width: w, height: h } = await img.metadata();
  const side = Math.round(h * 0.66);
  await img.clone().resize(560, 420, { fit: 'cover', position: 'right' }).webp({ quality: 82 }).toFile(`${out}/card-${id}.webp`);
  await img.clone().extract({ left: Math.min(w - side, Math.round(w * 0.63 - side / 2)), top: Math.round(h * 0.03), width: side, height: side }).resize(200, 200).webp({ quality: 84 }).toFile(`${out}/face-${id}.webp`);
}));
console.log(`${found.length} of 14 cards added:`, found.map(([, m]) => m[1]).join(' '));
