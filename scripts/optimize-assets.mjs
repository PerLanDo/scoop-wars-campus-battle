// Generates small WebP copies of the master art in assets/ for the browser.
// Run with `npm run assets` after changing anything in assets/. Outputs are committed.
import { mkdir, readdir, stat } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = 'client/public/assets';
await mkdir(OUT, { recursive: true });
const IDS = ['ccs', 'coe', 'csm', 'ceba', 'ced', 'cass', 'chs'];

const find = async (dir, prefix) =>
  `assets/${dir}/${(await readdir(`assets/${dir}`)).find((f) => f.startsWith(prefix + '_'))}`;

async function emit(src, name, { size, height, trim, extract, quality = 82 }) {
  let img = sharp(src);
  if (extract) img = img.extract(extract);
  if (trim) img = sharp(await img.png().toBuffer()).trim({ threshold: 24 });
  const file = `${OUT}/${name}.webp`;
  await img.resize({ width: size, height, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toFile(file);
  const { width, height: h } = await sharp(file).metadata();
  console.log(name.padEnd(18), `${width}x${h}`.padEnd(10), `${((await stat(file)).size / 1024).toFixed(0)} KB`);
}

await emit(await find('brand', '4.1'), 'logo', { size: 760, trim: true });
await emit(await find('brand', '4.2'), 'icon', { size: 192 });
await emit(await find('brand', '4.3'), 'splash', { size: 1344, quality: 76 });
await emit(await find('emblems', '5.1'), 'crest-silahis', { size: 192, trim: true });
await emit(await find('territories', '7.8'), 'tower', { size: 640, trim: true });
for (const [i, id] of IDS.entries()) {
  await emit(await find('emblems', `5.${i + 2}`), `crest-${id}`, { size: 192, trim: true });
  await emit(await find('characters', `6.${i + 1}`), `hero-${id}`, { height: 640, trim: true });
  await emit(await find('territories', `7.${i + 1}`), `base-${id}`, { size: 512, trim: true });
}
const pickups = await find('environment', '8.2');
await emit(pickups, 'scoop', { size: 160, extract: { left: 40, top: 264, width: 228, height: 228 } });
await emit(pickups, 'trophy', { size: 200, extract: { left: 1092, top: 252, width: 212, height: 264 } });
