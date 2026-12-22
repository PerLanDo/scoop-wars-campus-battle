// Adds lobby card art: node scripts/cards.mjs <folder with card_<id>.png files>. See docs/CARD_ART.md.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';

const dir = process.argv[2], found = readdirSync(dir).map((f) => [f, /^card[_-]((?:ccs|coe|csm|ceba|ced|cass|chs)[_-][mf])\.(png|jpe?g|webp)$/i.exec(f)]).filter(([, m]) => m);
await Promise.all(found.map(([f, m]) => sharp(`${dir}/${f}`).resize(560, 420, { fit: 'cover', position: 'right' }).webp({ quality: 82 }).toFile(`client/public/assets/card-${m[1].toLowerCase().replace('_', '-')}.webp`)));
console.log(`${found.length} of 14 cards added:`, found.map(([, m]) => m[1]).join(' '));
