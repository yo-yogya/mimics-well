# The Mimic’s Well — Half-Done Build (p2)

Intermediate work-in-progress build transitioning from the `p1` prototype toward `p3`. Uses pre-card v1 combat with 3 depths, Focus powers (`Ward`, `Foresight`), pixel-art headers, and a partial canvas scene (plain black backdrop with stars/glow + `assets/roofed-well.png`).

## Known Bugs & Remaining Work
1. **Foresight reload bug (`js/game.js`)**: Reloading the page re-calls `prepare()` and re-rolls the Mimic’s move even when Foresight was already used.
2. **Ward persistence bug (`js/game.js`)**: `g.charm` is not cleared at the end of `play()`, so Ward keeps blocking damage for the rest of the duel.
3. **Post-duel play & `best` stat bug (`js/game.js`, `js/ui.js`)**: `play()` lacks an early `if (g.end) return` guard, keyboard keys `1–3` still fire after `g.end`, and `stats.best` records 0-indexed depth (`0..2`) instead of `1..3`.
4. **Canvas resize distortion (`js/scene.js`)**: Missing `ResizeObserver` leaves `#scene` unrefreshed on window resize.
5. **Shallow save validation (`js/game.js`)**: Corrupt `localStorage` payloads can pass `restore()` without schema checks.
6. **Missing final touches (`index.html`, `style.css`, `js/art.js`, `js/scene.js`, `js/ui.js`)**:
   - No 5-card hand/set system or `Swap` power (save version 2 update)
   - `#sound` (Web Audio SFX), `#depth` stats modal, `#review` duel-end button, and modal backdrop click-to-close are unfinished
   - No emerge/particle/attack VFX, no `reduced-motion` toggle, no 3-line poem bubble pool, and no mobile/portrait responsive breakpoints
