import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS, DICE, ITEMS } from '../src/content.ts';
import { STARTER_PIPS, estimateImprint } from '../scripts/face-value.ts';
import { aimPlacedDie, endTurn, formationPreview, newLinearRun, placeDie, reroll, restoreSave, rollFace, setHold } from '../src/game.ts';
import { SLOTS } from '../src/model.ts';
import type { Combat } from '../src/model.ts';

function battle() {
  const state = newLinearRun('fixed', 231, 'orden');
  const combat = state.combat!;
  for (const enemy of combat.enemies) {
    enemy.hp = enemy.maxHp = 80;
    enemy.guard = 0;
  }
  combat.intents = combat.intents.map(intent => ({ ...intent, move: 'wait', value: 0 }));
  for (const roll of combat.rolls) roll.slot = 'left';
  return { state, combat };
}

const amount = (preview: NonNullable<ReturnType<typeof formationPreview>>, position: number) =>
  preview.slots[position]?.face.parts[0].value;

test('each die can commit to any open position exactly once, surviving rerolls and save restore', () => {
  const { state, combat } = battle();
  assert.equal(placeDie(state, 'd0', -1), false);
  assert.equal(placeDie(state, 'd0', 5), false);
  assert.equal(placeDie(state, 'd0', 4), true);
  assert.equal(placeDie(state, 'd1', 4), false);
  assert.equal(placeDie(state, 'd0', 0), false);
  assert.equal(setHold(state, 'd0', false), false);
  assert.equal(aimPlacedDie(state, 'd0', combat.enemies[1].id), true);
  const locked = rollFace(state, combat.rolls[0]);
  assert.equal(combat.rerolls, 2);
  assert(reroll(state));
  assert(reroll(state));
  assert.equal(reroll(state), false);
  assert.deepEqual(rollFace(state, combat.rolls[0]), locked);
  assert.deepEqual(restoreSave(structuredClone(state), 'fixed', true)?.combat?.formation, combat.formation);
  assert.equal(placeDie(state, 'd1', 1), true);
});

test('Haste repeats only the next slot, honors aiming, and counts one Growth use', () => {
  const { state, combat } = battle();
  combat.rolls[4].slot = 'bottom';
  state.dice[4].imprints.bottom = 'march-whistle';
  combat.rolls[1].slot = 'right';
  state.dice[1].imprints.right = 'march-whistle';
  state.dice[1].upgrades = { right: [{ keyword: 'growth', x: 1 }] };
  placeDie(state, 'd4', 0);
  placeDie(state, 'd1', 1);
  placeDie(state, 'd0', 2);
  aimPlacedDie(state, 'd1', combat.enemies[1].id);
  const before = structuredClone(state);
  const preview = formationPreview(state)!;
  assert.deepEqual(state, before);
  assert.equal(preview.slots[1]?.repeat, true);
  assert.equal(preview.slots[2]?.repeat, false);
  assert.equal(amount(preview, 1), 3); // Pair with the Damage face on its right.
  assert.equal(preview.enemies[1].hp, 74);
  assert(endTurn(state));
  assert.equal(combat.enemies[1].hp, 74);
  assert.equal(combat.grown['d1:right'], 1);
  assert(combat.formation!.every(slot => slot === null));
  assert.equal(combat.rerolls, 2);
  combat.rolls[4].slot = 'bottom';
  assert.equal(placeDie(state, 'd4', 0), true);
  assert.equal(placeDie(state, 'd1', 2), true);
  assert.equal(formationPreview(state)!.slots[2]?.repeat, false);
});

