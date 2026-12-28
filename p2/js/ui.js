// Half-done UI controller: direct 3-move buttons, Ward/Foresight, partial modals.
// Missing: card hand/Swap, audio SFX, Depth stats modal, Review button, backdrop close, mobile polish.
(() => {
  const moveIcons = ['sword', 'shield', 'feather'];
  const modal = $('modal');
  const powers = Object.keys(COST);
  const outcomes = {hit: 'You hit', hurt: 'Mimic hits', draw: 'Draw', block: 'Blocked'};
  const endings = {win: 'Depth cleared!', clear: 'The well is yours!', loss: 'Defeat'};

  const draftLines = [
    'You fall into a pattern...',
    'The water remembers.'
  ];

  function meter(id, sprite, total, value, empty, name) {
    const bar = $(id);
    if (!bar.childElementCount) {
      bar.setAttribute('role', 'img');
      for (let i = 0; i < total; i++) bar.append(icon(sprite));
    }
    bar.setAttribute('aria-label', `${name} ${value} of ${total}`);
    [...bar.children].forEach((el, i) => el.classList.toggle(empty, i >= value));
  }

  function showMove(id, move, reveal = false) {
    const box = $(id);
    box.classList.toggle('reveal', reveal);
    box.replaceChildren();
    if (move !== undefined) box.append(icon(moveIcons[move]), MOVES[move]);
  }

  function report(headline, detail, outcome = '') {
    $('result').textContent = headline;
    $('result').dataset.outcome = outcome;
    $('thought').textContent = detail;
  }

  function describe(row) {
    if (row.wild) return 'The Mimic chose at random.';
    if (row.basis === 'new') return 'The Mimic guessed ' + MOVES[row.guess] + '.';
    if (row.basis === 'all') return 'The Mimic expected ' + MOVES[row.guess] + '.';
    const pattern = [...row.basis].map(i => MOVES[i]).join(' → ');
    return `After ${pattern}, it expected ${MOVES[row.guess]}.`;
  }

  function buildMoveButtons() {
    const box = $('moves');
    box.replaceChildren();
    MOVES.forEach((name, move) => {
      const beats = MOVES.find((_, i) => COUNTER(i) === move);
      const button = document.createElement('button');
      button.className = 'move ' + name.toLowerCase();
      button.innerHTML = `<kbd>${move + 1}</kbd><i></i><b>${name}</b><small>Beats ${beats}</small>`;
      button.querySelector('i').append(icon(moveIcons[move]));
      button.onclick = () => choose(move);
      box.append(button);
    });
  }

  function render() {
    const g = state.game, last = g.rows.at(-1);
    const ended = !!g.end;
    const reveal = !ended && g.charm === 'sight';
    $('floor').textContent = `Depth ${g.depth + 1}/${LEVELS.length}`;
    $('round').textContent = `Round ${g.round}`;
    $('surge').hidden = ended || !surge(g);
    meter('hp', 'heart', HP, g.hp, 'empty', 'Your health');
    meter('foe', 'heart', HP, g.foe, 'empty', 'Mimic health');
    meter('charge', 'gem', 3, g.energy, 'spent', 'Focus');
    showMove('playerMove', reveal ? undefined : last?.player);
    showMove('enemyMove', reveal ? g.plan.move : last?.move, reveal);
    $('moves').hidden = $('powers').hidden = ended;
    $('finish').hidden = !ended;

    for (const name of powers) {
      $(name).setAttribute('aria-disabled', !canUse(name));
      $(name).setAttribute('aria-pressed', g.charm === name);
    }

    if (ended) {
      $('next').textContent = g.end === 'win' ? 'Descend to Depth ' + (g.depth + 2) : 'Start a new run';
      const detail = g.end === 'clear' ? 'You conquered all three depths.' :
        g.end === 'win' ? 'You’ll start the next duel at full health.' : 'Your run ended at Depth ' + (g.depth + 1) + '.';
      report(endings[g.end], detail, last?.result || '');
      const line = draftLines[g.foe ? 0 : 1];
      $('bubble').hidden = false;
      $('bubble').textContent = line;
    } else if (reveal) {
      report('Foresight', 'The Mimic will play ' + MOVES[g.plan.move] + '.', 'block');
    } else if (g.charm === 'ward') {
      report('Ward active', 'You’re protected this round.', 'block');
    } else if (last) {
      const {result, damage} = last;
      const message = {
        hit: `You dealt ${damage} damage`, hurt: `You took ${damage} damage`,
        draw: 'Draw', block: 'Ward blocked the hit'
      };
      report(message[result], describe(last), result);
    } else {
      report('Choose your move', 'Beat the Mimic across three depths.');
    }
  }

  function choose(move) {
    const row = play(move);
    if (!row) return;
    $('bubble').hidden = true;
    if (stage) react(row.result);
    render();
  }

  for (const name of powers) {
    $(name).onclick = () => {
      if (!active || state.game.end || state.game.charm) return;
      if (!usePower(name)) {
        report('Need ' + COST[name] + ' Focus', 'Gain 1 Focus on a draw or when hit.');
        return;
      }
      render();
    };
  }

  $('next').onclick = () => {
    const g = state.game;
    if (!g.end) return;
    startDuel(g.end === 'win' ? g.depth + 1 : 0);
    face = 'neutral';
    $('bubble').hidden = true;
    render();
  };

  function openPanel(title, html) {
    $('heading').textContent = title;
    $('content').innerHTML = html;
    modal.showModal();
  }

  $('close').onclick = () => modal.close();
  // BUG: clicking modal backdrop outside dialog box is not handled yet.

  // TODO: wire #depth click to show descent table & overall stats.
  // TODO: wire #review button in #finish to open duel history.

  $('help').onclick = () => {
    openPanel('How to play (WIP)', `
      <p>Empty the Mimic’s five hearts across three depths.</p>
      <p><strong>Strike</strong> beats Feint · <strong>Feint</strong> beats Guard · <strong>Guard</strong> beats Strike</p>
      <p><kbd>Q</kbd> <strong>Ward</strong> (2 Focus): block damage.<br>
         <kbd>E</kbd> <strong>Foresight</strong> (3 Focus): reveal the Mimic’s move.</p>
      <p><em>Note: Card hand, Swap, audio, and stats screen are still in progress.</em></p>`);
  };

  $('journal').onclick = () => {
    const rows = state.game.rows.slice().reverse().map(row => {
      const guess = row.wild ? 'Random' : MOVES[row.guess];
      return `<tr><td>${row.round}</td><td>${MOVES[row.player]}</td><td>${guess}</td><td>${MOVES[row.move]}</td><td class="${row.result}">${outcomes[row.result]}</td></tr>`;
    }).join('');
    openPanel('Duel history', rows ? `
      <table><thead><tr><th>#</th><th>You</th><th>Guess</th><th>Mimic</th><th>Result</th></tr></thead>
      <tbody>${rows}</tbody></table>` :
      '<p>No rounds played yet.</p>');
  };

  document.addEventListener('keydown', event => {
    if (event.repeat || modal.open) return;
    const key = event.key.toLowerCase();
    if (!active) {
      if (key === 'enter') $('start').click();
      return;
    }
    // BUG: 1/2/3 still trigger moves even after state.game.end is set.
    if (['1', '2', '3'].includes(key)) {
      choose(Number(key) - 1);
      return;
    }
    const target = {q: $('ward'), e: $('sight'), h: $('journal'), '?': $('help')}[key];
    if (target) target.click();
  });

  buildMoveButtons();
  const initial = state.game;
  $('floor').textContent = `Depth ${initial.depth + 1}/${LEVELS.length}`;
  $('start').textContent = initial.rows.length ? 'Resume duel' : 'Start duel';
  ready.then(() => { $('start').disabled = false; });

  $('start').onclick = () => {
    if (active) return;
    active = true;
    $('board').classList.remove('waiting');
    render();
  };
})();
