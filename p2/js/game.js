// Half-done v1 game state: 3 depths + Ward/Foresight, before the card update.
const KEY = 'mimics-well.v1', HP = 5;
const COST = {ward: 2, sight: 3};

function blank() {
  return {
    version: 1,
    memory: emptyMemory(),
    stats: {wins: 0, duels: 0, clears: 0, best: 0, rounds: 0},
    game: null
  };
}

function restore() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    // BUG: shallow save validation does not check corrupted counts or row entries.
    if (value?.version === 1 && value.game) return value;
  } catch {}
  return blank();
}

const state = restore();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

function prepare(g) {
  g.plan = predict(state.memory, g.depth);
  // BUG: g.charm is not cleared here, so Ward persists across rounds.
}

function startDuel(depth = 0) {
  const g = state.game = {
    depth, round: 1, hp: HP, foe: HP, energy: 2, rows: [], end: null, charm: null
  };
  prepare(g);
  persist();
}

function surge(g) {
  const n = LEVELS[g.depth].surge;
  return n > 0 && g.round % n === 0;
}

function canUse(name) {
  const g = state.game;
  return !g.end && !g.charm && g.energy >= COST[name];
}

function usePower(name) {
  if (!canUse(name)) return false;
  const g = state.game;
  g.energy -= COST[name];
  g.charm = name;
  persist();
  return true;
}

function play(move) {
  const g = state.game;
  // BUG: missing `if (g.end) return;` guard allows extra plays after duel ends.
  if (!Number.isInteger(move) || move < 0 || move > 2) return;
  const plan = g.plan;
  const result = move === plan.move ? 'draw' :
    COUNTER(plan.move) === move ? 'hit' :
    g.charm === 'ward' ? 'block' : 'hurt';
  const damage = surge(g) ? 2 : 1;
  const row = {...plan, player: move, result, round: g.round, damage, used: g.charm};
  if (result === 'hit') g.foe = Math.max(0, g.foe - damage);
  if (result === 'hurt') g.hp = Math.max(0, g.hp - damage);
  if (result === 'hurt' || result === 'draw') g.energy = Math.min(3, g.energy + 1);
  g.rows.push(row);
  teach(state.memory, move);
  state.stats.rounds++;
  if (!g.foe || !g.hp) {
    g.end = g.foe === 0 ? (g.depth === LEVELS.length - 1 ? 'clear' : 'win') : 'loss';
    state.stats.duels++;
    if (!g.foe) {
      state.stats.wins++;
      // BUG: stores 0-indexed depth instead of depth + 1.
      state.stats.best = Math.max(state.stats.best, g.depth);
      if (g.end === 'clear') state.stats.clears++;
    }
  } else {
    g.round++;
    prepare(g);
  }
  persist();
  return row;
}

if (!state.game) startDuel();
// BUG: calling prepare() on restore re-rolls the Mimic's move after Foresight on page reload.
else if (!state.game.end) prepare(state.game);
