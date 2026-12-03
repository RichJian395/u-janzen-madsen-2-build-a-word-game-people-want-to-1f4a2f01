// ECHO CHAIN's screens, as DOM: title (rules and the twist), play (the word, the
// echo, the guess box, the chain) and game over. The play screen is built once
// per round and updated in place, so the guess box never loses focus mid-round.
import { ROUND_SECONDS, MAX_STRIKES, requiredEcho } from './chain.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function esc(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function feedbackLine(game) {
  const fb = game.feedback;
  if (!fb) return { cls: '', html: 'Type a word that echoes the one above, then press Enter.' };
  if (fb.kind === 'good' || fb.kind === 'wild') {
    const p = fb.points;
    const parts = [`${p.base} for ${fb.word.length} letters`];
    if (p.rare > 0) parts.push(`+${p.rare} rare letters`);
    if (p.bonus > 0) parts.push(`+${p.bonus} streak bonus`);
    const star = fb.kind === 'wild' ? '★ WILD ECHO! ' : '✓ ';
    return { cls: 'good', html: `${star}${esc(fb.word.toUpperCase())} <span class="pts">+${p.total}</span> <span style="color:var(--ink-soft)">(${parts.join(' · ')})</span>` };
  }
  const word = esc((fb.word || '').toUpperCase());
  switch (fb.reason) {
    case 'echo':
      return { cls: 'bad', html: `✗ ${word} doesn’t start with <b>${esc(requiredEcho(game).toUpperCase())}</b> — the echo is the last two letters.` };
    case 'dict':
      return { cls: 'bad', html: `✗ ${word} isn’t in this game’s dictionary.` };
    case 'used':
      return { cls: 'bad', html: `✗ ${word} is already in the chain.` };
    case 'short':
      return { cls: 'bad', html: `✗ Words need at least 3 letters.` };
    case 'wild':
      return { cls: 'bad', html: `✗ Wild Echo is already used up this round.` };
    default:
      return { cls: 'bad', html: `✗ ${word} didn’t count.` };
  }
}

function strikeDots(game) {
  let dots = '';
  for (let i = 0; i < MAX_STRIKES; i += 1) {
    dots += i < game.strikes ? '●' : '○';
  }
  return dots;
}

export function createRenderer(screenEl, bestEl) {
  return { screenEl, bestEl, shown: null };
}

function setBest(renderer, best) {
  renderer.bestEl.textContent = best > 0 ? `Best ${best}` : '';
}

export function showTitle(renderer, best) {
  setBest(renderer, best);
  renderer.shown = SCREEN_TITLE;
  renderer.screenEl.innerHTML = `
    <h1>ECHO <em>CHAIN</em></h1>
    <p class="tagline">The word game where every word echoes the last two letters of the one before it.</p>
    <div class="panel rules">
      <h2>HOW TO PLAY</h2>
      <ol>
        <li>A start word is dealt — say <code>APPLE</code>.</li>
        <li>Your word must begin with the <span class="echo">echo</span>: the last two letters of the word before it. <code>APPLE</code> → <code>LEMON</code> → <code>ONION</code> → <code>ONCE</code> — and every word in the book can always be followed, so the chain never dead-ends.</li>
        <li>Longer words score more, rare letters (<code>J Q X Z</code>) pay +15 each, and a streak of 4+ words pays a bonus.</li>
        <li>Three strikes end the round: a word that breaks the echo, isn’t in the dictionary, or was already played.</li>
        <li>One <b>Wild Echo</b> per round lets any dictionary word through, echo or not. 90 seconds on the clock.</li>
      </ol>
    </div>
    <div class="cta"><button class="btn" id="startBtn" type="button">▶ &nbsp;Start chaining</button></div>
    <p class="fine">Keyboard: type your word, press Enter to play it. Mouse: click Wild Echo to spend it.</p>`;
}

