// Lobby portraits of every fighter, face-<id>.webp: node scripts/sculpt/tools/portraits.cjs
// Needs `npx vite client --port 5199 --strictPort` running and Playwright. Run after rebuilding a fighter.
const { chromium } = require('playwright'), sharp = require('sharp'), { readFileSync } = require('node:fs');
const looks = readFileSync('client/src/game/looks.ts', 'utf8'), ids = [...looks.matchAll(/'(\w+-[mf])': \{[\s\S]*?head: \[\d+, (\d+)/g)].map((m) => [m[1], +m[2]]);
setTimeout(() => { console.log('FAIL timeout'); process.exit(1); }, 55000);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(ids.map(async ([id, neck]) => {
    const p = await b.newPage({ viewport: { width: 480, height: 480 } });
    await p.goto(`http://localhost:5199/sculpt.html?m=${id}&portrait&w=480&h=480&yaw=0.42&zoom=2.55&y=${neck - 20}`);
    await p.waitForFunction(() => document.title.startsWith('ready'), null, { timeout: 45000 });
    const url = await p.evaluate(() => document.querySelector('canvas').toDataURL());
    await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(200, 200).webp({ quality: 84 }).toFile(`client/public/assets/face-${id}.webp`);
  }));
  console.log(ids.length, 'portraits'); process.exit(0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
