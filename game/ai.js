// Vex, the Ash Oracle: three readable personalities. She scores every
// affordable card (power + surge + combo + effect value), plays the best
// while it is worth it, and telegraphs her intent so you can counter her.
import { COMBOS, comboKey } from './cards.js';

export const AI_MODES = ['Aggressor', 'Combo-hunter', 'Guardian'];

export function scoreCardForAi(card, foe, hero, playedThisTurn, mode) {
  let score = card.power;
  const sameSuit = playedThisTurn.filter((c) => c.suit === card.suit).length;
  if (sameSuit >= 1) score += 1;
  if (card.pair && playedThisTurn.some((c) => c.id === card.pair)) score += 2.5;
  if (card.effect === 'burn') score += card.amount;
  if (card.effect === 'draw') score += 1.2;
  if (card.effect === 'stun') score += 2;
  if (card.effect === 'heal') score += foe.life < 12 ? card.amount * 0.8 : 0.4;
  if (card.effect === 'guard') score += foe.life < 12 ? card.amount * 0.7 : 0.3;
  if (mode === 'Aggressor') score += card.power * 0.35;
  if (mode === 'Combo-hunter' && card.pair) score += 1.1;
  if (mode === 'Guardian' && (card.effect === 'guard' || card.effect === 'heal')) score += 1.4;
  if (hero.life <= card.power + (card.effect === 'burn' ? card.amount : 0)) score += 10;
  return score;
}

export function chooseAiPlay(foe, hero, playedThisTurn, mode, rng) {
  let best = null;
  let bestScore = 1.6;
  for (const card of foe.hand) {
    if (card.cost > foe.energy) continue;
    const score = scoreCardForAi(card, foe, hero, playedThisTurn, mode) + (rng() - 0.5);
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

export function aiIntentText(foe, mode) {
  const suits = {};
  for (const card of foe.hand) suits[card.suit] = (suits[card.suit] || 0) + 1;
  const pairHeld = foe.hand.some((c) => c.pair && foe.hand.some((d) => d.id === c.pair));
  if (pairHeld) return 'Vex is holding a combo pair…';
  const topSuit = Object.entries(suits).sort((a, b) => b[1] - a[1])[0];
  if (topSuit && topSuit[1] >= 3) return `Vex is saving ${topSuit[0][0].toUpperCase() + topSuit[0].slice(1)} cards for a surge…`;
  if (foe.life <= 8) return 'Vex is wounded and looking to heal…';
  if (mode === 'Aggressor') return 'Vex wants a fast burn…';
  if (mode === 'Guardian') return 'Vex is guarding her embers…';
  return 'Vex is hunting a combo…';
}

export function comboFor(playedIds) {
  for (let i = 0; i < playedIds.length; i++)
    for (let j = i + 1; j < playedIds.length; j++) {
      const hit = COMBOS[comboKey(playedIds[i], playedIds[j])];
      if (hit) return hit;
    }
  return null;
}
