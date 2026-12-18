// Emberfall card catalogue: four suits told apart by colour AND shape,
// twelve original cards, three named combo pairs.
export const SUITS = {
  flame:   { name: 'Flame',   shape: '▲', color: '#ff5a3c', soft: '#3a1710' },
  frost:   { name: 'Frost',   shape: '■', color: '#4db8ff', soft: '#0f2a3d' },
  storm:   { name: 'Storm',   shape: '⚡', color: '#ffd23c', soft: '#3a2f08' },
  verdant: { name: 'Verdant', shape: '●', color: '#4ade80', soft: '#10301c' },
};

export const CARD_POOL = [
  { id: 'cinder',  name: 'Cinder',      suit: 'flame',   cost: 1, power: 2, effect: 'burn',  amount: 1, text: 'Burn 1 more',      pair: 'torch' },
  { id: 'torch',   name: 'Torch',       suit: 'flame',   cost: 2, power: 3, effect: 'burn',  amount: 1, text: 'Burn 1 more',      pair: 'cinder' },
  { id: 'pyre',    name: 'Pyre Lord',   suit: 'flame',   cost: 4, power: 6, effect: 'none',  amount: 0, text: 'Raw fire',         pair: null },
  { id: 'shard',   name: 'Frost Shard', suit: 'frost',   cost: 1, power: 2, effect: 'draw',  amount: 1, text: 'Draw 1 card',      pair: 'hail' },
  { id: 'hail',    name: 'Hailstorm',   suit: 'frost',   cost: 3, power: 4, effect: 'stun',  amount: 1, text: 'Stun: foe skips a play', pair: 'shard' },
  { id: 'glacier', name: 'Glacier',     suit: 'frost',   cost: 3, power: 3, effect: 'guard', amount: 4, text: 'Gain 4 shield',    pair: null },
  { id: 'spark',   name: 'Spark',       suit: 'storm',   cost: 1, power: 2, effect: 'draw',  amount: 1, text: 'Draw 1 card',      pair: 'gale' },
  { id: 'gale',    name: 'Gale Rider',  suit: 'storm',   cost: 2, power: 3, effect: 'none',  amount: 0, text: 'Swift strike',     pair: 'spark' },
  { id: 'tempest', name: 'Tempest',     suit: 'storm',   cost: 5, power: 8, effect: 'none',  amount: 0, text: 'The sky falls',    pair: null },
  { id: 'sprout',  name: 'Sprout',      suit: 'verdant', cost: 1, power: 1, effect: 'heal',  amount: 3, text: 'Heal 3 life',      pair: null },
  { id: 'thorn',   name: 'Thornwall',   suit: 'verdant', cost: 2, power: 2, effect: 'guard', amount: 3, text: 'Gain 3 shield',    pair: null },
  { id: 'elder',   name: 'Elder Oak',   suit: 'verdant', cost: 4, power: 5, effect: 'heal',  amount: 4, text: 'Heal 4 life',      pair: null },
];

export const COMBOS = {
  'cinder+torch': { label: 'CINDER + TORCH: +2 BURN', burn: 2, power: 0, stun: 0 },
  'hail+shard':   { label: 'FROST SHARD + HAIL: STUN', burn: 0, power: 0, stun: 1 },
  'gale+spark':   { label: 'SPARK + GALE: +2 POWER', burn: 0, power: 2, stun: 0 },
};

export function comboKey(a, b) {
  return [a, b].sort().join('+');
}

export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) for (let i = 0; i < 3; i++) deck.push({ ...card, uid: `${card.id}-${i}-${Math.floor(rng() * 1e9)}` });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}
