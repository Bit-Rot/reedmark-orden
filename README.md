# Reedmark · Orden

[Play Orden on GitHub Pages](https://bit-rot.github.io/reedmark-orden/)

Orden is a positional variant of [Reedmark Fixed Five](https://github.com/Bit-Rot/reedmark-five). Take five dice through the hex campaign and permanently imprint their faces with rewards from fights, shops, and events.

## Playing a turn

- Drag a rolled die to any open slot. The drop locks both its face and its slot. Reroll changes the dice still on the battlefield. With a keyboard, focus a loose die and press **1–5**.
- Choose an enemy after placing an attack. Select the committed die again to change its target. Untargeted attacks start with the first living enemy, and attacks aimed at a defeated enemy fall back to a living one.
- **Resolve** plays the committed row from slot 1 to 5. Empty slots are skipped and dice left on the battlefield are unused. Enemy actions then resolve in their displayed order. Their slot numbers appear both above each enemy and in the Enemy actions row.
- Block goes into the usual shared pool. If a die makes Block directly across from an enemy attack, it also absorbs up to 2 extra damage from that attack. The slot preview shows this bonus separately. Enemy Damage faces deal +2 in cycle 2 and +5 in cycle 3.

## Orden’s dice

| Keyword | What placement changes |
| --- | --- |
| Haste | The next slot’s die resolves its effects twice. A gap or blank ends the link. Growth and play history count the die once. |
| Brace | Gives +2 Block to each adjacent die that makes Block. Both sides can support the same die. |
| Pair | Adds +2 to the primary effect if either neighbor has the same primary effect type. |
| Anchor | Adds +3 to the primary effect in slot 1 or 5. |
| Center | Adds +3 to the primary effect in slot 3. |
| Flank | Adds +3 between a Damage die and a Block die. Two-Front Standard raises this to +4 and adds Pair. |
| Intercept | Adds +2 Block across from a living enemy’s attack, on top of the normal slot-matching rule. |

The 20 imprints are spread across 7 common, 8 uncommon, and 5 rare rewards. March Whistle and Relay Lantern build around Haste. Rank Pin, Wedge Blade, and Two-Front Standard reward connected formations. Watch Plate and Gatehouse support defenses that answer the enemy row. Mirror Buckle, Hearth Nail, and Point Banner bring back Echo, After Burn, and Full-HP strikes from Moth’s sequencing kit.

The complete [imprint table](docs/Items.md) and [face definitions](docs/Dice%20Faces.md) are generated from `data/items.json` and `data/faces.json`. Orden’s five starting dice are in `data/dice.json`.

## Development

Use Node 22.12 or later in the Docker checkout.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build:orden
```

Add `?seed=231` to replay the same start in a separate, unsaved run. Use `npm run balance -- 24 fixed cautious` for seeded Orden campaign simulations. Install Playwright Chromium with `npx playwright install --with-deps chromium`, then run `npm run test:browser -- tests/browser/orden.spec.ts`.

Run `npm run docs` after editing the catalogue. GitHub Actions builds and publishes `dist/orden` to GitHub Pages from `main`.
