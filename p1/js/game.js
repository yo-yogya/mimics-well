// Basic first-draft combat loop without cards, powers, depths, or persistence.
(() => {
  const MAX_HP = 5;
  let state;

  const roundLabel = document.getElementById('roundLabel');
  const playerHpEl = document.getElementById('playerHp');
  const mimicHpEl = document.getElementById('mimicHp');
  const mimicSprite = document.getElementById('mimicSprite');
  const outcomeEl = document.getElementById('outcome');
  const detailEl = document.getElementById('detail');
  const lastRoundEl = document.getElementById('lastRound');
  const moveButtons = document.getElementById('moveButtons');
  const endControls = document.getElementById('endControls');
  const restartBtn = document.getElementById('restartBtn');

  function formatHearts(hp) {
    return '♥'.repeat(hp) + '♡'.repeat(MAX_HP - hp);
  }

  function resetGame() {
    state = {
      round: 1,
      playerHp: MAX_HP,
      mimicHp: MAX_HP,
      memory: createMemory(),
      over: false
    };
    mimicSprite.src = 'assets/neutral.png';
    outcomeEl.textContent = 'Choose your move';
    outcomeEl.className = '';
    detailEl.textContent = 'Strike beats Feint · Feint beats Guard · Guard beats Strike';
    lastRoundEl.textContent = '';
    moveButtons.classList.remove('hidden');
    endControls.classList.add('hidden');
    renderHud();
  }

  function renderHud() {
    roundLabel.textContent = 'Round ' + state.round;
    playerHpEl.textContent = formatHearts(state.playerHp);
    mimicHpEl.textContent = formatHearts(state.mimicHp);
  }

  function playRound(playerMove) {
    if (state.over) return;

    const mimicMove = pickMimicMove(state.memory);
    recordMove(state.memory, playerMove);

    let result;
    if (playerMove === mimicMove) {
      result = 'draw';
    } else if (beatMove(mimicMove) === playerMove) {
      result = 'hit';
      state.mimicHp -= 1;
    } else {
      result = 'hurt';
      state.playerHp -= 1;
    }

    lastRoundEl.textContent = `You played ${MOVES[playerMove]} · Mimic played ${MOVES[mimicMove]}`;

    if (result === 'hit') {
      mimicSprite.src = 'assets/hurt.png';
      outcomeEl.textContent = 'You hit the Mimic!';
      detailEl.textContent = `${MOVES[playerMove]} defeats ${MOVES[mimicMove]}.`;
    } else if (result === 'hurt') {
      mimicSprite.src = 'assets/laugh.png';
      outcomeEl.textContent = 'The Mimic hits you!';
      detailEl.textContent = `${MOVES[mimicMove]} defeats ${MOVES[playerMove]}.`;
    } else {
      mimicSprite.src = 'assets/neutral.png';
      outcomeEl.textContent = 'Draw!';
      detailEl.textContent = `Both chose ${MOVES[playerMove]}.`;
    }
    outcomeEl.className = result;

    mimicSprite.classList.remove('bump');
    void mimicSprite.offsetWidth;
    mimicSprite.classList.add('bump');

    if (state.playerHp <= 0 || state.mimicHp <= 0) {
      state.over = true;
      outcomeEl.textContent = state.mimicHp <= 0 ? 'You defeated the Mimic!' : 'You fell into the well...';
      outcomeEl.className = state.mimicHp <= 0 ? 'hit' : 'hurt';
      moveButtons.classList.add('hidden');
      endControls.classList.remove('hidden');
    } else {
      state.round += 1;
    }

    renderHud();
  }

  moveButtons.addEventListener('click', event => {
    const btn = event.target.closest('button[data-move]');
    if (!btn) return;
    playRound(Number(btn.dataset.move));
  });

  restartBtn.addEventListener('click', resetGame);

  resetGame();
})();
