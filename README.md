# Reedmark · Orden

[Play Orden on GitHub Pages](https://bit-rot.github.io/reedmark-orden/)

Orden is a positional variant of [Reedmark Fixed Five](https://github.com/Bit-Rot/reedmark-five). Choose Orden or Moth, take five dice through the hex campaign, and permanently imprint their faces with rewards from fights, shops, and events. Moth brings back Lampheart and the original Burn, Frenzy, and sequencing catalogue.

## Playing a turn

- Drag a rolled die into the row to keep it. Move, swap, or release newly placed dice before rerolling. **Reroll** locks each die already in the row into its slot, and dice placed after that can still move until the next reroll or Commit. With a keyboard, focus a die and press **1–5**. Each turn starts with two base rerolls.
- **Commit** fills open slots with the remaining dice and locks the row. Tap a committed die to play an untargeted face or choose its target. You can also drag a targeted die onto its target. Play in any order and end the turn when ready.
- Enemy indicators sit above the enemy that will use them. Ordinary attacks and Block affect the usual HP and Block pools. A number on an indicator identifies a particular slot threatened by an ability.

## Enemy dice and hazards

Recover HP by resting at camp, choosing certain events, or defeating a campaign milestone boss. Dice and imprints provide defense during combat.

Campaign fights field two to four enemies, each with its own six-face die. Some faces combine an attack, Block, or Power with a hazard. Stronger faces can mark two slots in the same roll. Dark die faces above enemies show their rolled actions.

- Slot hazards can deal damage when played into, forbid play, reduce pips, petrify the played face, or replace it with a self-damage cantrip. The enemy shows which slot it picked before you commit. Some hazards favor the middle or ends. Others pick any slot.
- Some enemies target a die directly and can petrify or corrupt several faces or add Pain. Petrified faces are blank for the fight. Corrupted faces hurt you when rolled. A Pain face hurts you when played.
- Bypass lets a die ignore every hazard in its slot. Direct die effects such as Pain still apply. Ordinary incoming damage is absorbed by shared Block.

## Orden’s dice

The starter dice follow the 4/3/2/1 pip curve with plain Damage and Block. Signal’s Top face spends some of its budget on placement with 1 Damage and Anchor +2.

| Keyword | What placement changes |
| --- | --- |
| Haste | Play Haste first. The unspent die immediately to its right resolves twice when played. Growth and play history count the die once. |
| Brace | Adds the listed bonus to each adjacent die that makes Block. Both sides can support the same die. |
| Pair | Adds the listed bonus to the primary effect if either neighbor has the same primary effect type. |
| Anchor | Adds its bonus to the primary effect in slot 1 or 5. Most imprint faces get +3. |
| Center | Adds +3 to the primary effect in slot 3. |
| Flank | Adds +3 between a Damage die and a Block die. Two-Front Standard raises this to +4 and adds Pair. |
| Bypass | Play from a hazardous slot and ignore its effects. |

The 20 imprints are spread across 7 common, 8 uncommon, and 5 rare rewards. March Whistle and Relay Lantern build around Haste. Rank Pin, Wedge Blade, and Two-Front Standard reward connected formations. Watch Plate and Gatehouse support defenses that answer slot hazards. Mirror Buckle, Hearth Nail, and Point Banner bring back Echo, After Burn, and Full-HP strikes from Moth’s sequencing kit.

The complete [imprint table](docs/Items.md) and [face definitions](docs/Dice%20Faces.md) are generated from `data/items.json` and `data/faces.json`. Orden’s five starting dice are in `data/dice.json`.

## Enemy encounters

Mire Gnats spread traps across several slots. Mudrunner drains pips while threatening a heavy hit. Reed Wardens seal the center or edges, while Silt Skaters threaten to petrify faces you use. Later encounters mix those roles and add enemies that threaten lasting Pain and corruption. Reed Wardens, Reedbacks, the Ford Matron, and the Floodgate Keeper can gain Block. Other enemies may use their quieter faces to place hazards or wait.

## Imprint pip budgets

Start with 4 pips on Left, 3 on Mid, 2 on Top and Bottom, and 1 on Right and Rightmost. An imprint aims for about twice the base face value, roughly 8/6/4/2. The budget multiplier starts at 1.75× for one edited face, adds 0.15× per additional face, and adds 0.10× for uncommon or 0.20× for rare. Total value matters across the edited faces, so a face can trade strength with another face on the same imprint. Printed Damage and Block each count as 1 pip.

| Effect | Estimated pip value |
| --- | --- |
| Cantrip | Add the printed pips again for the extra activation on a roll. |
| Burn and Self Burn | Sum up to three decaying ticks. Credit 85% of enemy damage and subtract 80% of self damage. |
| Weak and Vulnerable | Count 2 per stack per expected target. |
| Haste and Bypass | Add 3.5 for a repeat and 1.5 for ignoring a slot hazard. |
| Anchor, Pair, Center, and Flank | Count 85%, 80%, 65%, and 65% of the stated bonus. Brace counts 110% for its ability to help both neighbors. |
| Echo | Count 65% of the gap between printed pips and a 5-pip predecessor. |
| Frenzy | Estimate 55% of printed pips for a threshold, 1.5 pips per required stack for Spend, and 2.5 stacks' worth for All. |
| Exhaust and Exert | Subtract 1.5 and 2 respectively for losing future uses. |

`npm run balance -- starters [hero]` audits starter faces. `npm run balance -- items [hero]` shows face estimates, imprint budgets, and gain per roll. `npm run balance -- face <id> [pips]` scores an individual face. These estimates assume a deliberate player with opportunities to trigger combos.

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
