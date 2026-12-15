import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.OXFORD_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OXFORD_PLAYWRIGHT_MODULE).href:'playwright');

const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.OXFORD_TEST_URL||'http://127.0.0.1:4187')+'/?game=math-1-blocks');await page.click('#start-game');
await page.click('[data-mode-action="pr-bb-height"][data-value="3"]');const initial=await page.evaluate(()=>({...game.session.bb,board:[...game.session.board]}));
const svg=page.locator('[data-bb-scene=build]');const rect=await svg.boundingBox();let x=rect.x+rect.width*.12,y=rect.y+rect.height*.2;
await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+115,y+35,{steps:16});await page.mouse.up();
assert.ok(Math.abs(await page.evaluate(()=>game.session.bb.yaw)-initial.yaw)>1);assert.ok(await page.evaluate(()=>game.session.bb.pitch)>.62);assert.deepEqual(await page.evaluate(()=>game.session.board),initial.board);assert.equal(await page.evaluate(()=>game.session.bb.cell),initial.cell);
const after=await page.locator('[data-bb-scene=build]').innerHTML();await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-90,y-150,{steps:10});await page.mouse.up();assert.notEqual(await svg.innerHTML(),after);assert.ok(await page.evaluate(()=>game.session.bb.pitch)>=.24);
await page.screenshot({path:'output/block-builder/orbit.png',fullPage:true});
await page.click('[data-mode-action="pr-bb-reset"]');assert.equal(await page.evaluate(()=>game.session.bb.yaw),Math.PI/4);assert.equal(await page.evaluate(()=>game.session.bb.pitch),.62);
// Dragging a solid square must not orbit the camera.
const polygon=page.locator('[data-bb-cell="8"] polygon').first();const pt=await polygon.evaluate(el=>{const pts=el.points;let x=0,y=0;for(let i=0;i<pts.length;i++){x+=pts[i].x/pts.length;y+=pts[i].y/pts.length;}const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};});await page.mouse.move(pt.x,pt.y);await page.mouse.down();await page.mouse.move(pt.x+25,pt.y+10,{steps:4});await page.mouse.up();assert.equal(await page.evaluate(()=>game.session.bb.yaw),Math.PI/4);
// Real touch-pointer events use the same captured-pointer path.
await page.setViewportSize({width:390,height:844});await svg.scrollIntoViewIfNeeded();const box=await svg.boundingBox();const start={x:box.x+10,y:box.y+10};const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+70,y:start.y+20}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(await page.evaluate(()=>game.session.bb.yaw)>Math.PI/4);await page.screenshot({path:'output/block-builder/orbit-mobile.png',fullPage:true});assert.deepEqual(errors,[]);await fs.writeFile('output/block-builder/orbit-state.json',await page.evaluate(()=>render_game_to_text()));await browser.close();console.log('PASS smooth mouse/touch orbit, tilt clamps, geometry updates, stable heights/selection, board drag exclusion, reset; no page errors.');
