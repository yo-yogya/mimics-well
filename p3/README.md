# The Mimic’s Well

A single-player browser game. Beat the Mimic at three depths while it learns which moves you tend to play next.

## Play locally

From the project folder, run `python -m http.server 8147 --bind 127.0.0.1` and open [the game](http://127.0.0.1:8147/). No build or package installation is required. Opening `index.html` directly also works.

Click a card or use keys 1–5 for its slot from left to right. Each hand contains Strike, Guard, Feint, and two random extras, shuffled together. Each card can be played once. Empty slots stay empty until the next deal. Draws count toward the five rounds in a set.

Use one power before playing a card each round.

- **Swap (R)** costs 1 Focus. Select an unplayed card to draw a different random move in the same slot. Cancel for free with Esc or the Cancel button before selecting. The Mimic keeps its locked move, and you still get to play a card.
- **Ward (Q)** blocks damage for 2 Focus, or 1 when all remaining cards have the same move.
- **Foresight (E)** reveals the Mimic’s move for 3 Focus.

Press H for duel history, M for sound, and ? for rules and reduced motion. Reduced motion skips the shuffle and draw animations. The depth counter opens run statistics.

The current duel, hand, Mimic memory, and preferences are saved in browser storage under `mimics-well.v1`. The card update uses save format 2 and resets incompatible saves on load. Keep using the same browser and address to resume. Losing a duel restarts the descent at Depth 1.

## Development

- `js/mimic.js` predicts from the last two voluntary choices, falling back to one and then overall history. For each context, it compares how often each move was chosen with how often it was available. Duplicate cards count once per type and forced rounds are skipped. `js/game.js` deals the cards, locks the opponent’s plan before input, and saves each turn.
- `js/art.js` and `js/scene.js` draw the pixel art and animated scene. `js/ui.js` connects input, sound effects, and the game board.
- Every duel conclusion and the first completed set of a run show a three-line poem. Other rounds have a 30% chance of showing one of the five entries. The bubble stays until the next play.
- Run `node --test` with Node.js 20 or later for the combat, memory, and save tests.
