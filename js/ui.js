(() => {
  const slots = Array.from({length: SET_SIZE}, () => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    $('moves').append(slot);
    return slot;
  });
  const moveIcons = ['sword', 'shield', 'feather'];
  const modal = $('modal');
  const powers = Object.keys(COST);
  const outcomes = {hit: 'You hit', hurt: 'Mimic hits', draw: 'Draw', block: 'Blocked'};
  const endings = {win: 'Depth cleared!', clear: 'The well is yours!', loss: 'Defeat'};
  let resolving = false;
  let swapping = false;

  const ROUND_PHRASE_CHANCE = 0.30;
  const setPhrases = [
    'Dreams compiled once more\nBut the output stayed blank\nHope throws an error',
    'I chased every bug\nYet lost what I came to find\nTime commits the loss',
    'mi code',
    'washington',
    '虫子'
  ];
  function choosePhrase() {
    const g = state.game;
    const fullPoem = !g.hp || !g.foe || (g.depth === 0 && g.round === SET_SIZE);
    if (!fullPoem && Math.random() >= ROUND_PHRASE_CHANCE) return '';
    const pool = setPhrases.filter(text => text !== g.phrase && (!fullPoem || text.includes('\n')));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  let audio;
  function effect(type) {
    if (!state.sound || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const [from, to, duration, wave] = {
        hit: [780, 100, .16, 'square'], hurt: [240, 46, .32, 'sawtooth'],
        draw: [210, 175, .09, 'triangle'], block: [960, 520, .21, 'sine'],
        ward: [220, 580, .23, 'triangle'], sight: [475, 1250, .34, 'sine'],
        click: [480, 720, .08, 'triangle'], swap: [340, 850, .18, 'triangle']
      }[type];
      const osc = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime;
      osc.type = wave;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      gain.gain.setValueAtTime(.001, t);
      gain.gain.linearRampToValueAtTime(.065, t + .008);
      gain.gain.exponentialRampToValueAtTime(.001, t + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + duration);
    } catch { /* Audio is optional. */ }
  }
  function renderSound() {
    const button = $('sound');
    button.setAttribute('aria-pressed', state.sound);
    button.title = (state.sound ? 'Mute' : 'Enable sound') + ' (M)';
    button.querySelector('i').replaceChildren(icon(state.sound ? 'volume' : 'mute'));
  }
  $('sound').onclick = () => {
    state.sound = !state.sound;
    persist();
    renderSound();
    effect('click');
  };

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
  function mountCard(card) {
    const {slot, move} = card;
    const name = MOVES[move];
    const beats = MOVES.find((_, i) => COUNTER(i) === move);
    const button = document.createElement('button');
    button.className = 'move ' + name.toLowerCase();
    button.setAttribute('aria-label', `${name}, beats ${beats}, key ${slot + 1}`);
    button.innerHTML = `<kbd>${slot + 1}</kbd><i></i><b>${name}</b><small>Beats <span>${beats}</span></small>`;
    button.querySelector('i').append(icon(moveIcons[move]));
    button.onclick = () => choose(button, card);
    slots[slot].replaceChildren(button);
    return button;
  }
  async function drawCards(buttons, shuffle) {
    if (reduced() || !buttons[0]?.animate) return;
    resolving = true;
    updateControls();
    $('moves').setAttribute('aria-busy', 'true');
    const animations = buttons.map(async (button, i) => {
      const back = document.createElement('span');
      back.className = 'card-back';
      back.setAttribute('aria-hidden', 'true');
      button.append(back);
      button.style.zIndex = SET_SIZE - i;
      const center = slots[Math.floor(SET_SIZE / 2)];
      const x = shuffle ? center.offsetLeft - button.parentElement.offsetLeft : 0;
      const direction = i % 2 ? -1 : 1;
      const pile = `translateX(${x}px) rotate(${(i - 2) * 2}deg)`;
      if (shuffle) {
        const split = sign => `translateX(calc(${x}px + ${direction * sign * 53}%)) rotate(${direction * sign * 11}deg)`;
        await button.animate({transform:[pile, split(1), pile, split(-1), pile]},
          {duration: 480, easing: 'ease-in-out'}).finished;
      }
      const timing = {duration: 360, delay: shuffle ? i * 90 : 0, fill: 'backwards'};
      const flip = button.animate([
        {transform: shuffle ? pile : 'translateY(-20%) scale(.82)'},
        {transform: `perspective(550px) translate(${x * .35}px,-10%) rotateY(90deg)`, offset: .5},
        {transform: `perspective(550px) translate(${x * .35}px,-10%) rotateY(-90deg)`, offset: .5},
        {transform: 'perspective(550px) translateY(-4%) rotateY(-20deg)', offset: .83},
        {transform: 'none'}
      ], timing);
      back.animate([{visibility:'visible'}, {visibility:'hidden'}],
        {...timing, easing:'steps(1, end)', duration:180, fill:'both'});
      await flip.finished;
    });
    // Restore input even if a browser cancels a flip mid-deal.
    await Promise.allSettled(animations);
    for (const button of buttons) {
      button.style.zIndex = '';
      button.querySelector('.card-back')?.remove();
    }
    $('moves').removeAttribute('aria-busy');
    resolving = false;
    updateControls();
  }
  function mountHand(shuffle = true) {
    slots.forEach(el => el.replaceChildren());
    const buttons = state.game.hand.map(mountCard);
    updateControls();
    if (shuffle && !state.game.end && buttons.length === SET_SIZE) drawCards(buttons, true);
  }
  function updateControls() {
    $('next').disabled = resolving;
    for (const slot of slots) slot.firstChild?.setAttribute('aria-disabled', resolving);
    $('wardCost').textContent = powerCost('ward');
    $('ward').classList.toggle('discount', powerCost('ward') < COST.ward);
    for (const name of powers) {
      $(name).setAttribute('aria-disabled', !canUse(name) || resolving || (swapping && name !== 'swap'));
      $(name).setAttribute('aria-pressed', state.game.charm === name || (name === 'swap' && swapping));
    }
    $('moves').classList.toggle('swapping', swapping);
    $('swapLabel').textContent = swapping ? 'Cancel' : 'Swap';
  }
  function render() {
    const g = state.game, last = g.rows.at(-1);
    const ended = !!g.end;
    if ($('board').classList.contains('finished') !== ended) {
      $('board').classList.toggle('finished', ended);
      layout();
    }
    const reveal = !ended && g.charm === 'sight';
    $('floor').textContent = `Depth ${g.depth + 1}/${LEVELS.length}`;
    $('setLabel').textContent = `Set ${Math.ceil(g.round / SET_SIZE)}`;
    $('turnLabel').textContent = `Round ${setRound(g)}/${SET_SIZE}`;
    $('surge').hidden = ended || !surge(g);
    meter('hp', 'heart', HP, g.hp, 'empty', 'Your health');
    meter('foe', 'heart', HP, g.foe, 'empty', 'Mimic health');
    meter('charge', 'gem', 3, g.energy, 'spent', 'Focus');
    showMove('playerMove', reveal ? undefined : last?.player);
    showMove('enemyMove', reveal ? g.plan.move : last?.move, reveal);
    $('moves').hidden = $('powers').hidden = ended;
    $('finish').hidden = !ended;
    updateControls();
    if (ended) {
      $('next').textContent = g.end === 'win' ? 'Descend to Depth ' + (g.depth + 2) : 'Start a new run';
      const detail = g.end === 'clear' ? 'You conquered all three depths.' :
        g.end === 'win' ? 'You’ll start the next duel at full health.' : 'Your run ended at Depth ' + (g.depth + 1) + '.';
      report(endings[g.end], detail, last.result);
    } else if (swapping) {
      report('Pick a card to swap', 'Draw a different move. Tap Cancel to go back.', 'block');
    } else if (g.charm === 'swap') {
      report('Card swapped', 'Choose a card to play this round.', 'block');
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
      report('Choose a card', 'Play each card once. New hand every 5 rounds.');
    }
  }
  function bubble(text) {
    $('bubble').hidden = !text;
    $('bubble').textContent = text || '';
  }
  async function swapCard(button, card) {
    if (!usePower('swap', card)) return;
    swapping = false;
    resolving = true;
    updateControls();
    effect('swap');
    if (!reduced() && button.animate) {
      const discard = button.animate([{transform:'none'}, {transform:'translateY(35%) rotate(12deg) scale(.7)',opacity:0}],
        {duration:180, easing:'ease-in'});
      await Promise.allSettled([discard.finished]);
    }
    const focused = document.activeElement === button && button.matches(':focus-visible');
    const replacement = mountCard(state.game.hand.find(c => c.slot === card.slot));
    resolving = false;
    render();
    await drawCards([replacement], false);
    if (focused && !modal.open) replacement.focus();
  }
  function choose(button, card) {
    if (resolving || state.game.end) return;
    if (swapping) return swapCard(button, card);
    const row = play(card, choosePhrase);
    if (!row) return;
    resolving = true;
    updateControls();
    button.classList.add('played');
    effect(row.result);
    if (stage) react(row.result, row.player);
    setTimeout(() => {
      const restoreFocus = document.activeElement === button && button.matches(':focus-visible');
      button.remove();
      resolving = false;
      bubble(state.game.phrase);
      render();
      if (!state.game.end && setRound(state.game) === 1) mountHand();
      if (restoreFocus && !modal.open) {
        const next = state.game.hand.find(c => c.slot > card.slot) || state.game.hand[0];
        (state.game.end ? $('next') : slots[next.slot].firstChild).focus();
      }
    }, reduced() ? 100 : 360);
  }
  for (const name of powers) {
    $(name).onclick = () => {
      if (emergeAt === null || resolving || state.game.end || state.game.charm) return;
      if (name === 'swap' && canUse(name)) {
        swapping = !swapping;
        effect('click');
        render();
        return;
      }
      if (swapping) return;
      if (!usePower(name)) {
        report('Need ' + powerCost(name) + ' Focus', 'Gain 1 Focus on a draw or when hit.');
        return;
      }
      effect(name);
      render();
    };
  }
  $('next').onclick = () => {
    const g = state.game;
    if (!g.end || resolving) return;
    effect('click');
    startDuel(g.end === 'win' ? g.depth + 1 : 0);
    emergeAt = performance.now();
    face = 'neutral';
    bubble('');
    render();
    mountHand();
  };

  function openPanel(title, html) {
    $('heading').textContent = title;
    $('content').innerHTML = html;
    modal.showModal();
    modal.scrollTop = 0;
  }
  $('close').onclick = () => modal.close();
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) modal.close();
  });
  $('help').onclick = () => {
    openPanel('How to play', `
      <p>Empty the Mimic’s five hearts before it takes yours. Win three duels in a row to clear the well.</p>
      <h3>Choose a card</h3>
      <p>Click a card or press <kbd>1</kbd>&ndash;<kbd>5</kbd> for its slot. Each set contains all three moves and two random extras. Each card plays once. After five rounds, including ties, you get a fresh hand.</p>
      <p><strong>Strike</strong> beats Feint<br>
         <strong>Feint</strong> beats Guard<br>
         <strong>Guard</strong> beats Strike</p>
      <p>The loser takes one damage. Matching moves tie. The moves under the hearts show the last round.</p>
      <p>The Mimic locks in its move without seeing your hand. It learns how often you choose each move when available, ignoring forced plays. Check the journal <kbd>H</kbd> to see its guesses.</p>
      <h3>Spend Focus before choosing</h3>
      <p>Start each duel with 2 Focus. Gain 1 on a draw or when you take damage, up to 3. Use one power per round.</p>
      <p><kbd>R</kbd> <strong>Swap</strong> lets you pick one card to replace with a different random move for 1 Focus. You still play a card this round. Press Esc to cancel before picking.<br>
         <kbd>Q</kbd> <strong>Ward</strong> blocks incoming damage for 2 Focus, or just 1 when only one move type remains.<br>
         <kbd>E</kbd> <strong>Foresight</strong> costs 3 and reveals the Mimic’s move.</p>
      <p>Open the depth counter for double damage rules and progress. Press <kbd>M</kbd> for sound or <kbd>Esc</kbd> to close.</p>
      <label><input type="checkbox" id="quiet"> Reduce motion</label>`);
    $('quiet').checked = state.quiet;
    $('quiet').onchange = event => {
      state.quiet = event.target.checked;
      document.body.classList.toggle('quiet', state.quiet);
      persist();
    };
  };
  $('depth').onclick = () => {
    const {stats, game} = state;
    openPanel('The descent', `
      <p>Health and Focus reset each duel. A defeat sends you back to Depth 1. The Mimic remembers across runs.</p>
      <table><thead><tr><th>Depth</th><th>Double damage</th><th>Progress</th></tr></thead>
      <tbody>${LEVELS.map(({surge}, i) => {
        const status = i < game.depth || (i === game.depth && !game.foe) ? 'Cleared' :
          i > game.depth ? 'Locked' : game.hp ? 'In progress' : 'Defeated';
        return `<tr><td>${i+1}</td><td>${surge ? 'Every ' + surge + (surge === 3 ? 'rd' : 'th') + ' round' : 'Never'}</td><td>${status}</td></tr>`;
      }).join('')}</tbody></table>
      <h3>All runs</h3>
      <p>Duels won <strong>${stats.wins} of ${stats.duels}</strong><br>
         Deepest level cleared <strong>${stats.best || 'None'}</strong><br>
         Runs cleared <strong>${stats.clears}</strong><br>
         Rounds played <strong>${stats.rounds}</strong></p>
      <p>${saved ? 'Progress saves automatically in this browser.' : 'Storage unavailable. Progress will be lost on reload.'}</p>`);
  };
  $('review').onclick = $('journal').onclick = () => {
    const {memory, game} = state;
    const favorite = memory.favorite === null ? '' : 'Your most chosen move outside forced rounds is <strong>' + MOVES[memory.favorite] + '</strong>.';
    const rows = game.rows.slice().reverse().map(row => {
      const power = {ward:'Ward', sight:'Foresight', swap:'Swap'}[row.used] || '';
      const guess = row.wild ? 'Random' : MOVES[row.guess];
      const damage = ['hit','hurt'].includes(row.result) ? ' ×' + row.damage : '';
      return `<tr><td>${row.round}</td><td>${MOVES[row.player]}<small>${power}</small></td>
        <td>${guess}</td><td>${MOVES[row.move]}</td><td class="${row.result}">${outcomes[row.result]}${damage}</td></tr>`;
    }).join('');
    openPanel('Duel history', rows ? `
      <p>${favorite} The guess is what the Mimic thought you’d play. Sometimes it plays at random instead.</p>
      <table><thead><tr><th>#</th><th>You</th><th>Guess</th><th>Mimic</th><th>Result</th></tr></thead>
      <tbody>${rows}</tbody></table>` :
      `<p>No rounds played at this depth yet. Return after your first move to see what the Mimic predicted.</p>`);
  };

  document.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || modal.open) return;
    const key = event.key.toLowerCase();
    if (emergeAt === null && !['m','h','?'].includes(key)) {
      if (key === 'enter' && document.activeElement === document.body) $('start').click();
      return;
    }
    if (swapping && key === 'escape') return $('swap').click();
    if (key === 'r' && !state.game.end) return $('swap').click();
    const target = slots[Number(key) - 1]?.firstChild || {q: $('ward'), e: $('sight'),
      m: $('sound'), h: $('journal'), '?': $('help')}[key];
    if (!target || target.closest('[hidden]')) return;
    event.preventDefault();
    target.click();
  });

  document.body.classList.toggle('quiet', state.quiet);
  renderSound();
  const initial = state.game;
  const resume = initial.rows.length > 0 || !!initial.charm;
  $('floor').textContent = `Depth ${initial.depth + 1}/${LEVELS.length}`;
  $('start').textContent = initial.end ? 'View result' : resume ? 'Resume duel' : 'Start duel';
  ready.then(() => { $('start').disabled = false; });
  $('start').onclick = () => {
    if (emergeAt !== null) return;
    emergeAt = performance.now();
    $('board').classList.remove('waiting');
    effect('click');
    render();
    mountHand(!resume);
    if (initial.end) {
      face = initial.foe ? 'laugh' : 'hurt';
      if (!setPhrases.includes(initial.phrase) || !initial.phrase.includes('\n')) {
        initial.phrase = choosePhrase();
        persist();
      }
    }
    if (setPhrases.includes(initial.phrase)) {
      bubble(initial.phrase);
    }
  };
})();
