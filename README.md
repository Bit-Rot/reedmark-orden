# Reedmark · Orden

[Play Orden on GitHub Pages](https://bit-rot.github.io/reedmark-orden/)

Orden is a positional variant of [Reedmark Fixed Five](https://github.com/Bit-Rot/reedmark-five). Choose Orden or Moth, take five dice through the hex campaign, and permanently imprint their faces with rewards from fights, shops, and events. Moth brings back Lampheart and the original Burn, Frenzy, and sequencing catalogue.

## Playing a turn

- Drag a rolled die into the row to keep it. Move, swap, or release newly placed dice before rerolling. **Reroll** locks each die already in the row into its slot, and dice placed after that can still move until the next reroll or Commit. With a keyboard, focus a die and press **1–5**. Each turn starts with two base rerolls.
- **Commit** fills open slots with the remaining dice and locks the row. Tap a committed die to play an untargeted face or choose its target. You can also drag a targeted die onto its target. Play in any order and end the turn when ready.
- Enemy indicators sit above the enemy that will use them. Ordinary attacks and Block affect the usual HP and Block pools. A number on an indicator identifies a particular slot threatened by an ability.

## Enemy dice and hazards

Campaign fights field two to four enemies, each with its own six-face die. Some faces combine an attack, Block, or Power with a hazard. Stronger faces can mark two slots in the same roll. Dark die faces above enemies show their rolled actions.

- Slot hazards can deal damage when played into, forbid play, reduce pips, petrify the played face, or replace it with a self-damage cantrip. The enemy shows which slot it picked before you commit. Some hazards favor the middle or ends. Others pick any slot.
- Some enemies target a die directly and can petrify or corrupt several faces or add Pain. Petrified faces are blank for the fight. Corrupted faces hurt you when rolled. A Pain face hurts you when played.
- Bypass lets a die ignore every hazard in its slot. Direct die effects such as Pain still apply. Ordinary incoming damage is absorbed by shared Block.

## Orden’s dice

Each starter die has 4 pips on Left, 3 on Mid, 2 on Top and Bottom, and 1 on Right and Rightmost. Four dice use plain Damage and Block. Signal’s Top face is 2 Damage with Anchor +2.

| Keyword | What placement changes |
| --- | --- |
| Haste | Play Haste first. The unspent die immediately to its right resolves twice when played. Growth and play history count the die once. |
| Brace | Gives +2 Block to each adjacent die that makes Block. Both sides can support the same die. |
| Pair | Adds +2 to the primary effect if either neighbor has the same primary effect type. |
| Anchor | Adds its bonus to the primary effect in slot 1 or 5. Most imprint faces get +3. |
| Center | Adds +3 to the primary effect in slot 3. |
| Flank | Adds +3 between a Damage die and a Block die. Two-Front Standard raises this to +4 and adds Pair. |
| Bypass | Play from a hazardous slot and ignore its effects. |

The 20 imprints are spread across 7 common, 8 uncommon, and 5 rare rewards. March Whistle and Relay Lantern build around Haste. Rank Pin, Wedge Blade, and Two-Front Standard reward connected formations. Watch Plate and Gatehouse support defenses that answer slot hazards. Mirror Buckle, Hearth Nail, and Point Banner bring back Echo, After Burn, and Full-HP strikes from Moth’s sequencing kit.

The complete [imprint table](docs/Items.md) and [face definitions](docs/Dice%20Faces.md) are generated from `data/items.json` and `data/faces.json`. Orden’s five starting dice are in `data/dice.json`.

## Imprint pip budgets

A Damage or Block pip counts as 1. An imprint targets roughly twice the starter pips on the physical face it replaces. Start at 1.75× for one face, add 0.15× for each extra face, then add 0.10× for uncommon or 0.20× for rare. Aim to stay within about one estimated pip of the item’s total budget, with room to trade power between its faces. Divide the total gain over the replaced starter faces by six to estimate the gain per roll.

| Effect | Estimated contribution |
| --- | --- |
| Anchor, Pair, Center, Flank | 75%, 65%, 60%, and 45% of the stated bonus, respectively. |
| Bypass | +1.3 for making a threatened slot usable or saving its die from a penalty. |
| Brace | 90% of the bonus for one neighbor, reflecting how often it finds adjacent Block. |
| Haste | +2.25, roughly a 65% chance to repeat a useful 3.5-pip face. |
| Echo | 60% of the gap up to a 5-pip predecessor. A stronger printed face adds no Echo premium. |
| Full-HP strike, After Burn | 55% of printed damage and 40% of the stated bonus, respectively. |
| Burn, Weak, Heal | +1.5 per Burn or Weak stack and +1.4 per HP healed. |
| Exert | −2 for losing a die on the next turn. |

For example, Trail Sabre is 4 Damage plus 0.75 × 3 for Anchor, or 6.25 estimated pips against a 7-pip budget for a one-face common Left imprint. The estimate assumes a planned row with opportunities to activate conditional effects.

Run `npm run balance -- items` for every imprint’s estimated face values, budget, and gain per roll. Use `npm run balance -- face orden-rally 1` to score an individual face with 1 printed pip. The same estimator covers camp upgrades and the other supported face effects in `scripts/face-value.ts`.

## Development

Use Node 22.12 or later in the Docker checkout.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build:orden
```

Add `?seed=231` to replay the same start in a separate, unsaved run. Use `npm run balance -- 24 fixed cautious` for seeded Orden campaign simulations, or append `moth` to simulate Moth. Install Playwright Chromium with `npx playwright install --with-deps chromium`, then run `npm run test:browser -- tests/browser/orden.spec.ts`.

Run `npm run docs` after editing the catalogue. GitHub Actions builds and publishes `dist/orden` to GitHub Pages from `main`.