test('Brace applies on both sides, and an opposite attack grants two additional slot-specific Block', () => {
  const { state, combat } = battle();
  const hit: Combat['intents'][number] = { owner: combat.enemies[0].id, move: 'hit', value: 16 };
  combat.intents[1] = hit;
  combat.rolls[2].slot = 'far';
  combat.rolls[3].slot = 'far';
  state.dice[2].imprints.far = 'watch-plate';
  state.dice[3].imprints.far = 'watch-plate';
  combat.rolls[4].slot = 'bottom'; // Plain Block
  placeDie(state, 'd2', 0);
  placeDie(state, 'd3', 2);
  placeDie(state, 'd4', 1);
  const both = formationPreview(state)!;
  assert.equal(amount(both, 1), 6);
  assert.equal(both.aligned[1], 2);
  assert.equal(both.damage, 6);
  assert(endTurn(state));
  assert.equal(state.hp, 38);
});

test('Anchor, Center, Flank and Intercept reward their own positions', () => {
  const { state, combat } = battle();
  combat.rolls[4].slot = 'top'; // Starter Anchor
  combat.rolls[1].slot = 'right';
  state.dice[1].imprints.right = 'wedge-blade'; // Flank
  combat.rolls[3].slot = 'top';
  state.dice[3].imprints.top = 'watch-plate'; // Intercept
  combat.rolls[2].slot = 'bottom';
  state.dice[2].imprints.bottom = 'lit-signal'; // Center
  combat.intents[2] = { owner: combat.enemies[0].id, move: 'hit', value: 4 };
  placeDie(state, 'd4', 0);
  placeDie(state, 'd1', 1);
  placeDie(state, 'd3', 2);
  placeDie(state, 'd2', 4); // Outside center.
  const result = formationPreview(state)!;
  assert.deepEqual([0, 1, 2, 3, 4].map(index => amount(result, index)), [4, 4, 4, undefined, 2]);
  assert.equal(result.aligned[2], 2);
});

test('Orden has the same item rarity distribution as Moth', () => {
  for (const [rarity, count] of [['common', 7], ['uncommon', 8], ['rare', 5]] as const) {
    assert.equal(Object.values(ITEMS).filter(item => item.rewardCharacter === 'orden' && item.rarity === rarity).length, count);
  }
});

test('Orden starts with the pip curve on every die and a single Anchor face', () => {
  const dice = CHARACTERS.find(hero => hero.id === 'orden')!.starterDice;
  const modifiers: string[][] = [];
  for (const template of dice) {
    const faces = DICE[template].faces;
    for (const slot of SLOTS) assert.equal(faces[slot].parts[0].value, STARTER_PIPS[slot], template + ' ' + slot);
    modifiers.push(SLOTS.flatMap(slot => faces[slot].parts.slice(1).map(part => part.kind)));
  }
  assert.deepEqual(modifiers, [[], [], [], [], ['anchor']]);
});

test('an old Orden save keeps its committed row and spent rerolls under the two-roll limit', () => {
  const { state, combat } = battle();
  placeDie(state, 'd0', 3);
  delete combat.baseRerolls;
  combat.rerolls = 2; // One of the old three rerolls was spent.
  const migrated = restoreSave(structuredClone(state), 'fixed', true)!;
  assert.deepEqual(migrated.combat?.formation, combat.formation);
  assert.equal(migrated.combat?.rerolls, 1);
  assert.equal(restoreSave(structuredClone(migrated), 'fixed', true)?.combat?.rerolls, 1);
});

test('Orden imprints stay close to the face budgets and favor wider coverage', () => {
  const gains: number[][] = [[], [], []];
  for (const item of Object.values(ITEMS).filter(item => item.rewardCharacter === 'orden')) {
    const report = estimateImprint(item);
    assert(Math.abs(report.estimate - report.budget) <= 1, item.name);
    for (const face of report.faces) assert(Math.abs(face.estimate - face.target) <= 1.25, item.name + ' ' + face.slot);
    gains[report.faces.length - 1].push(report.gainPerRoll);
  }
  assert(Math.min(...gains[1]) > Math.max(...gains[0]));
  assert(Math.min(...gains[2]) > Math.max(...gains[1]));
});
