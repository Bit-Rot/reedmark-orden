import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ITEMS } from '../src/content.ts';
import { aimPlacedDie, endTurn, formationPreview, newLinearRun, placeDie, reroll, restoreSave, rollFace, setHold } from '../src/game.ts';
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
  for (let count = 0; count < 3; count++) assert(reroll(state));
  assert.deepEqual(rollFace(state, combat.rolls[0]), locked);
  assert.deepEqual(restoreSave(structuredClone(state), 'fixed', true)?.combat?.formation, combat.formation);
  assert.equal(placeDie(state, 'd1', 1), true);
});

test('Haste repeats only the next slot, honors aiming, and counts one Growth use', () => {
  const { state, combat } = battle();
  state.dice[1].upgrades = { left: [{ keyword: 'growth', x: 1 }] };
  placeDie(state, 'd4', 0);
  placeDie(state, 'd1', 1);
  placeDie(state, 'd0', 3);
  aimPlacedDie(state, 'd1', combat.enemies[1].id);
  const before = structuredClone(state);
  const preview = formationPreview(state)!;
  assert.deepEqual(state, before);
  assert.equal(preview.slots[1]?.repeat, true);
  assert.equal(preview.slots[3]?.repeat, false);
  assert.equal(amount(preview, 1), 4); // Pair with the Haste Damage face.
  assert.equal(preview.enemies[1].hp, 72);
  assert(endTurn(state));
  assert.equal(combat.enemies[1].hp, 72);
  assert.equal(combat.grown['d1:left'], 1);
  assert(combat.formation!.every(slot => slot === null));
  assert.equal(placeDie(state, 'd4', 0), true);
  assert.equal(placeDie(state, 'd1', 2), true);
  assert.equal(formationPreview(state)!.slots[2]?.repeat, false);
});

test('Brace applies on both sides, and an opposite attack grants two additional slot-specific Block', () => {
  const { state, combat } = battle();
  const hit: Combat['intents'][number] = { owner: combat.enemies[0].id, move: 'hit', value: 16 };
  combat.intents[1] = hit;
  combat.rolls[2].slot = 'top'; // Brace
  combat.rolls[3].slot = 'right'; // Brace
  combat.rolls[4].slot = 'right'; // Plain Block
  placeDie(state, 'd2', 0);
  placeDie(state, 'd3', 2);
  placeDie(state, 'd4', 1);
  const both = formationPreview(state)!;
  assert.equal(amount(both, 1), 6);
  assert.equal(both.aligned[1], 2);
  assert.equal(both.damage, 4);
  assert(endTurn(state));
  assert.equal(state.hp, 40);
});

test('Anchor, Center, Flank and Intercept reward their own positions', () => {
  const { state, combat } = battle();
  combat.rolls[1].slot = 'top'; // Flank
  combat.rolls[3].slot = 'far'; // Intercept
  combat.intents[2] = { owner: combat.enemies[0].id, move: 'hit', value: 4 };
  placeDie(state, 'd0', 0); // Anchor
  placeDie(state, 'd1', 1);
  placeDie(state, 'd3', 2);
  combat.rolls[2].slot = 'far'; // Center
  placeDie(state, 'd2', 4); // Outside center.
  const result = formationPreview(state)!;
  assert.deepEqual([0, 1, 2, 3, 4].map(index => amount(result, index)), [5, 5, 4, undefined, 1]);
  assert.equal(result.aligned[2], 2);
});

test('Orden has the same item rarity distribution as Moth', () => {
  for (const [rarity, count] of [['common', 7], ['uncommon', 8], ['rare', 5]] as const) {
    assert.equal(Object.values(ITEMS).filter(item => item.rewardCharacter === 'orden' && item.rarity === rarity).length, count);
  }
});
