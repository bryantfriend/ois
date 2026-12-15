import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.OXFORD_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OXFORD_PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
const base=process.env.OXFORD_TEST_URL||'http://127.0.0.1:4201',out='output/cloud-courier';
page.on('pageerror',error=>errors.push(error.stack));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));
const tick=ms=>page.evaluate(ms=>advanceTime(ms),ms);
const overlay=page.locator('.answer-overlay[open]');
async function begin(){if(await page.locator('.courier-intro[open]').count())await page.locator('[data-courier-begin]').click();await page.waitForFunction(()=>JSON.parse(render_game_to_text()).cloudCourier?.assetsReady);}
async function launch(id='english-7-airplane',start=true){await page.goto(base+'/?game='+id);await page.locator('#start-game').click();await page.waitForFunction(()=>!!game?.session?.courier);await page.evaluate(()=>arcade.manual=true);if(start)await begin();}
async function choose(good){const n=await page.evaluate(good=>game.choices.findIndex(a=>(a===current().answer)===good),good);await page.locator(`[data-courier-route="${n}"]`).click();return n;}
async function deliver(good){await choose(good);await page.locator('[data-courier-send]').click();await tick(3000);}
async function next(){await overlay.locator('[data-mode-action="act-next"]').click();}
try{
 await fs.mkdir(out,{recursive:true});await launch('english-7-airplane',false);
 assert.equal((await state()).cloudCourier.phase,'briefing');await tick(10000);assert.equal((await state()).attempts,0);
 await begin();assert.equal((await state()).cloudCourier.phase,'choose');assert.equal(await page.locator('[data-courier-send]').isDisabled(),true);
 await tick(30000);assert.equal((await state()).session.phase,'question');assert.equal((await state()).attempts,0);assert.equal((await state()).cloudCourier.delivered,0);
 await page.screenshot({path:out+'/ready.png'});
 const packs=await page.evaluate(()=>GAMES.filter(g=>g.format==='airplane').map(g=>({id:g.id,title:g.title,valid:validateLesson(g).format==='airplane'})));assert.equal(packs.length,4);assert.ok(packs.every(g=>g.valid&&g.title.startsWith('Cloud Courier')));
 const correct=await page.evaluate(()=>game.choices.indexOf(current().answer));await page.keyboard.press(String(correct+1));assert.equal((await state()).cloudCourier.selectedDestination,correct);
 const width=(await state()).cloudCourier.plane.width;
 await page.keyboard.press('Enter');assert.equal((await state()).cloudCourier.phase,'flying');assert.equal((await state()).attempts,0);
 assert.ok(await page.locator('[data-courier-route]').evaluateAll(buttons=>buttons.every(b=>b.disabled)));
 await page.keyboard.press('Enter');await tick(1000);assert.equal((await state()).attempts,0);assert.equal((await state()).cloudCourier.plane.width,width);await page.screenshot({path:out+'/flying.png'});
 await page.keyboard.press('p');assert.equal((await state()).cloudCourier.phase,'paused');const paused=(await state()).cloudCourier;await tick(5000);assert.equal((await state()).cloudCourier.flightSeconds,paused.flightSeconds);assert.equal((await state()).cloudCourier.time,paused.time);await page.screenshot({path:out+'/paused.png'});
 await page.keyboard.press('Escape');assert.equal((await state()).cloudCourier.phase,'flying');await tick(2100);await overlay.waitFor({state:'visible'});
 assert.equal((await state()).score,100);assert.equal((await state()).correct,1);assert.equal((await state()).cloudCourier.shields,3);assert.equal((await state()).cloudCourier.plane.width,width);assert.equal(await page.locator('#courier-canvas').count(),1);
 assert.equal(await page.locator('.answer-overlay-board').evaluate(el=>el.inert),true);assert.match(await overlay.innerText(),/Delivery cleared/);
 const stable=await state();await tick(5000);assert.equal((await state()).score,stable.score);assert.equal((await state()).attempts,stable.attempts);await page.screenshot({path:out+'/correct.png'});
 await next();assert.equal((await state()).session.round,1);assert.equal((await state()).cloudCourier.selectedDestination,null);assert.equal((await state()).cloudCourier.phase,'choose');
 await deliver(false);await overlay.waitFor({state:'visible'});assert.equal((await state()).cloudCourier.shields,2);assert.equal((await state()).score,100);assert.match(await overlay.innerText(),/Wrong address/);await page.screenshot({path:out+'/incorrect.png'});await next();
 while((await state()).view==='playing'&&!(await state()).session.courier?.phase?.includes('report')&&!await page.locator('.courier-report[open]').count()){
  await deliver(true);if(await page.locator('.courier-report[open]').count())break;await next();if(await page.locator('.courier-report[open]').count())break;
 }
 await page.locator('.courier-report[open]').waitFor({state:'visible'});assert.equal((await state()).cloudCourier.delivered,5);assert.equal((await state()).score,500);assert.equal(await overlay.count(),0);await page.screenshot({path:out+'/report.png'});
 await page.locator('[data-replay]').click();await begin();assert.equal((await state()).score,0);assert.equal((await state()).cloudCourier.shields,3);
 for(let i=0;i<3;i++){await deliver(false);if(i<2)await next();}
 assert.equal((await state()).cloudCourier.shields,0);assert.equal((await state()).cloudCourier.phase,'report');assert.equal(await page.locator('.courier-report[open]').count(),1);
 await launch('math-8-airplane');assert.match((await state()).lesson,/Cloud Courier/);await deliver(true);await next();
 // Normal, narrow and tablet scenes keep touch targets, labels and teacher content usable.
 for(const [w,h] of [[1366,768],[768,1024],[390,844],[360,640]]){
  await page.setViewportSize({width:w,height:h});await tick(1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await page.locator('[data-courier-route]').evaluateAll(buttons=>buttons.every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth;})));
  await page.screenshot({path:`${out}/layout-${w}.png`,fullPage:w<1024});
 }
 await page.setViewportSize({width:1440,height:1000});await launch();await page.locator('#arcade-motion').click();assert.equal((await state()).animation.reducedMotion,true);await deliver(true);assert.equal(await overlay.count(),1);await next();
 // An edited lesson keeps its own questions, subject and saved data.
 await page.goto(base);await page.evaluate(async()=>{
  const lesson=clone(GAMES.find(g=>g.id==='math-7-airplane'));lesson.title='Weather mail';lesson.grade=5;lesson.subject='science';lesson.items=[{prompt:'Choose the safest delivery route after the rain.',answer:'A dry route with clear visibility',options:['A storm cloud with thunder','A route through thick fog'],hint:'',explanation:'Clear visibility helps the pilot find the right village.'},{prompt:'Choose the parcel label: <strong>supplies</strong>',answer:'supplies',options:['storms','fog'],hint:'',explanation:''}];openEditor(lesson);await startGame();arcade.manual=true;
 });await begin();assert.equal((await state()).lesson,'Weather mail');assert.equal(await page.locator('[data-courier-route]').count(),3);assert.match(await page.locator('#courier-question').innerText(),/safest delivery route/);await deliver(true);await next();assert.match(await page.locator('#courier-question').innerText(),/<strong>supplies<\/strong>/);assert.equal(await page.locator('#courier-question strong').count(),0);
 await page.locator('#game-home').click();assert.equal(await page.locator('body.courier-active').count(),0);assert.equal(await page.locator('dialog.courier-modal[open]').count(),0);
 await page.evaluate(async()=>{openEditor(GAMES.find(g=>g.format==='typed'));await startGame();arcade.manual=true;});assert.equal(await page.locator('#act-answer').isVisible(),true);assert.equal(await page.locator('body.courier-active').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: all 4 compatible decks, no answer timer, selection/keyboard/pointer controls, flight/drop, constant plane scale, pause/resume, single scoring, translucent feedback, shields, full delivery report and replay, failure report, maths, 4 responsive layouts, reduced motion, edited science/escaped text, navigation isolation, no browser errors.');
}finally{await browser.close();}
