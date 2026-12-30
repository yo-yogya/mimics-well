# The Mimic's Well

<img align="right" src="assets/laugh.png" width="116" alt="The Mimic laughing at me">

> okay he's playing Strike, i'll just use Guard
>
> where's my Guard
>
> oh

I spent all 3 Focus to see the future and the future was me losing two hearts.

## What did I build?

I built **The Mimic's Well**, a pixel-art browser game where you play rock-paper-scissors against a mime who learns your habits. You get five cards at a time and can spend Focus to swap a card, block a hit, or see his next move. Win three duels in a row to clear the well. The catch is that even if you lose and start over, he still remembers how you play.

I made it with HTML, CSS and JavaScript. My favourite part is that you can open the journal after a round and see exactly what he thought you'd play. Getting called predictable by a guy who lives in a hole is kind of humbling.

## I just wanna play

**[Play The Mimic's Well in your browser](https://mimics-well.vercel.app/)**

### Running it locally

Open **[index.html](index.html)** in your browser from your copy of the project and hit **Start duel**. Keep the rest of the folder with it. There's nothing to install.

If you'd rather run a local server, open a terminal in the project root and run this with Python 3.

```sh
python -m http.server 8147 --bind 127.0.0.1
```

Go to [http://127.0.0.1:8147/](http://127.0.0.1:8147/). Stick with the same browser and address if you want to come back to your save.

## How to survive your first hand

You both start with **5 hearts**. Click or tap a card, or press its number. Take as long as you want. He's already picked his move.

| Your card | Beats | Loses to |
| --- | --- | --- |
| Strike ⚔️ | Feint | Guard |
| Guard 🛡️ | Strike | Feint |
| Feint 🪶 | Guard | Strike |

The loser takes one damage on a normal round. Matching moves mean a draw and nobody loses health. Get him down to **zero hearts** before he does the same to you.

One thing that'll save you a heart or two. Unless you've used Foresight, the moves under the hearts are from **last round**. He isn't politely announcing what he's about to play.

Each **set** is five rounds. You always get one of each move plus two random extras, all shuffled. Every card gets one use, even on a draw or a blocked hit. Empty slots stay empty. If you both survive round five, you get a fresh hand and keep your current hearts and Focus.

Say you get **Strike · Guard · Strike · Feint · Feint**. Press `2` and you've used your only Guard. The second Strike is still on `3`. For the rest of that set, the only way to get another Guard is to gamble on Swap.

## Spending Focus without immediately regretting it

You start each duel with **2 Focus** and can hold **3**. Drawing or taking damage gives you 1 back. Landing a hit or blocking one gives you 0. You can use **one power before playing a card** each round.

| Power | Key | Focus | What happens |
| --- | --- | --- | --- |
| Swap | `R` | 1 | Pick an unplayed card. It turns into one of the other two moves at random, in the same slot. You still get to play any card. |
| Ward | `Q` | 2 or 1 | Blocks all incoming damage this round, including a double hit. You can still deal damage. Costs 1 if every card left is the same move. |
| Foresight | `E` | 3 | Shows the exact move the Mimic has locked in. Check you actually have a counter before getting too excited. |

You can back out of Swap for free with **Cancel**, `R` or `Esc` before picking a card. Once you've picked, you're committed.

My favourite stupidly specific situation is having two Feints left and one Focus on a double damage round. **Ward costs 1 here.** You can play a Feint safely and still hit him for two if he picked Guard. I would 100% forget about the discount if the button didn't change.

## How far down does this thing go?

One duel per depth. Win and you can descend with full health, 2 Focus and a new hand. Lose anywhere and your next run starts at Depth 1. The Mimic keeps his memory either way.

| Depth | Double damage | Chance he ignores his prediction and plays randomly |
| --- | --- | --- |
| 1 | Never | 15% |
| 2 | Every 4th round | 8% |
| 3 | Every 3rd round | 0% |

Double damage works both ways. Watch for the **Double damage** banner. The count runs through the whole duel, even when the round number on screen goes back to 1.

That means **Set 2, Round 1 at Depth 3** is actually round 6. It's a double hit and you've just been dealt all three moves. If you saved 3 Focus, use Foresight here. You have the counter.

## Is he cheating?

He can't see your hand. You can check [the actual prediction code](js/mimic.js) if you don't believe him. Which, fair.

1. He looks at your last two choices and checks what you usually played after that pair.
2. If he's never seen what comes next, he tries just the last choice, then your overall history.
3. He scores each move by **times you picked it ÷ times you could've picked it**. Ties get broken randomly.
4. He locks in the counter to his best guess, unless he rolls a random move that round. Swapping a card won't change his mind.

Say you picked Strike 5 times out of 10 chances, Guard 2 out of 2 and Feint 3 out of 9. Strike got the most clicks, but you picked Guard *every single time you could*. He expects Guard. His counter is Feint. That's a really good time to have a Strike.

Three copies of Strike in one hand still count as **one** chance to pick Strike that round. If Strike is your *only* option, he skips that round entirely when learning. It doesn't even interrupt the last two choices he remembers.

Press **H** after a few rounds. The journal shows your card, any power you used, his guess, what he actually played and the result, newest first. **Guess** is what he thought *you'd* do. **Mimic** is what *he* did. You can also hit **Review duel** at the end, before moving on.

## The rest of the buttons

| Control | What it does |
| --- | --- |
| `1` to `5` | Play a slot from left to right, or pick the card to replace during Swap |
| `H` / book | Open the current duel's history and see your most picked move outside forced rounds |
| `M` / speaker | Toggle sound effects |
| `?` / help | Read the rules or switch on **Reduce motion** |
| `Esc` | Close an open panel or cancel a pending Swap |
| Depth counter | Check which depths you've cleared, wins out of total duels, deepest clear, full runs won, rounds played and save status |

Reduce motion skips the card shuffle, flips and most scene effects. The game also respects your device's reduced motion setting.

## Why did he just say “washington”?

<p align="center">
  <img src="assets/neutral.png" width="88" alt="The Mimic waiting">
  <img src="assets/hurt.png" width="88" alt="The Mimic after losing a round">
  <img src="assets/laugh.png" width="88" alt="The Mimic after winning a round">
</p>

Sometimes he writes three lines of poetry about debugging. Sometimes he just says `washington`. He's got range.

You get a full poem at the end of the first set of Depth 1 and whenever a duel ends. Other rounds have a 30% chance of a bubble. It sticks around until your next play. All five entries live in `setPhrases` in [ui.js](js/ui.js) if you want to give him more stuff to say.

## Does he remember me if I close the tab?

The game saves your duel, remaining cards, active power, the Mimic's locked move and memory, stats and settings in your browser's `localStorage`. **Resume duel** picks up where you left off. **View result** brings back a finished duel. Refreshing after Foresight gets you the exact same answer. Nice try.

The save key is `mimics-well.v1`. The current save format is **version 2** because the older version didn't have cards. If a save is incompatible or fails validation, the game starts fresh. If your browser blocks storage, you can still play until you reload. Check the Depth panel for a warning. Clearing the site's data wipes your stats and the Mimic's memory too.

## How this got out of hand

The [first prototype](https://github.com/yo-yogya/mimics-well/tree/41f5f0c20685ede82252c242eae50319b20679f2/p1) had three buttons and one duel. Spamming Strike made the Mimic pick Guard a lot. The [second version](https://github.com/yo-yogya/mimics-well/tree/41f5f0c20685ede82252c242eae50319b20679f2/p2) added three depths, patterns and powers. It also had a bug where Ward could last an entire duel. Slightly overpowered.

Adding cards changed the whole thing. If you're stuck with three Strikes at the end of a set, counting those as three votes for Strike would teach him absolutely nothing about you. That's why the current version tracks what you *could've* played.

## If you're here for the code

It's plain HTML, CSS and JavaScript. No build step, server-side game logic or package install. The buttons are real HTML buttons. Canvas handles the scene and pixel art, and the Web Audio API makes the sound effects on the spot.

| File | Where to poke around |
| --- | --- |
| [index.html](index.html) and [style.css](style.css) | Board, controls, panels, card styles and layouts for small screens |
| [mimic.js](js/mimic.js) | Move matchups, depth settings, predictions and memory |
| [game.js](js/game.js) | Dealing, powers, damage, run progress, save checks and loading |
| [ui.js](js/ui.js) | Input, card animations, journal, dialogue, sound and the rules panel |
| [art.js](js/art.js) | Tiny grids of letters and symbols that turn into the logo, lettering and icons |
| [scene.js](js/scene.js) and [assets](assets/) | Blossoms, stars, the well, facial reactions and attack effects. The front rim hides the Mimic's shoulders as he pops up. |

To run [the tests](tests/game.test.js), use Node.js 20 or newer from the project root.

```sh
node --test tests/game.test.js
```

The tests run the game and prediction scripts with fake browser storage. They cover all nine matchups, shuffled hands, forced moves, powers, double hits, saves, reloads and full clears. They don't check how the game looks or sounds.

If you want a challenge, try clearing all three depths without Foresight. Then open the journal and see how many times he knew exactly what you were about to do.
