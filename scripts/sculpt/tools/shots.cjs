// Screenshots of the development pages: node scripts/sculpt/tools/shots.cjs <outdir> 'sculpt.html?m=ccs-m' 'lab.html?i=0' ...
// Needs `npx vite client --port 5199 --strictPort` running and Playwright. Writes shot0.png, shot1.png, ... in order.
const { chromium } = require('playwright'), [, , out, ...pages] = process.argv, fail = (m) => { console.log('FAIL', m); process.exit(1); };
setTimeout(() => fail('timeout'), 50000);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(pages.map(async (u, n) => {
    const h = +(new URLSearchParams(u.split('?')[1]).get('h') || (u.startsWith('lab') ? 700 : 620)), p = await b.newPage({ viewport: { width: 1400, height: h } });
    p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 900)));
    await p.goto(`http://localhost:5199/${u}`); await p.waitForFunction(() => document.title.startsWith('ready'), null, { timeout: 45000 });
    console.log(u, await p.title(), 'triangles'); await p.screenshot({ path: `${out}/shot${n}.png` });
  }));
  process.exit(0);
})().catch((e) => fail(e.message));
