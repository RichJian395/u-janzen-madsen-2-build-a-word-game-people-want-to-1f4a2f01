// ECHO CHAIN's rules, as pure logic with no DOM: a round starts from one word,
// and every word after it must begin with the last TWO letters of the word before
// it — the echo. A round is 90 seconds or three strikes, whichever comes first,
// with one Wild Echo per round that lets any dictionary word through.
import { WORDS, START_WORDS, RARE_LETTERS, continuations, echoOf } from './words.js';
import { pickRandom } from './random.js';

export const ROUND_SECONDS = 90;
export const MAX_STRIKES = 3;

/** Points for `word` at the given streak (valid words in a row before this one). */
export function scoreWord(word, streak) {
  const base = word.length * 10;
  let rare = 0;
  for (const letter of word) {
    if (RARE_LETTERS.has(letter)) rare += 15;
  }
  const bonus = streak >= 9 ? 60 : streak >= 4 ? 25 : 0;
  return { base, rare, bonus, total: base + rare + bonus };
}

/** A fresh round. `random` picks the start word. */
export function createGame(random) {
  const start = pickRandom(random, START_WORDS);
  return {
    start,
    current: start,
    chain: [start],
    used: new Set([start]),
    score: 0,
    streak: 0,
    bestStreak: 0,
    strikes: 0,
    wildLeft: 1,
    timeLeft: ROUND_SECONDS,
    over: false,
    overReason: null,
    feedback: null,
    bestWord: start,
  };
}

/** The two letters the next word must start with. */
export function requiredEcho(game) {
  return echoOf(game.current);
}

/**
 * Try to play `raw` (or a wild echo when `wild` is true). Returns the outcome:
 * ok with the points, or a refusal naming why (echo, dict, used, short, wild).
 * A refusal costs a strike; three strikes end the round.
 */
export function submitWord(game, raw, wild = false) {
  if (game.over) return { ok: false, reason: 'over' };
  const word = raw.trim().toLowerCase();
  if (word.length < 3) return refuse(game, 'short', word);
  if (game.used.has(word)) return refuse(game, 'used', word);
  if (!WORDS.has(word)) return refuse(game, 'dict', word);
  if (wild) {
    if (game.wildLeft <= 0) return refuse(game, 'wild', word);
    game.wildLeft -= 1;
  } else if (!word.startsWith(requiredEcho(game))) {
    return refuse(game, 'echo', word);
  }
  const points = scoreWord(word, game.streak);
  game.score += points.total;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  if (word.length > game.bestWord.length) game.bestWord = word;
  game.chain.push(word);
  game.used.add(word);
  game.current = word;
  game.feedback = { kind: wild ? 'wild' : 'good', word, points };
  return { ok: true, word, wild, points };
}

function refuse(game, reason, word) {
  game.strikes += 1;
  game.streak = 0;
  game.feedback = { kind: 'bad', word, reason };
  if (game.strikes >= MAX_STRIKES) {
    game.over = true;
    game.overReason = 'strikes';
  }
  return { ok: false, reason, word };
}

/** Advance the clock by `dt` seconds; the round ends at zero. */
export function tick(game, dt) {
  if (game.over) return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.over = true;
    game.overReason = 'time';
  }
}

/** A legal next word, or null when the chain is stuck (the dictionary forbids it). */
export function anyNextWord(game, random) {
  const options = continuations(game.current).filter((w) => !game.used.has(w));
  return pickRandom(random, options);
}

/** The longest word in the chain, for the end screen. */
export function chainBestWord(game) {
  return game.bestWord;
}
