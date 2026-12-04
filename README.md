# WORD SURGEON: Cure 8 patients with Scalpel, Transplant and Stitch before the monitor flatlines

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/apiznk/word-surgeon/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/apiznk/word-surgeon/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game entry for [make.fun's "Build a Word Game People Want to Play"](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

You are the surgeon on duty in a word hospital. Each patient arrives as a word that is sick: it must be operated into its **cure word** before the heart monitor flatlines.

- **SCALPEL (1):** click a letter to cut it out. PLANT → PLAT.
- **TRANSPLANT (2):** click a letter, then pick its replacement. CAR → CAT.
- **STITCH (3):** click a gap between letters, then pick a letter. SIN → SING.
- Every operation must leave a **real English word**. A fake word costs 3 seconds and the patient winces.
- Cure **8 patients** to finish the shift. 3 flatlines end it. Curing in par or fewer operations earns **+50**. Time left and streaks add points. Hints cost 15 points; undo is free.

What makes it unusual: the words are the patients. You do not guess a hidden word, you operate on the word you can see, and every cut, swap and stitch must keep it alive as a real word. Every level is built by construction (grown backwards from its cure word) and verified solvable by breadth-first search, with par set by the shortest path.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome, or run `node serve.ts` and open http://localhost:8080. No install, no network, no build step.

- **Keyboard:** 1 / 2 / 3 pick a tool, letter keys type, U undo, H hint, D discharge patient, Esc clears the selection.
- **Mouse:** click tools, letters, gaps between letters, and the alphabet strip.

## Files

- `game/index.html` — the page; `game/src/style.css` — the hospital look
- `game/src/words.js` — the hospital dictionary (3,672 words) plus the one-operation neighbour search and shortest-path solver
- `game/src/levels.js` — the 8 patients, each with a named ailment and a verified operation chain
- `game/src/main.js` — the shift: timer, heart monitor, tools, scoring, win/lose screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 real screenshots of the game: start, mid-operation, a cured patient, shift complete

## License

MIT. See [LICENSE](LICENSE).
