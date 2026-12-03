# u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/RichJian395/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/RichJian395/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Echo Chain** — the word game where every word echoes the last two letters of the one before it.

A start word is dealt, say `APPLE`. Your word must begin with the **echo** — the last two letters of the word before it: `APPLE` → `LEMON` → `ONION` → `ONCE`. Longer words score more, rare letters (`J Q X Z`) pay +15 each, and a streak of 4+ words pays a bonus. Three strikes end the round: a word that breaks the echo, isn't in the dictionary, or was already played. One **Wild Echo** per round lets any dictionary word through, echo or not. 90 seconds on the clock — and every word in the book can always be followed, so the chain never dead-ends.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome — no install, no network:

```sh
node serve.ts   # serves game/ on http://localhost:8080 (dev helper, not part of the entry)
```

Or open `game/index.html` straight from the files (module scripts need a server; `python3 -m http.server` in `game/` works too).

Keyboard: type your word, press Enter to play it. Mouse: click **Wild Echo** to spend it.

## How it is built

- `game/index.html` — the page shell and styling.
- `game/src/main.js` — boot, the 90-second clock, input, and the `?shot=` screenshot scenes.
- `game/src/chain.js` — the rules as pure logic: echo, scoring, strikes, Wild Echo.
- `game/src/words.js` — the dictionary (1,363 common words, every one guaranteed followable) and the start words.
- `game/src/render.js` — the title, play and game-over screens.
- `game/src/shots.js` — the deterministic autopilot that stages the screenshots.
- `game/src/random.js` — the seeded random source behind repeatable scenes.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only).

## Verify it

```sh
node --check game/src/main.js game/src/chain.js game/src/render.js game/src/shots.js game/src/words.js game/src/random.js
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

<sub>Entered on [make.fun](https://make.fun/?ref=75k23xv8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
