// The screenshot scenes behind ?shot=start|play|wild|end. Each one plays the real
// rules forward from a fresh game with a fixed seed, steered by a simple autopilot
// (always take a legal next word; the end scene then plays three wrong ones), so
// the frame is what a short game really looks like and the same seed always gives
// the same frame.
import { WORDS } from './words.js';
import { submitWord, anyNextWord, requiredEcho } from './chain.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Play legal words until the chain has `count` words (or gets stuck). */
function playValid(game, random, count) {
  while (game.chain.length < count && !game.over) {
    const next = anyNextWord(game, random);
    if (!next) break;
    submitWord(game, next);
  }
}

/** A dictionary word that breaks the current echo and is not used yet. */
function wrongEchoWord(game) {
  const echo = requiredEcho(game);
  for (const word of WORDS) {
    if (!word.startsWith(echo) && !game.used.has(word)) return word;
  }
  return null;
}

/**
 * Set up the named scene on a fresh game and return the screen to draw.
 * `game` is the fresh round; `random` is its seeded source.
 */
export function stageShot(name, game, random) {
  if (name === 'play') {
    playValid(game, random, 7);
    game.timeLeft = 62;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'wild') {
    playValid(game, random, 4);
    const wild = wrongEchoWord(game);
    if (wild) submitWord(game, wild, true);
    game.timeLeft = 41;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    playValid(game, random, 9);
    for (let i = 0; i < 3 && !game.over; i += 1) {
      const bad = wrongEchoWord(game);
      if (!bad) break;
      submitWord(game, bad);
    }
    return { screen: game.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
