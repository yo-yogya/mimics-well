// Run the browser scripts together, with a fresh storage area per test.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const scripts = ['mimic', 'game']
  .map(file => readFileSync(join(__dirname, '..', 'js', file + '.js'), 'utf8'))
  .join('\n');

function load(storage = new Map()) {
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  };
  return runInNewContext(scripts + '\n({ state, play, startDuel, usePower, predict, teach, surge, deal, powerCost })', {localStorage});
}

// Script the opponent to exercise a particular outcome with a real card.
function resolve(duel, outcome) {
  const g = duel.state.game;
  const card = g.hand[0];
  g.plan.move = (card.move + {draw:0,hit:2,hurt:1}[outcome]) % 3;
  return duel.play(card);
}

test('each move beats one opponent move and loses to the other', () => {
  const {state, startDuel, play} = load();
  for (let enemy = 0; enemy < 3; enemy++) {
    for (let player = 0; player < 3; player++) {
      startDuel();
      state.game.plan.move = enemy;
      const row = play(state.game.hand.find(card => card.move === player));
      const expected = ['draw', 'hit', 'hurt'][(player - enemy + 3) % 3];
      assert.equal(row.result, expected);
      assert.equal(state.game.hp, expected === 'hurt' ? 4 : 5);
      assert.equal(state.game.foe, expected === 'hit' ? 4 : 5);
      assert.equal(state.game.energy, expected === 'hit' ? 2 : 3);
    }
  }
});

test('Foresight spends Focus once and keeps the same plan across reload', () => {
  const storage = new Map();
  const duel = load(storage);
  const g = duel.state.game;
  assert.equal(duel.usePower('sight'), false);
  for (let i = 0; i < 2; i++) resolve(duel, 'draw');
  assert.equal(g.energy, 3);
  const plan = g.plan;
  assert.equal(duel.usePower('sight'), true);
  assert.equal(g.plan, plan);
  const restored = load(storage);
  assert.equal(restored.state.game.energy, 0);
  assert.equal(restored.state.game.charm, 'sight');
  assert.equal(restored.usePower('ward'), false);
  const row = restored.play(restored.state.game.hand[0]);
  assert.equal(row.move, plan.move);
  assert.equal(row.used, 'sight');
  assert.equal(restored.state.game.charm, null);
});

test('Ward blocks a double hit for just one round', () => {
  const duel = load();
  const {state, startDuel, usePower, surge} = duel;
  startDuel(1);
  const g = state.game;
  for (let i = 0; i < 3; i++) resolve(duel, 'draw');
  assert.equal(surge(g), true);
  const cost = duel.powerCost('ward');
  assert.equal(usePower('ward'), true);
  assert.equal(resolve(duel, 'hurt').result, 'block');
  assert.equal(g.hp, 5);
  assert.equal(g.energy, 3 - cost);
  assert.equal(resolve(duel, 'hurt').result, 'hurt');
  assert.equal(g.hp, 4);
});

test('Mimic uses the longest matching pattern and remembers between duels', () => {
  const {state, teach, predict, startDuel} = load();
  for (const move of [0, 1, 2, 0, 1]) teach(state.memory, move, new Set([0,1,2]));
  startDuel(2);
  assert.equal(state.game.plan.basis, '01');
  assert.equal(state.game.plan.guess, 2);
  assert.equal(state.game.plan.move, 0);
  teach(state.memory, 0, new Set([0,1,2]));
  assert.equal(predict(state.memory, 2).basis, '0');
});

test('a clear is recorded once, and a new loss keeps previous stats', () => {
  const storage = new Map();
  const duel = load(storage);
  const {state, startDuel, play} = duel;
  for (const depth of [0, 1, 2]) {
    startDuel(depth);
    const g = state.game;
    for (let i = 0; i < 5 && !g.end; i++) resolve(duel, 'hit');
    assert.equal(g.end, depth === 2 ? 'clear' : 'win');
    assert.equal(g.rows.length, depth === 0 ? 5 : 4);
    assert.equal(play(g.hand[0]), undefined);
  }
  assert.equal(load(storage).state.game.end, 'clear');
  startDuel();
  for (let i = 0; i < 5; i++) resolve(duel, 'hurt');
  assert.equal(state.game.end, 'loss');
  assert.deepEqual({...state.stats}, {wins:3, duels:4, clears:1, best:3, rounds:18});
});

test('invalid saves and invalid inputs do not break the next round', () => {
  const storage = new Map();
  const initial = load(storage);
  initial.state.game.rows = null;
  storage.set('mimics-well.v1', JSON.stringify(initial.state));
  const {state, play} = load(storage);
  for (const invalid of [-1, '0', null, 3]) assert.equal(play(invalid), undefined);
  assert.equal(resolve({state, play}, 'draw').result, 'draw');
  assert.equal(state.game.rows.length, 1);
});

test('dialogue rolls once per round, including draws and set changes', () => {
  const {state, play} = load();
  const eligible = [];
  for (let round = 1; round <= 11; round++) {
    const g = state.game;
    const card = g.hand[0];
    g.plan.move = card.move;
    play(card, () => { eligible.push(round); return 'verse'; });
  }
  assert.deepEqual(eligible, [1,2,3,4,5,6,7,8,9,10,11]);
});

