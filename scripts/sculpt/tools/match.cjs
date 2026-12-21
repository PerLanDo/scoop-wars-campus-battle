// Two browsers play a full match: node scripts/sculpt/tools/match.cjs <url> <output prefix>. Start the server with MATCH_SECONDS=20.
const {chromium}=require('playwright');const [,,U,O]=process.argv;setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},75000);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const mk=async n=>{const x=await b.newContext({viewport:{width:960,height:540}});const p=await x.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log(n,'ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(n,m.text().slice(0,200)));
await p.goto(U+'/#debug');await p.click('#enter',{force:true});await p.waitForTimeout(300);return p};
const [h,g]=await Promise.all([mk('host'),mk('guest')]);
await h.click('#create');await h.waitForSelector('.lobby');const code=await h.evaluate(()=>scoop.net.room.code);
await g.fill('#code',code);await g.press('#code','Enter');await g.waitForSelector('.lobby');
await h.click('.who [data-f="1"]');await g.click('.cards [data-i="3"]');await g.waitForTimeout(300);await g.click('.who [data-f="1"]');await g.waitForTimeout(300);await g.click('.who [data-f=""]');await g.waitForTimeout(300);await g.click('.who [data-f="1"]');await g.waitForTimeout(1500);
await Promise.all([h.screenshot({path:O+'lobbyH.png'}),g.screenshot({path:O+'lobbyG.png'})]);
console.log('room',JSON.stringify(await h.evaluate(()=>scoop.net.room.players)));
await g.click('#ready');await h.waitForTimeout(400);await h.click('#start');await Promise.all([h.waitForSelector('.hud'),g.waitForSelector('.hud')]);await h.waitForTimeout(4500);
for(const p of [h,g]){await p.keyboard.down('Space');await p.keyboard.down('KeyW')}await h.waitForTimeout(2500);
await Promise.all([h.screenshot({path:O+'batH.png'}),g.screenshot({path:O+'batG.png'})]);for(const p of [h,g]){await p.keyboard.up('KeyW');await p.keyboard.down('KeyA')}await h.waitForTimeout(6000);await h.screenshot({path:O+'batH2.png'});
await Promise.all([h.waitForSelector('.podium',{timeout:40000}),g.waitForSelector('.podium',{timeout:40000})]);await h.waitForTimeout(2000);await h.screenshot({path:O+'podium.png'});
console.log('podium ok on both');process.exit(0)})().catch(e=>{console.log('FAIL',e.message.slice(0,300));process.exit(1)})
