// First-draft Mimic AI: tracks overall player move counts only.
const MOVES = ['Strike', 'Guard', 'Feint'];

function beatMove(move) {
  return (move + 1) % 3;
}

function createMemory() {
  return [0, 0, 0];
}

function pickMimicMove(counts) {
  const total = counts[0] + counts[1] + counts[2];
  // First round or 20% random guess so the Mimic isn't completely static.
  if (total === 0 || Math.random() < 0.2) {
    return Math.floor(Math.random() * 3);
  }
  const top = Math.max(...counts);
  const candidates = [0, 1, 2].filter(i => counts[i] === top);
  const predicted = candidates[Math.floor(Math.random() * candidates.length)];
  return beatMove(predicted);
}

function recordMove(counts, move) {
  counts[move] += 1;
}
