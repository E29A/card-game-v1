// Emberfall duel engine: turn flow, suit surge, combo pairs, shield,
// stun, readable AI turns, synth sound, keyboard + mouse play.
import { SUITS, buildDeck, cardById, COMBOS, comboKey } from './cards.js';
import { AI_MODES, chooseAiPlay, aiIntentText } from './ai.js';

const $ = (id) => document.getElementById(id);
let seed = 20261218;
function rng() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

const state = {
  round: 1, busy: false, over: false, sound: true,
  hero: null, foe: null, mode: 'Combo-hunter',
  heroPlayed: [], foePlayed: [], heroCombos: new Set(), foeCombos: new Set(),
  stats: { played: 0, combos: 0, damage: 0 },
};

function newMage() {
  return { life: 20, shield: 0, energy: 5, deck: buildDeck(rng), hand: [], stunned: 0 };
}
function draw(mage, n) {
  for (let i = 0; i < n && mage.hand.length < 7 && mage.deck.length; i++) mage.hand.push(mage.deck.pop());
}
function log(text) { $('log-line').textContent = text; }
function banner(text) {
  const el = $('banner');
  el.textContent = text; el.classList.remove('hidden');
  clearTimeout(banner.timer);
  banner.timer = setTimeout(() => el.classList.add('hidden'), 2400);
}

// --- synth sound, no audio files ---
let audioCtx = null;
function tone(freq, dur = 0.12, type = 'triangle', gain = 0.08) {
  if (!state.sound) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator(); const amp = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, audioCtx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.connect(amp).connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + dur);
}
const sfx = {
  play: () => { tone(520, .1); tone(780, .14, 'triangle', .06); },
  hit: () => tone(150, .22, 'sawtooth', .1),
  combo: () => [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, .16), i * 90)),
  heal: () => tone(440, .25, 'sine', .09),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .3), i * 150)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .32, 'sine'), i * 170)),
};

function floatNumber(text, color, nearTop) {
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text; el.style.color = color;
  el.style.left = `${46 + rng() * 10}%`; el.style.top = nearTop ? '120px' : '520px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 1150);
}

function cardElement(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card' + (opts.played ? ' played-card' : '') + (opts.unaffordable ? ' unaffordable' : '') + (opts.dealt ? ' dealt' : '');
  el.style.setProperty('--suit', suit.color);
  el.innerHTML = `
    <div class="cost" title="Ember cost">${card.cost}</div>
    ${card.pair ? '<div class="pair-mark" title="Combo pair">◆</div>' : ''}
    <div class="suit-shape">${suit.shape}</div>
    <div class="card-name">${card.name}</div>
    <div class="suit-name">${suit.name}</div>
    <div class="card-text">${card.text}</div>
    ${opts.key ? `<div class="key-hint">${opts.key}</div>` : ''}
    <div class="power" title="Power">${card.power}</div>`;
  return el;
}