export function showPlay(renderer, game, best) {
  setBest(renderer, best);
  renderer.shown = SCREEN_PLAY;
  renderer.screenEl.innerHTML = `
    <div class="topbar">
      <div class="stat"><div class="label">Score</div><div class="value" id="scoreVal">0</div></div>
      <div class="stat"><div class="label">Chain</div><div class="value" id="chainVal">1 <small>word</small></div></div>
      <div class="stat strikes"><div class="label">Strikes</div><div class="value" id="strikeVal">○○○</div></div>
      <div class="stat"><div class="label">Time</div><div class="value" id="timeVal">90</div></div>
    </div>
    <div class="timerwrap"><div class="timerbar" id="timerBar"><div id="timerFill"></div></div></div>
    <div class="current">
      <div class="word" id="currentWord"></div>
      <div class="prompt">Next word must start with <b id="echoVal"></b></div>
    </div>
    <form class="guessrow" id="guessForm">
      <input id="guessInput" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="TYPE A WORD" aria-label="Your word">
      <button class="btn" id="submitBtn" type="submit">Play it</button>
      <button class="btn ghost" id="wildBtn" type="button" title="Play any dictionary word, echo or not">★ Wild Echo (1)</button>
    </form>
    <div class="feedback" id="feedbackLine"></div>
    <div class="panel chainbox"><h3>Your chain</h3><div class="chain" id="chainList"></div></div>`;
  updatePlay(renderer, game);
  const input = renderer.screenEl.querySelector('#guessInput');
  if (input) input.focus();
}

export function updatePlay(renderer, game) {
  const q = (id) => renderer.screenEl.querySelector(id);
  const score = q('#scoreVal');
  if (score) score.textContent = String(game.score);
  const chain = q('#chainVal');
  if (chain) chain.innerHTML = `${game.chain.length} <small>${game.chain.length === 1 ? 'word' : 'words'}</small>`;
  const strikes = q('#strikeVal');
  if (strikes) strikes.textContent = strikeDots(game);
  const word = q('#currentWord');
  if (word) word.textContent = game.current.toUpperCase();
  const echo = q('#echoVal');
  if (echo) echo.textContent = requiredEcho(game).toUpperCase();
  const fb = q('#feedbackLine');
  if (fb) {
    const line = feedbackLine(game);
    fb.className = `feedback ${line.cls}`;
    fb.innerHTML = line.html;
  }
  const list = q('#chainList');
  if (list) {
    list.innerHTML = game.chain.map((w) => `<span class="chip">${esc(w.toUpperCase())}</span>`).join('');
  }
  const wild = q('#wildBtn');
  if (wild) {
    wild.textContent = game.wildLeft > 0 ? '★ Wild Echo (1)' : '★ Wild Echo (used)';
    wild.disabled = game.wildLeft <= 0;
  }
  tickTimer(renderer, game);
}

export function tickTimer(renderer, game) {
  const time = renderer.screenEl.querySelector('#timeVal');
  if (time) time.textContent = String(Math.ceil(game.timeLeft));
  const fill = renderer.screenEl.querySelector('#timerFill');
  if (fill) fill.style.width = `${Math.max(0, (game.timeLeft / ROUND_SECONDS) * 100)}%`;
  const bar = renderer.screenEl.querySelector('#timerBar');
  if (bar) bar.classList.toggle('low', game.timeLeft <= 15);
}

export function showOver(renderer, game, best) {
  setBest(renderer, best);
  renderer.shown = SCREEN_OVER;
  const title = game.overReason === 'time' ? 'TIME’S UP!' : 'THREE STRIKES!';
  const sub = game.overReason === 'time'
    ? 'The clock ran out with your chain still growing.'
    : 'Three bad words in a row broke the chain.';
  renderer.screenEl.innerHTML = `
    <div class="over">
      <h1>${title}</h1>
      <p class="tagline">${sub}</p>
      <div class="finalscore">Final score<br><b>${game.score}</b></div>
      <div class="panel">
        <p style="text-align:center; margin:4px 0 12px; font-size:18px;">Chain of <b>${game.chain.length}</b> words · best streak <b>${game.bestStreak}</b> · longest word <b>${esc(game.bestWord.toUpperCase())}</b></p>
        <div class="wordsplayed">${game.chain.map((w) => `<span class="chip">${esc(w.toUpperCase())}</span>`).join('')}</div>
      </div>
      <div class="cta"><button class="btn" id="againBtn" type="button">↻ &nbsp;Play again</button></div>
      <p class="fine">Best score this visit: ${best}</p>
    </div>`;
}
