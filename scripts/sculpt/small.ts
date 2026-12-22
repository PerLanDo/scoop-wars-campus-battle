import sharp from 'sharp';

/**
 * Half-size paint for the battle model, also shown in the lobby until the detailed one arrives.
 * Color and mask shrink separately: the color under the transparent parts keeps paint edges clean.
 */
export async function shrinkPaint(out: string) {
  const { width, height } = await sharp(`${out}.webp`).metadata(), w = width / 2, h = height / 2;
  const [rgb, alpha] = await Promise.all([
    sharp(`${out}.webp`).removeAlpha().resize(w, h, { kernel: 'lanczos3' }).raw().toBuffer(),
    sharp(`${out}.webp`).extractChannel(3).resize(w, h, { kernel: 'lanczos3' }).raw().toBuffer(),
  ]);
  await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).joinChannel(alpha, { raw: { width: w, height: h, channels: 1 } })
    .webp({ quality: 84, alphaQuality: 90, exact: true }).toFile(`${out}-far.webp`);
}

// Run directly to redo it for every fighter: npx tsx scripts/sculpt/small.ts
if (process.argv[1]?.endsWith('small.ts')) {
  const { readdirSync } = await import('node:fs'), dir = 'client/public/assets';
  await Promise.all(readdirSync(dir).filter((f) => /^sculpt-\w+-[mf]\.webp$/.test(f)).map((f) => shrinkPaint(`${dir}/${f.slice(0, -5)}`)));
}
