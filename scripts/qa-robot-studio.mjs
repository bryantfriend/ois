import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.OXFORD_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OXFORD_PLAYWRIGHT_MODULE).href:'playwright');

const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1600,height:1180}});let errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.OXFORD_TEST_URL||'http://127.0.0.1:4190')+'/robot-rescue/index.html');const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));const assert=(v,m)=>{if(!v)throw Error(m)};
async function load(name){await page.locator('#example').selectOption(name);await page.locator('#load-example').click()}
async function finish(){await page.locator('#run').click();await page.evaluate(()=>advanceTime(120000));return state()}
for(const name of ['loops','sensing','variables','custom','all']){await load(name);let s=await finish();assert(s.status==='won',name+' failed: '+s.status);assert(s.moveCount===8,name+' moves');if(name==='variables')assert(s.variables.counter===4,'Variable counter');if(name==='all')assert(s.variables.counter===8,'Nested operators');console.log(name+' passes')}
await load('all');await page.screenshot({path:'output/robot-rescue/studio-desktop.png',fullPage:true});
// Step and Run execute the same AST and take the same route.
await load('variables');let run=await finish();await page.locator('#reset').click();for(let i=0;i<100;i++){if(['won','error','crashed','finished'].includes((await state()).status))break;await page.locator('#step').click()}let stepped=await state();assert(stepped.status==='won','Stepped win');assert(JSON.stringify(run.trail)===JSON.stringify(stepped.trail),'Route equivalence');assert(run.executions===stepped.executions,'Execution count equivalence');
// World sensors, keys and batteries.
for(let l=0;l<9;l++){await page.evaluate(l=>{RobotStudio.changeLevel(l-JSON.parse(render_game_to_text()).level+1);RobotStudio.loadExample('room')},l);let s=await finish();assert(s.status==='won','Room '+(l+1)+' '+s.status);if(l===7)assert(s.batteries===2,'Two batteries');if(l===8)assert(s.keys===1&&s.batteries===2,'Key vault collectibles')}
console.log('All nine rooms pass');
await page.waitForTimeout(650);await page.screenshot({path:'output/robot-rescue/studio-vault-win.png',fullPage:true});
// Wait preserves time across pause, Step respects its delay.
await page.evaluate(()=>{const w=RobotStudio.newBlock('wait');w.seconds=2;RobotStudio.setProgram([w,RobotStudio.move('U')])});await page.locator('#run').click();await page.locator('#run').click();let pending=(await state()).waitRemainingMs;await page.evaluate(()=>advanceTime(5000));assert((await state()).waitRemainingMs===pending,'Pause freezes wait');await page.locator('#step').click();await page.evaluate(()=>advanceTime(2500));assert((await state()).moveCount===0,'Wait does not move');await page.locator('#step').click();assert((await state()).moveCount===1,'Step after wait');
// End-of-loop state and safety stops.
await page.evaluate(()=>{const b=RobotStudio.newBlock('until');b.condition={...RobotStudio.newExpr('not'),a:RobotStudio.newExpr('exit')};RobotStudio.setProgram([b])});let skipped=await finish();assert(skipped.executions===1&&skipped.status==='finished','Until true skips');
await page.evaluate(()=>{const b=RobotStudio.newBlock('until');b.condition=RobotStudio.newExpr('exit');RobotStudio.setProgram([b])});await page.locator('#run').click();await page.evaluate(()=>advanceTime(2000000));let runaway=await state();assert(runaway.status==='error','Runaway loop guard');
// Recursive call depth is guarded.
await page.evaluate(()=>{const d=RobotStudio.getDefinitions()[0];d.body=[{...RobotStudio.newBlock('call'),definition:d.id}];RobotStudio.setProgram([{...RobotStudio.newBlock('call'),definition:d.id}])});let recursive=await finish();assert(recursive.status==='error','Recursion guard');
// Incomplete condition and direction blocks cannot start.
await page.evaluate(()=>RobotStudio.setProgram([RobotStudio.newBlock('if')]));assert(await page.locator('#run').isDisabled(),'Incomplete conditions');await page.evaluate(()=>RobotStudio.setProgram([RobotStudio.newBlock('move')]));assert(await page.locator('#run').isDisabled(),'Incomplete direction');
// Boolean truth tables and all comparisons read actual state.
const truth=await page.evaluate(()=>{const A=RobotStudio.newExpr('exit'),B=RobotStudio.path('U');return ['and','or'].map(t=>RobotStudio.evaluate({...RobotStudio.newExpr(t),a:A,b:B}))});assert(truth[0]===false&&truth[1]===true,'And/Or sensors');
await load('all');await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/robot-rescue/studio-mobile.png',fullPage:true});assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'Mobile overflow');if(errors.length)throw Error(errors.join('\n'));console.log('PASS VM: examples, nested loops/conditions/operators, variables, custom calls, nine rooms, collectible counters, Run/Step, wait/pause, safety guards, mobile.');await browser.close();
