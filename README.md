# Emberfall — Ember Mage Card Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/E29A/card-game-v1/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/E29A/card-game-v1/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card duel against Vex, the Ash Oracle, built for the make.fun
"Make the best card game" bounty: https://make.fun/bounty/best-card-game-20261218-0000

## How it plays

- Both mages start at 20 life. Each turn you refill to 5 ember and draw 2 cards.
- A card costs its top-left ember and deals its bottom-right power at once,
  plus its effect: Burn, Draw, Heal, Guard (shield) or Stun.
- Four suits told apart by colour and shape: Flame ▲, Frost ■, Storm ⚡, Verdant ●.
- Suit surge: the 2nd and 3rd card of one suit in a turn each gain +1 power.
- Combo pairs (◆ mark): Cinder+Torch +2 burn, Frost Shard+Hail stun,
  Spark+Gale +2 power.
- Guard action: spend 2 ember for 3 shield. Vex telegraphs her intent and
  plays in one of three personalities: Aggressor, Combo-hunter, Guardian.
- Mouse or keys 1–7 play a card, G guard, Space end turn, H help, R restart.
  Synth sound, no audio files, no network, static files only.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Source split by job: `game/cards.js` (catalogue, suits, combos, deck),
`game/ai.js` (Vex's scoring, personalities, intent), `game/main.js`
(duel engine, rendering, sound, input), `game/style.css`, `game/index.html`.
