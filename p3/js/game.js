// The only path that selects an opponent move is prepare(), before input opens.
const KEY='mimics-well.v1', HP=5, SET_SIZE=5;
const COST={ward:2,sight:3,swap:1};
function blank(){
  return {version:2,memory:emptyMemory(),stats:{wins:0,duels:0,clears:0,best:0,rounds:0},
    sound:true, quiet:false, game:null};
}
let saved=true;
const validMove = move => Number.isInteger(move) && move>=0 && move<MOVES.length;
function deal(){
  const moves=MOVES.map((_,i)=>i);
  while(moves.length<SET_SIZE)moves.push(Math.floor(Math.random()*MOVES.length));
  for(let i=moves.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [moves[i],moves[j]]=[moves[j],moves[i]];
  }
  return moves.map((move,slot)=>({move,slot}));
}
const setRound=g=>(g.round-1)%SET_SIZE+1;
const optionsFor=g=>new Set(g.hand.map(card=>card.move));

function validHand(g){
  if(!Array.isArray(g.hand) || !Array.isArray(g.rows))return false;
  const spent=setRound(g)-1+(g.end?1:0);
  if(g.hand.length!==SET_SIZE-spent || g.rows.length!==g.round-1+(g.end?1:0))return false;
  // Verify the original deal even if a swap removed the only copy of a move.
  const cards=g.hand.concat(g.rows.slice(g.rows.length-spent).map(row=>({slot:row.slot,move:row.player,original:row.original})));
  return cards.every(c=>validMove(c?.move) && validMove(c.original ?? c.move) &&
    Number.isInteger(c.slot) && c.slot>=0 && c.slot<SET_SIZE) &&
    new Set(cards.map(c=>c.slot)).size===SET_SIZE && new Set(cards.map(c=>c.original ?? c.move)).size===MOVES.length;
}
function validSave(value){
  const g=value?.game, memory=value?.memory;
  const validPlan=p=>validMove(p?.guess) && validMove(p.move) && typeof p.basis==='string';
  const isCount=n=>Number.isSafeInteger(n) && n>=0;
  const validCounts=a=>Array.isArray(a) && a.length===MOVES.length && a.every(isCount);
  return value?.version===2 && isCount(g?.depth) && g.depth<LEVELS.length &&
    validPlan(g.plan) && isCount(g.round) && g.round>0 && validHand(g) && isCount(g.hp) && isCount(g.foe) && isCount(g.energy) &&
    Array.isArray(g.rows) && g.rows.every(row=>validPlan(row) && validMove(row.player) &&
      isCount(row.round) && [1,2].includes(row.damage) && ['hit','hurt','draw','block'].includes(row.result)) &&
    typeof memory?.tail==='string' && /^[012]{0,2}$/.test(memory.tail) && memory.counts?.[''] &&
    Object.values(memory.counts).every(f=>validCounts(f?.available) && validCounts(f.chosen) &&
      f.chosen.every((n,i)=>n<=f.available[i])) &&
    Object.keys(blank().stats).every(key=>isCount(value.stats?.[key]));
}
function restore(){
  try {
    const value=JSON.parse(localStorage.getItem(KEY));
    if(validSave(value))return value;
  } catch {saved=false}
  return blank();
}
const state=restore();
function persist(){
  try { localStorage.setItem(KEY,JSON.stringify(state)); saved=true; }
  catch {saved=false}
}
function prepare(g){
  g.plan=predict(state.memory,g.depth);
  g.charm=null;
}
function startDuel(depth=0){
  const g=state.game={depth,round:1,hand:deal(),hp:HP,foe:HP,energy:2,rows:[],end:null,phrase:'',charm:null};
  prepare(g);
  persist();
}
function surge(g){
  const n=LEVELS[g.depth].surge;
  return n>0 && g.round%n===0;
}
function powerCost(name){
  return name==='ward' && optionsFor(state.game).size===1 ? 1 : COST[name];
}
function canUse(name){
  const g=state.game;
  return !g.end && !g.charm && g.energy>=powerCost(name);
}
function usePower(name,card){
  if(!canUse(name))return false;
  const g=state.game;
  if(name==='swap'){
    const index=g.hand.indexOf(card);
    if(index<0)return false;
    const move=(card.move+1+Math.floor(Math.random()*2))%MOVES.length;
    g.hand[index]={slot:card.slot,move,original:card.original ?? card.move};
  }
  g.energy-=powerCost(name);
  g.charm=name;
  persist();
  return true;
}
function play(card,choosePhrase){
  const g=state.game;
  if(g.end || !g.hand.includes(card))return;
  const options=optionsFor(g);
  const {move,slot}=card;
  g.hand.splice(g.hand.indexOf(card),1);
  const plan=g.plan;
  const result=move===plan.move?'draw':COUNTER(plan.move)===move?'hit':g.charm==='ward'?'block':'hurt';
  const damage=surge(g)?2:1;
  const row={...plan,slot,player:move,result,round:g.round,damage,used:g.charm};
  if(card.original!==undefined)row.original=card.original;
  if(result==='hit')g.foe=Math.max(0,g.foe-damage);
  if(result==='hurt')g.hp=Math.max(0,g.hp-damage);
  if(result==='hurt'||result==='draw')g.energy=Math.min(3,g.energy+1);
  g.rows.push(row);
  g.phrase=choosePhrase?.() || '';
  teach(state.memory,move,options);
  state.stats.rounds++;
  if(!g.foe || !g.hp){
    g.end=g.foe===0?(g.depth===LEVELS.length-1?'clear':'win'):'loss';
    state.stats.duels++;
    if(!g.foe){
      state.stats.wins++;
      state.stats.best=Math.max(state.stats.best,g.depth+1);
      if(g.end==='clear')state.stats.clears++;
    }
  }else{
    g.round++;
    if(!g.hand.length)g.hand=deal();
    prepare(g);
  }
  persist();
  return row;
}
if(!state.game)startDuel();
