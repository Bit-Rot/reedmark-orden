import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ITEMS } from '../src/content.ts';
import { commitRoll, endTurn, newLinearRun, placeDie, play, restoreSave, starterRelicFor, usesFormation } from '../src/game.ts';

test('Moth uses the formation rules with Lampheart and Moth rewards in Orden', () => {
  const state = newLinearRun('fixed', 231, 'moth', true);
  const combat = state.combat!;
  assert(usesFormation(state));
  assert.equal(combat.rerolls, 2);
  assert.equal(starterRelicFor(state)?.name, 'Lampheart');
  assert.equal(combat.frenzy, 0);
  assert(placeDie(state, 'd2', 4));
  assert.equal(restoreSave(structuredClone(state), 'fixed', true)?.combat?.formation?.[4]?.dieId, 'd2');
  combat.rolls[2].slot = 'left';
  assert(commitRoll(state));
  assert.equal(combat.formation?.filter(Boolean).length, 5);
  assert(play(state, 'd2', { kind: 'self' }));
  assert.equal(combat.burn, 1);
  for (const enemy of combat.enemies) enemy.seep = enemy.hp;
  assert(endTurn(state));
  assert.equal(state.phase, 'reward');
  assert.equal(state.offers.length, 3);
  assert(state.offers.every(offer => offer.kind === 'item' && ITEMS[offer.id].rewardCharacter === 'moth'));
});
