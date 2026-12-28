// Pre-card Mimic memory: stores flat [Strike, Guard, Feint] counts per context suffix.
const MOVES = ['Strike', 'Guard', 'Feint'];
const COUNTER = move => (move + 1) % 3;
const LEVELS = [
  {chance: .15, surge: 0},
  {chance: .08, surge: 4},
  {chance: 0, surge: 3}
];

function emptyMemory() {
  return {counts: {'': [0, 0, 0]}, tail: '', favorite: null};
}

function mostLikely(counts) {
  const high = Math.max(...counts);
  const choices = [0, 1, 2].filter(i => counts[i] === high);
  return choices[Math.floor(Math.random() * choices.length)];
}

function predict(memory, depth) {
  const {counts, tail} = memory;
  let key = tail;
  while (key && !counts[key]) key = key.slice(1);
  const guess = mostLikely(counts[key]);
  const wild = Math.random() < LEVELS[depth].chance;
  return {
    guess,
    move: wild ? Math.floor(Math.random() * 3) : COUNTER(guess),
    basis: key || (counts[''].some(Boolean) ? 'all' : 'new'),
    wild
  };
}

function teach(memory, move) {
  const {counts, tail} = memory;
  for (let len = 0; len <= tail.length; len++) {
    const key = tail.slice(tail.length - len);
    counts[key] ??= [0, 0, 0];
    counts[key][move]++;
  }
  memory.tail = (tail + move).slice(-2);
  const all = counts[''];
  if (memory.favorite === null || all[memory.favorite] < Math.max(...all)) {
    memory.favorite = all.indexOf(Math.max(...all));
  }
}