test('every shuffled deal contains all three moves and five distinct slots', () => {
  const {deal} = load();
  for (let i = 0; i < 1000; i++) {
    const cards = deal();
    assert.equal(cards.length, 5);
    assert.equal(new Set(cards.map(c => c.move)).size, 3);
    cards.forEach((card, slot) => assert.equal(card.slot, slot));
  }
});

test('draws spend exactly one card and deal again every fifth round', () => {
  const storage = new Map();
  const duel = load(storage);
  const g = duel.state.game;
  const first = g.hand[0];
  for (let i = 1; i <= 12; i++) {
    const card = g.hand[0];
    assert.equal(duel.play({...card}), undefined);
    resolve(duel, 'draw');
    assert.equal(duel.play(card), undefined);
    assert.equal(duel.play(first), undefined);
    assert.equal(g.hand.length, 5 - i % 5);
    assert.equal(g.round, i + 1);
    assert.deepEqual(JSON.stringify(load(storage).state), JSON.stringify(duel.state));
  }
  const old = g.hand[0];
  duel.startDuel();
  assert.equal(duel.state.game.hand.length, 5);
  assert.equal(duel.play(old), undefined);
});

test('count options once each and ignore forced plays, even with duplicate cards', () => {
  const duel = load();
  const {game:g, memory} = duel.state;
  g.hand = [2,1,0,0,0].map((move,slot) => ({move,slot}));
  resolve(duel, 'draw');
  resolve(duel, 'draw');
  assert.deepEqual([...memory.counts[''].available], [2,2,1]);
  assert.deepEqual([...memory.counts[''].chosen], [0,1,1]);
  assert.deepEqual([...memory.counts['2'].available], [1,1,0]);
  assert.deepEqual([...memory.counts['2'].chosen], [0,1,0]);
  const before = JSON.stringify(memory);
  assert.equal(duel.powerCost('ward'), 1);
  assert.equal(duel.usePower('ward'), true);
  assert.equal(g.energy, 2);
  for (let i = 0; i < 3; i++) resolve(duel, 'draw');
  assert.equal(JSON.stringify(memory), before);
  assert.equal(duel.powerCost('ward'), 2);
});

test('the best ratio wins over higher raw counts regardless of the hand', () => {
  const {state, predict} = load();
  state.memory.tail = '12';
  for (const key of ['', '2', '12']) {
    state.memory.counts[key] = {available:[10,2,9], chosen:[5,2,3]};
    state.game.hand = [{slot:0,move:2}];
    const plan = predict(state.memory, 2);
    assert.equal(plan.basis, key || 'all');
    assert.equal(plan.guess, 1);
    assert.equal(plan.move, 2);
  }
});

test('an old save or malformed hand starts a fresh duel', () => {
  for (const patch of [s => s.version = 1, s => s.memory.counts[''] = [1,2,3],
      s => s.game.hand.pop(), s => s.game.hand[0].slot = 1]) {
    const storage = new Map();
    const {state} = load(storage);
    state.stats.wins = 9;
    patch(state);
    storage.set('mimics-well.v1', JSON.stringify(state));
    const fresh = load(storage).state;
    assert.equal(fresh.stats.wins, 0);
    assert.equal(fresh.game.hand.length, 5);
  }
});

test('Swap replaces only the selected card without spending a turn or changing the prediction', () => {
  const storage = new Map();
  const duel = load(storage);
  const {game:g, memory} = duel.state;
  const plan = g.plan;
  const before = JSON.stringify(memory);
  const cards = [...g.hand];
  const card = cards.find(c => cards.filter(other => other.move === c.move).length === 1);
  assert.equal(duel.usePower('swap'), false);
  assert.equal(duel.usePower('swap', {...card}), false);
  assert.equal(g.energy, 2);
  assert.equal(duel.usePower('swap', card), true);
  assert.equal(g.energy, 1);
  assert.equal(g.round, 1);
  assert.equal(g.plan, plan);
  assert.equal(JSON.stringify(memory), before);
  assert.equal(g.hand.length, 5);
  const replacement = g.hand[card.slot];
  assert.notEqual(replacement.move, card.move);
  assert.equal(replacement.slot, card.slot);
  for (const c of cards) if (c !== card) assert.equal(g.hand[c.slot], c);
  assert.equal(duel.play(card), undefined);
  assert.equal(duel.usePower('swap', replacement), false);
  assert.equal(JSON.stringify(load(storage).state), JSON.stringify(duel.state));
  assert.equal(duel.play(replacement).used, 'swap');
  assert.equal(memory.counts[''].available[card.move], 0);
  assert.equal(JSON.stringify(load(storage).state), JSON.stringify(duel.state));
});

test('swapping the final card still ends the set in five plays and skips forced learning', () => {
  const duel = load();
  const g = duel.state.game;
  for (let i = 0; i < 4; i++) resolve(duel, 'draw');
  const memory = JSON.stringify(duel.state.memory);
  const last = g.hand[0];
  g.energy = 0;
  assert.equal(duel.usePower('swap', last), false);
  g.energy = 1;
  assert.equal(duel.usePower('swap', last), true);
  assert.equal(g.energy, 0);
  assert.equal(g.hand.length, 1);
  assert.equal(duel.play(last), undefined);
  resolve(duel, 'draw');
  assert.equal(JSON.stringify(duel.state.memory), memory);
  assert.equal(g.round, 6);
  assert.equal(g.hand.length, 5);
  assert.equal(g.charm, null);
});
