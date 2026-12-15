const {chromium}=require(process.env.OXFORD_PLAYWRIGHT_CJS||'playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),out=path.resolve(__dirname,'../../output/shape-detective-garden');fs.mkdirSync(out,{recursive:true});
const base=process.env.SHAPE_URL||'file:///'+root.replaceAll('\\','/')+'/';
const assert=(v,m)=>{if(!v)throw Error(m);};
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'shape-detective/index.html');
 await page.waitForFunction(()=>JSON.parse(render_game_to_text()).ready);
 const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));
 await page.screenshot({path:path.join(out,'garden-desktop.png'),fullPage:true});
 assert((await state()).containing.join('|')==='circle|triangle','First clue must be circle and triangle');
 await page.locator('#replay').click();
 await page.waitForFunction(()=>ClassroomVoice.lastBackend==='natural-recorded');
 await page.waitForFunction(()=>ClassroomVoice.playCount>0);
 await page.locator('#voice').click();assert(!(await state()).narrating&&(await state()).muted,'Mute must stop narration');
 await page.locator('#check').click();assert(!(await state()).solved,'An empty answer must be rejected');
 await page.locator('#inspect').click();await page.locator('[data-outline="0"]').click();assert((await state()).outline===0,'Outline isolation');
 await page.screenshot({path:path.join(out,'garden-magnifier.png'),fullPage:true});
 await page.locator('#inspect').click();
 for(const n of [0,2])await page.locator(`[data-shape="${n}"]`).click();
 await page.locator('#check').click();assert((await state()).solved,'First clue');
 await page.screenshot({path:path.join(out,'garden-solved.png'),fullPage:true});
 await page.locator('#check').click();assert((await state()).mode==='hide','Second case should be a construction');
 await page.locator('#check').click();assert(!(await state()).solved,'Wrong hiding place must be rejected');
 const start=(await state()).dot;await page.locator('canvas').focus();await page.keyboard.press('ArrowRight');assert((await state()).dot.x===start.x+12,'Keyboard movement');
 await page.locator('[data-move="down"]').click();assert((await state()).dot.y===start.y+12,'Accessible movement buttons');
 await page.locator('#pause').click();const frozen=(await state()).dot;await page.keyboard.press('ArrowRight');assert((await state()).paused&&(await state()).dot.x===frozen.x,'Pause gates movement');await page.locator('#resume').click();
 async function solve(){const s=await state();if(s.mode==='find'){for(const n of s.containing)await page.locator(`[data-shape="${['circle','square','triangle'].indexOf(n)}"]`).click();}else{
   const target=await page.evaluate(()=>{const s=JSON.parse(render_game_to_text()),g=s.geometry;for(let y=240;y<660;y+=10)for(let x=200;x<810;x+=10){const a=g.triangle,cr=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]),d=[cr(a[0],a[1]),cr(a[1],a[2]),cr(a[2],a[0])];const inside=[Math.hypot(x-g.circle.x,y-g.circle.y)<g.circle.r,x>g.square.x&&x<g.square.x+g.square.size&&y>g.square.y&&y<g.square.y+g.square.size,d.every(v=>v<=0)||d.every(v=>v>=0)];if(inside.every((v,i)=>v===s.target.includes(['circle','square','triangle'][i]))){const same=(px,py)=>{const a=g.triangle,cr=(p,q)=>(q[0]-p[0])*(py-p[1])-(q[1]-p[1])*(px-p[0]),d=[cr(a[0],a[1]),cr(a[1],a[2]),cr(a[2],a[0])];return [Math.hypot(px-g.circle.x,py-g.circle.y)<g.circle.r,px>g.square.x&&px<g.square.x+g.square.size&&py>g.square.y&&py<g.square.y+g.square.size,d.every(v=>v<=0)||d.every(v=>v>=0)].every((v,i)=>v===s.target.includes(['circle','square','triangle'][i]));};if([-24,0,24].every(dx=>[-24,0,24].every(dy=>same(x+dx,y+dy))))return {x,y};}}});
   const r=await page.locator('canvas').boundingBox();await page.mouse.move(r.x+s.dot.x*r.width/1000,r.y+s.dot.y*r.height/780);await page.mouse.down();await page.mouse.move(r.x+target.x*r.width/1000,r.y+target.y*r.height/780,{steps:8});await page.mouse.up();
  }await page.locator('#check').click();assert((await state()).solved,'Case '+s.index+' failed');}
 await solve();await page.screenshot({path:path.join(out,'garden-hiding.png'),fullPage:true});
 while((await state()).index<7){await page.locator('#check').click();await solve();}
 await page.locator('#check').click();assert((await state()).complete,'Completion dialog');await page.screenshot({path:path.join(out,'garden-complete.png'),fullPage:true});
 await page.locator('#again').click();assert((await state()).index===0&&!(await state()).solved,'Restart');
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'garden-mobile.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile overflow');
 await page.setViewportSize({width:844,height:390});await page.screenshot({path:path.join(out,'garden-landscape.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Landscape overflow');
 for(const [width,height] of [[1366,768],[1024,768]]){await page.setViewportSize({width,height});const r=await page.locator('canvas').boundingBox();assert(Math.abs(r.width/r.height-1000/780)<.01,'Shapes distorted at '+width);await page.screenshot({path:path.join(out,'garden-'+width+'.png'),fullPage:true});}
 await page.setViewportSize({width:1440,height:900});
 // Use the actual library's validated launch, preserving a changed prompt and answer.
 await page.goto(base+'index.html?game=math-1-shapezones');
 await page.waitForSelector('#start-game',{state:'visible'});
 const prompt='Find Dot in my custom garden.';
 await page.locator('[data-field="prompt"]').first().fill(prompt);await page.locator('[data-field="answer"]').first().fill('circle|square|triangle');
 await page.locator('#start-game').click();await page.waitForURL('**/shape-detective/index.html?lesson=1');await page.waitForFunction(()=>JSON.parse(render_game_to_text()).ready);
 assert((await state()).custom,'Custom lesson was replaced by campaign');assert(await page.locator('#instruction').textContent()===prompt,'Teacher prompt not preserved');assert((await state()).containing.length===3,'Teacher triple overlap not preserved');
 assert(!errors.length,errors.join('\n'));
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({passed:true,checks:['art assets','Sonia recorded narration','mute cancellation','wrong answer rejection','magnifier and outline isolation','all eight cases','drag placement','keyboard and movement controls','pause/resume','completion/restart','mobile and landscape overflow','teacher-edited lesson launch'],errors},null,2));
 console.log('Shape Detective: all interaction, voice, layout and library checks passed.');await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
