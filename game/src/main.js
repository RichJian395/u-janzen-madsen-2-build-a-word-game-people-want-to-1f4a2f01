// Boot and the one loop: the 90-second clock ticks in real time, the renderer
// paints what is there, and the game moves between three screens: title, play
// and game over. Typing a word and pressing Enter plays it; the Wild Echo button
// spends the round's one free pass.
//
// ?seed=N fixes the start word and every autopilot choice. ?shot=start|play|wild|end
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createGame, submitWord, tick } from './chain.js';
import {
  createRenderer, showTitle, showPlay, updatePlay, tickTimer, showOver,
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'echo-chain-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const screenEl = document.getElementById('screen');
const statusEl = document.getElementById('status');
const bestEl = document.getElementById('bestline');
const renderer = createRenderer(screenEl, bestEl);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const random = createRandom(seed);
  const game = createGame(random);
  const scene = stageShot(name, game, random);
  if (scene.screen === SCREEN_PLAY) showPlay(renderer, game, 0);
  else if (scene.screen === SCREEN_OVER) showOver(renderer, game, game.score);
  else showTitle(renderer, 0);
  let painted = 0;
  function paint() {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let game = null;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let paused = false;
  let last = performance.now();

  function announce(message) {
    statusEl.textContent = message;
  }

  function wireTitle() {
    const btn = screenEl.querySelector('#startBtn');
    if (btn) btn.addEventListener('click', startGame);
  }

  function wireOver() {
    const btn = screenEl.querySelector('#againBtn');
    if (btn) btn.addEventListener('click', startGame);
  }

  function wirePlay() {
    const form = screenEl.querySelector('#guessForm');
    const input = screenEl.querySelector('#guessInput');
    const wild = screenEl.querySelector('#wildBtn');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        playGuess(false);
      });
    }
    if (wild) {
      wild.addEventListener('click', () => playGuess(true));
    }
    if (input) input.focus();
  }

  function playGuess(wild) {
    if (!game || game.over || screen !== SCREEN_PLAY) return;
    const input = screenEl.querySelector('#guessInput');
    const value = input ? input.value : '';
    if (value.trim().length === 0) return;
    const result = submitWord(game, value, wild);
    if (input) {
      input.value = '';
      input.focus();
    }
    updatePlay(renderer, game);
    if (result.ok) announce(`Played ${result.word} for ${result.points.total} points. Score ${game.score}.`);
    else announce(`Not counted: ${result.reason}. Strikes ${game.strikes} of 3.`);
    if (game.over) endGame();
  }

  function startGame() {
    game = createGame(createRandom());
    screen = SCREEN_PLAY;
    showPlay(renderer, game, best);
    wirePlay();
    last = performance.now();
    announce(`Playing. Start word ${game.start}. Ninety seconds, three strikes.`);
  }

  function endGame() {
    if (screen !== SCREEN_PLAY) return;
    screen = SCREEN_OVER;
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
    showOver(renderer, game, best);
    wireOver();
    announce(`Game over. Score ${game.score}. Best ${best}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (paused) {
      last = now;
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (screen === SCREEN_PLAY && game && !game.over) {
      tick(game, dt);
      tickTimer(renderer, game);
      if (game.over) endGame();
    }
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused && screen === SCREEN_PLAY) announce('Paused.');
  });

  showTitle(renderer, best);
  wireTitle();
  announce('Echo Chain. Press Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
