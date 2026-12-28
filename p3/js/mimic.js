// Moves are ordered so that the move to the right beats its neighbour on the left.
const MOVES = ['Strike','Guard','Feint'];
const COUNTER = move => (move+1)%3;
const LEVELS = [
  {chance:.15, surge:0},
  {chance:.08, surge:4},
  {chance:0, surge:3}
];
function frequencies(){
  return {available:[0,0,0],chosen:[0,0,0]};
}
function emptyMemory(){
  return {counts:{'':frequencies()}, tail:'', favorite:null};
}
function mostLikely({available,chosen}){
  const scores=chosen.map((n,i)=>available[i] ? n/available[i] : 0);
  const high=Math.max(...scores);
  const choices=[0,1,2].filter(i=>scores[i]===high);
  return choices[Math.floor(Math.random()*choices.length)];
}
// Prediction only receives historical data. It never filters by the current hand.
function predict(memory,depth){
  const {counts,tail}=memory;
  let key=tail;
  while(key && !counts[key]) key=key.slice(1);
  const guess=mostLikely(counts[key]);
  const wild=Math.random()<LEVELS[depth].chance;
  return {guess, move:wild?Math.floor(Math.random()*3):COUNTER(guess),
    basis:key || (counts[''].chosen.some(Boolean)?'all':'new'), wild};
}
function teach(memory,move,options){
  // A forced play is omitted from both the counts and the choice history.
  if(options.size<2)return;
  const {counts,tail}=memory;
  for(let len=0;len<=tail.length;len++){
    const key=tail.slice(tail.length-len);
    const freq=counts[key] ??= frequencies();
    for(const option of options)freq.available[option]++;
    freq.chosen[move]++;
  }
  memory.tail=(tail+move).slice(-2);
  const all=counts[''].chosen;
  if(memory.favorite===null || all[memory.favorite]<Math.max(...all)) memory.favorite=all.indexOf(Math.max(...all));
}
