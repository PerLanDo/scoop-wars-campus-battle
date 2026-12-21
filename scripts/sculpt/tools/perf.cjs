// Frame cost with a slowed CPU: node scripts/sculpt/tools/perf.cjs <url> 6. Alternate runs with and without ?sculpt=all; single runs are noisy.
const {chromium,devices}=require('playwright');const [,,U,slow='6']=process.argv;setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},55000);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const x=await b.newContext({...devices['Pixel 7 landscape'],deviceScaleFactor:0.5});const p=await x.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__c=[];const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);window.__c.push(performance.now()-a)})});
await p.goto(U+'/#debug');await p.tap('#enter',{force:true});await p.tap('#create');await p.waitForSelector('.lobby');await p.tap('#start');await p.waitForSelector('.hud');await p.waitForTimeout(4500);
const c=await x.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:+slow});await p.waitForTimeout(500);await p.evaluate(()=>{__c.length=0});await p.waitForTimeout(12000);
const r=await p.evaluate(()=>{const a=[...__c].sort((x,y)=>x-y);const i=scoop.engine.renderer.info;return{frames:a.length,median:a[a.length>>1].toFixed(1),p95:a[Math.floor(a.length*.95)].toFixed(1),calls:i.render.calls,tris:i.render.triangles,textures:i.memory.textures}});
console.log(`PERF x${slow} slowdown`,JSON.stringify(r));process.exit(0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
