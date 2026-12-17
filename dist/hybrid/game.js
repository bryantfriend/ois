const $=id=>document.getElementById(id);
const names={N:'Knight',B:'Bishop',K:'King',Q:'Queen',R:'Rook',P:'Pawn',D:'Checker',C:'Crowned checker'};
const chess=p=>!!p&&!['D','C'].includes(p);
const square=i=>'abcdefgh'[i%8]+(8-(i>>3));
const coin=()=>crypto.getRandomValues(new Uint32Array(1))[0]%2;
let mixed=false;
const kind=p=>p?.toUpperCase();
const sideOf=p=>mixed?p===kind(p):chess(p);
const team=side=>mixed?"Mixed":side?"Chess":"Checkers";
let phase,players,first,turn,board,selected,chain,last,result,busy=false,historyList,positions,legal;
const white=side=>players[first]===side;
function arrange(){
 board=Array(64).fill('');
 for(let i=0;i<16;i++){
  board[white(true)?48+i:i]=(white(true)?'PPPPPPPPRNBQKBNR':'RNBQKBNRPPPPPPPP')[i];
  board[white(false)?48+i:i]='D';
 }
 if(mixed){
  board.splice(0,16,...'rnbqkbnrdddddddd');
  board.splice(48,16,...'DDDDDDDDRNBQKBNR');
 }
 turn=players[first];
 rights=[0,7,56,63].filter(i=>kind(board[i])==="R");
}
function reset(){
 phase=0;players=[true,false];first=0;selected=chain=null;last=[];result='';historyList=[];positions=[];
 arrange();render();
}
function offset(i,x,y){
 const a=i%8+x,b=(i>>3)+y;
 return a>=0&&a<8&&b>=0&&b<8?b*8+a:-1;
}
// A right belongs to an original rook square and is lost permanently on move or capture.
let rights;
function castleMoves(){
 const home=white(turn)?60:4;
 if(kind(board[home])!=='K'||sideOf(board[home])!==turn)return [];
 function threatened(at){
  const trial=board.slice();
  trial[home]='';
  trial[at]=board[home];
  return attacked(trial,turn,at);
 }
 const options=[];
 for(const dir of [-1,1]){
  const rook=home+(dir<0?-4:3),to=home+2*dir,via=home+dir;
  if(!rights.includes(rook)||kind(board[rook])!=='R'||sideOf(board[rook])!==turn)continue;
  if(board[via]||board[to]||(dir<0&&board[home-3]))continue;
  if(![home,via,to].some(threatened))options.push({from:home,to,take:null,rook,via});
 }
 return options;
}
function attacked(position,side,at){
 return candidates(position,!side,true).some(m=>m.take===at);
}
function inCheck(side,position=board){
 if(!mixed)return false;
 const king=position.indexOf(side?'K':'k');
 return king>=0&&attacked(position,side,king);
}
function protectsKing(move){
 const {from,to,take,rook,via}=move;
 if(kind(board[take])==='K')return false;
 const trial=board.slice();
 trial[from]='';
 if(take!==null)trial[take]='';
 trial[to]=board[from];
 if(rook!=null){trial[via]=board[rook];trial[rook]=''}
 return !inCheck(turn,trial);
}
function candidates(board,side,probe=false){
 const list=[],forward=white(side)?-1:1;
 board.forEach((token,i)=>{
  const p=kind(token);
  if(!p||sideOf(token)!==side||!probe&&chain!==null&&chain!==i)return;
  function add(to,take=board[to]?to:null){list.push({from:i,to,take})}
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
   const j=offset(i,x,y);
   if(j<0||!x&&!y||board[j]&&sideOf(board[j])===side)continue;
   if(p==='N'){if(Math.abs(x*y)===2)add(j);continue}
   if(Math.max(Math.abs(x),Math.abs(y))>1)continue;
   if(!chess(p)){
    if(!x||!y)continue;
    if(board[j]){
     const land=offset(j,x,y);
     if(land<0)add(j);
     else if(!board[land])add(land,j);
    }else if(y===forward||p==='C')add(j);
   }else if(p==='P'){
    if(y!==forward)continue;
    if(x&&board[j])add(j);
    if(!x&&!board[j]){
     add(j);
     if((i>>3)===(forward<0?6:1)&&!board[j+8*y])add(j+8*y);
    }
   }else if(p==='K')add(j);
   else if(p==='Q'||(x*y!==0)===(p==='B')){
    for(let k=j;k>=0;k=offset(k,x,y)){
     if(board[k]&&sideOf(board[k])===side)break;
     add(k);
     if(board[k])break;
    }
   }
  }
 });
 return list;
}
function moves(){
 const options=candidates(board,turn);
 if(chain===null)options.push(...castleMoves());
 // A jump is compulsory only if it keeps the moving king safe.
 const list=mixed?options.filter(protectsKing):options;
 const jumps=list.filter(m=>m.take!==null&&!chess(kind(board[m.from])));
 return (chain!==null||jumps.length)?jumps:list;
}
function record(){
 positions.push(JSON.stringify([board,turn,rights]));
}
function play({from,to,take,rook,via}){
 busy=true;
 if(chain===null)historyList.push({board:[...board],last,turn,rights});
 const token=board[from],p=kind(token),cell=$('board').children[from],sprite=cell.querySelector('g');
 const dx=(to%8-from%8)*100,dy=((to>>3)-(from>>3))*100;
 const jump=!chess(p)||p==='N',duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:jump?490:235;
 if(rook!=null){
  const tower=$('board').children[rook];
  tower.style.zIndex=1;
  tower.querySelector('svg').animate([{translate:'0'},{translate:((via-rook)*50)+'% -55%'},{translate:((via-rook)*100)+'% 0'}],{duration,fill:'forwards'});
 }
 cell.style.zIndex=2;
 const motion=document.createElementNS('http://www.w3.org/2000/svg','animateTransform');
 for(const [key,value] of Object.entries({attributeName:'transform',type:'translate',values:'0 0;'+dx/2+' '+(dy/2-(jump?60:0))+';'+dx+' '+dy,dur:duration+'ms',fill:'freeze',begin:'indefinite'}))motion.setAttribute(key,value);
 sprite.append(motion);motion.beginElement();
 if(jump)cell.querySelector('svg').animate([{scale:1},{scale:1.13},{scale:1}],duration);
 setTimeout(()=>{
  busy=false;
  const king=kind(board[take])==='K';
  if(take!==null)board[take]='';
  rights=rights.filter(i=>i!==from&&i!==take&&!(p==='K'&&(i>>3)===(from>>3)));
  if(rook!=null){board[via]=board[rook];board[rook]=''}
  board[from]='';
  const promote=(to>>3)===(white(turn)?0:7);
  const next=promote&&p==='P'?'Q':promote&&p==='D'?'C':p;
  board[to]=mixed&&!turn?next.toLowerCase():next;
  last=rook==null?[from,to]:[from,to,rook,via];
  if(!chess(p)&&take!==null&&!king&&next===p){
   chain=selected=to;
   if(moves().length)return render();
  }
  selected=chain=null;turn=!turn;record();
  if(king||!moves().length){
   const winner='Player '+(players.indexOf(!turn)+1)+' wins!';
   result=!mixed?winner:inCheck(turn)?'Checkmate! '+winner:'Stalemate — draw';
  }
  else if(positions.filter(v=>v===positions.at(-1)).length>=3)result='Draw by repetition';
  render();
 },duration);
}
function pick(i){
 if(phase!==2||busy||result)return;
 const move=legal.find(m=>m.from===selected&&m.to===i);
 if(move)return play(move);
 if(chain===null)selected=selected!==i&&legal.some(m=>m.from===i)?i:null;
 render();
}
const shuffleIcon='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6H6C11 6 13 18 18 18H22M19 15L22 18L19 21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H22M19 3L22 6L19 9"/></svg>';
function render(){
 legal=phase===2&&!result?moves():[];
 const checked=phase===2&&inCheck(turn);
 const danger=checked?board.indexOf(turn?'K':'k'):-1;
 $('board').innerHTML=board.map((p,i)=>{
  const target=legal.find(m=>m.from===selected&&m.to===i);
  const css=[i===danger?"check":"",(i%8+(i>>3))%2?'dark':'',selected===i?'active':'',last.includes(i)?'last':'',target?'move'+(target.take!==null?' capture':''):''].join(' ');
  return `<button class="${css}" aria-label="${square(i)} ${names[kind(p)]||''}" data-i="${i}">${i%8?'':'<span>'+(8-(i>>3))+'</span>'}${i<56?'':'<span class="file">'+square(i)[0]+'</span>'}${p?piece(kind(p),white(sideOf(p)),i):''}</button>`;
 }).join('');
 $('modes').hidden=phase!==0;
 $('classic').setAttribute('aria-pressed',String(!mixed));
 $('mixed').setAttribute('aria-pressed',String(mixed));
 $('players').hidden=phase===0;
 $('status').innerHTML=phase===0?'Choose a mode':phase<2?['Draw teams','Who goes first?'][phase]+'<b>STEP '+(phase+1)+' / 2</b>':result||'Player '+(players.indexOf(turn)+1)+'’s turn<b>'+(checked?'CHECK':'TURN '+positions.length)+'</b>';
 $('players').innerHTML=players.map((side,i)=>`<div class="row ${phase===2&&!result&&side===turn?'on':''}"><div class="badge">${phase?piece(mixed||side?'N':'D',phase===1||white(side),'p'+i):'?'}</div><div>Player ${i+1}<small>${phase?team(side):'Unassigned'}</small></div><em>${phase===2?white(side)?'WHITE':'BLACK':''}</em></div>`).join('');
 $('action').innerHTML=phase<2?shuffleIcon+(mixed||phase?'Draw first player':'Randomise teams'):result?'Play again':chain!==null?'Jump again':legal.some(m=>m.from===selected&&m.rook!=null)?'Move two squares to castle':selected!==null?'Choose a destination':legal[0]?.take!=null&&!chess(kind(board[legal[0].from]))?'Jump required':'Select a piece';
 $('action').disabled=phase===2&&!result;
 $('undo').disabled=!historyList.length;
 $('reset').disabled=!phase;
}
$('board').onclick=e=>{const c=e.target.closest('button');if(c)pick(+c.dataset.i)};
$('classic').onclick=()=>{mixed=false;reset()};
$('mixed').onclick=()=>{mixed=true;reset()};
$('action').onclick=()=>{
 if(result)return reset();
 if(mixed){first=coin();players[first]=true;players[1-first]=false;phase=1;arrange();record()}
 else if(!phase){if(coin())players.reverse()}
 else {first=coin();arrange();record()}
 phase++;render();
};
$('undo').onclick=()=>{
 if(busy||!historyList.length)return;
 if(chain===null)positions.pop();
 ({board,turn,last,rights}=historyList.pop());
 selected=chain=null;result='';render();
};
$('reset').onclick=()=>{if(!busy&&(!historyList.length||result||confirm('End this match and draw new teams?')))reset()};
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.onkeydown=e=>{if(e.key==='f')$('full').click()};
$('logo').innerHTML=piece('N',true,'logo');
window.render_game_to_text=()=>JSON.stringify({phase,mode:mixed?'mixed':'classic',players:phase?players.map(team):null,first:phase===2?first+1:null,turn:mixed?(turn?'White':'Black'):team(turn),encoding:mixed?'uppercase white, lowercase black, D checker, C crowned':'D and C are checkers',coordinates:'0=a8, right +1, down +8',board,selected,chain,legal,check:inCheck(turn),result,busy});
window.advanceTime=ms=>document.querySelectorAll('svg').forEach(s=>s.setCurrentTime(s.getCurrentTime()+ms/1000));
reset();
