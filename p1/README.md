# The Mimic’s Well — First Draft (p1)

Early prototype containing only the core rock-paper-scissors combat loop and basic frequency tracking.

## Features in this draft
- Direct 3-move buttons (`Strike`, `Guard`, `Feint`)
- Single 5-HP duel with basic win/loss restart
- Simple global move-count Mimic AI (no context pattern memory or ratio weighting)
- Plain borderless black stage (`#000`) with no background image and the roofed well sprite (`assets/roofed-well.png`)

## Not yet implemented
- 3-depth progression and double-damage surge rounds
- 5-card hand/set dealing, Focus meter, or powers (`Ward`, `Foresight`, `Swap`)
- Canvas scene animations, procedural pixel icons, audio effects, speech bubbles, modals, or `localStorage` saves

## Run locally
Open `index.html` or run `python -m http.server 8147 --bind 127.0.0.1` inside `p1/`.