function render() {
  const { hero, foe } = state;
  $('round-label').textContent = `Round ${state.round}`;
  $('ai-mode').textContent = state.mode;
  for (const [mage, prefix] of [[hero, 'hero'], [foe, 'foe']]) {
    $(`${prefix}-life-fill`).style.width = `${Math.max(0, mage.life) * 5}%`;
    $(`${prefix}-life-text`).textContent = `${Math.max(0, mage.life)} / 20`;
    $(`${prefix}-shield`).textContent = mage.shield;
    $(`${prefix}-deck`).textContent = mage.deck.length;
  }
  $('foe-intent').textContent = aiIntentText(foe, state.mode);
  $('energy-pips').innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<div class="pip ${i < hero.energy ? 'full' : ''}">▲</div>`).join('');

  const foeHand = $('foe-hand'); foeHand.innerHTML = '';
  foe.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card-back'; back.textContent = '◆'; foeHand.appendChild(back);
  });

  const heroHand = $('hero-hand'); heroHand.innerHTML = '';
  hero.hand.forEach((card, i) => {
    const el = cardElement(card, { key: i + 1, unaffordable: card.cost > hero.energy || state.busy || state.over, dealt: true });
    el.style.animationDelay = `${i * 60}ms`;
    el.title = `${card.name}: cost ${card.cost}, power ${card.power}, ${card.text}`;
    el.addEventListener('click', () => playHeroCard(i));
    heroHand.appendChild(el);
  });

  const row = $('played-row'); row.innerHTML = '';
  const shown = [...state.foePlayed.map((c) => [c, 'Vex']), ...state.heroPlayed.map((c) => [c, 'You'])];
  if (!shown.length) row.innerHTML = '<div class="empty-note">The table is empty. Your move, Ember Mage.</div>';
  for (const [card] of shown.slice(-6)) row.appendChild(cardElement(card, { played: true }));

  $('end-btn').disabled = state.busy || state.over;
  $('guard-btn').disabled = state.busy || state.over || hero.energy < 2;
}

function dealDamage(target, amount, isFoe) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  target.life -= amount - absorbed;
  floatNumber(`-${amount}`, isFoe ? '#ffd23c' : '#ff8a80', isFoe);
  sfx.hit();
}

function applyCard(card, caster, target, played, comboSet, isHero) {
  const sameSuit = played.filter((c) => c.suit === card.suit).length;
  const surge = sameSuit >= 1 ? 1 : 0;
  played.push(card);
  let damage = card.power + surge + (card.effect === 'burn' ? card.amount : 0);
  if (surge) banner(`${SUITS[card.suit].shape} ${SUITS[card.suit].name.toUpperCase()} SURGE +1 POWER`);
  if (card.effect === 'draw') draw(caster, card.amount);
  if (card.effect === 'heal') { caster.life = Math.min(20, caster.life + card.amount); floatNumber(`+${card.amount} life`, '#4ade80', !isHero); sfx.heal(); }
  if (card.effect === 'guard') caster.shield += card.amount;
  if (card.effect === 'stun') target.stunned += card.amount;
  for (const other of played.slice(0, -1)) {
    const key = comboKey(card.id, other.id);
    const combo = COMBOS[key];
    if (combo && !comboSet.has(key)) {
      comboSet.add(key);
      damage += combo.burn + combo.power;
      if (combo.stun) target.stunned += combo.stun;
      banner(`◆ COMBO! ${combo.label}`);
      sfx.combo();
      if (isHero) state.stats.combos++;
    }
  }
  dealDamage(target, damage, isHero);
  if (isHero) state.stats.damage += damage;
  return damage;
}

function checkEnd() {
  if (state.foe.life <= 0) return endGame(true);
  if (state.hero.life <= 0) return endGame(false);
  return false;
}

function playHeroCard(index) {
  if (state.busy || state.over) return;
  const card = state.hero.hand[index];
  if (!card || card.cost > state.hero.energy) { log('Not enough ember for that card.'); return; }
  state.hero.hand.splice(index, 1);
  state.hero.energy -= card.cost;
  state.stats.played++;
  sfx.play();
  const dmg = applyCard(card, state.hero, state.foe, state.heroPlayed, state.heroCombos, true);
  log(`You play ${card.name} for ${dmg} damage. Vex is at ${Math.max(0, state.foe.life)} life.`);
  render();
  checkEnd();
}

function guardAction() {
  if (state.busy || state.over || state.hero.energy < 2) return;
  state.hero.energy -= 2; state.hero.shield += 3;
  log('You raise an ember guard: +3 shield.');
  tone(330, .2, 'sine', .09); render();
}

async function endTurn() {
  if (state.busy || state.over) return;
  state.busy = true; render();
  const { hero, foe } = state;
  foe.energy = 5; draw(foe, 2);
  state.foePlayed = []; state.foeCombos = new Set();
  log('Vex takes her turn…');
  await wait(650);
  if (foe.stunned > 0) {
    foe.stunned--; banner('■ VEX IS STUNNED — SHE SKIPS A PLAY');
    log('Vex is stunned and loses her first play.');
    await wait(800);
  }
  let plays = 0;
  while (plays < 4 && !state.over) {
    const card = chooseAiPlay(foe, hero, state.foePlayed, state.mode, rng);
    if (!card) break;
    foe.hand.splice(foe.hand.indexOf(card), 1);
    foe.energy -= card.cost; plays++;
    sfx.play();
    const dmg = applyCard(card, foe, hero, state.foePlayed, state.foeCombos, false);
    log(`Vex plays ${card.name} for ${dmg} damage. You are at ${Math.max(0, hero.life)} life.`);
    render();
    if (checkEnd()) return;
    await wait(850);
  }
  if (foe.energy >= 2 && foe.life <= 9) { foe.energy -= 2; foe.shield += 3; log('Vex guards her embers: +3 shield.'); }
  state.round++;
  hero.energy = 5; draw(hero, 2);
  state.heroPlayed = []; state.heroCombos = new Set();
  state.busy = false;
  log(`Round ${state.round}. Your ember refills to 5. ${aiIntentText(foe, state.mode)}`);
  render();
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function endGame(won) {
  state.over = true; state.busy = false;
  $('end-emblem').textContent = won ? '▲' : '◆';
  $('end-title').textContent = won ? 'You Win!' : 'You Lose';
  $('end-text').textContent = won
    ? "Vex's embers scatter into the night. The arena is yours."
    : 'Your embers fade. Vex keeps the arena — this time.';
  $('end-stats').textContent = `Rounds ${state.round} · Cards played ${state.stats.played} · Combos ${state.stats.combos} · Damage dealt ${state.stats.damage}`;
  $('end-screen').classList.remove('hidden');
  won ? sfx.win() : sfx.lose();
  render();
  return true;
}

function startGame(showTitle) {
  state.hero = newMage(); state.foe = newMage();
  state.round = 1; state.busy = false; state.over = false;
  state.heroPlayed = []; state.foePlayed = [];
  state.heroCombos = new Set(); state.foeCombos = new Set();
  state.stats = { played: 0, combos: 0, damage: 0 };
  state.mode = AI_MODES[Math.floor(rng() * AI_MODES.length)];
  draw(state.hero, 5); draw(state.foe, 5);
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.toggle('hidden', !showTitle);
  log('Your turn. Play cards, then end your turn.');
  render();
}

// Deterministic showcase states for screenshots: #cover #title #win #loss
function showcase(hash) {
  startGame(false);
  const { hero, foe } = state;
  if (hash === '#title') {
    $('title-cards').innerHTML = '';
    for (const id of ['cinder', 'hail', 'tempest', 'elder']) $('title-cards').appendChild(cardElement(cardById(id)));
    $('title-screen').classList.remove('hidden');
    return;
  }
  hero.hand = ['cinder', 'torch', 'shard', 'gale', 'sprout'].map((id) => ({ ...cardById(id) }));
  foe.hand = ['pyre', 'glacier', 'spark', 'thorn', 'hail'].map((id) => ({ ...cardById(id) }));
  hero.life = 16; foe.life = 11; hero.shield = 3; foe.shield = 0; hero.energy = 2;
  hero.deck = hero.deck.slice(0, 18); foe.deck = foe.deck.slice(0, 19);
  state.round = 4; state.mode = 'Combo-hunter';
  state.heroPlayed = [{ ...cardById('cinder') }, { ...cardById('torch') }];
  state.stats = { played: 9, combos: 2, damage: 21 };
  log('Combo! Cinder + Torch burn Vex down to 11 life. Two ember left — Guard, or end the turn?');
  render();
  banner('◆ COMBO! CINDER + TORCH: +2 BURN');
  clearTimeout(banner.timer);
  if (hash === '#win') { foe.life = 0; endGame(true); }
  if (hash === '#loss') { hero.life = 0; foe.life = 6; endGame(false); }
}

$('deal-btn').addEventListener('click', () => { $('title-screen').classList.add('hidden'); tone(660, .15); });
$('help-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
$('help-close').addEventListener('click', () => $('help-screen').classList.add('hidden'));
$('restart-btn').addEventListener('click', () => startGame(false));
$('rematch-btn').addEventListener('click', () => startGame(false));
$('end-btn').addEventListener('click', endTurn);
$('guard-btn').addEventListener('click', guardAction);
$('sound-btn').addEventListener('click', (e) => { state.sound = !state.sound; e.target.textContent = `Sound: ${state.sound ? 'on' : 'off'}`; });
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') playHeroCard(Number(e.key) - 1);
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key.toLowerCase() === 'g') guardAction();
  else if (e.key.toLowerCase() === 'h') $('help-screen').classList.toggle('hidden');
  else if (e.key.toLowerCase() === 'r') startGame(false);
});

const hash = location.hash;
if (['#cover', '#title', '#win', '#loss'].includes(hash)) showcase(hash);
else startGame(true);
