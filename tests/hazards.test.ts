import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMPAIGN_FIGHTS } from '../src/campaign-content.ts';
import { newLinearRun } from '../src/game.ts';
import {
  applyDirectHazard, applySlotAfterUse, dieHazards, faceHazard, painValue, planHazard,
  playHazardDamage, slotHazards, slotLocked, slotPipPenalty,
} from '../src/hazards.ts';
import type { Combat, EnemyHazard } from '../src/model.ts';

function fixture(): Combat {
  const combat = newLinearRun('fixed', 231, 'orden').combat!;
  combat.intents = [];
  return combat;
}

function telegraph(combat: Combat, ...hazards: EnemyHazard[]): void {
  const owner = combat.enemies[0].id;
  combat.intents = hazards.map(hazard => ({ owner, move: 'wait', value: 0, hazard }));
}

test('slot hazards support exact, edge, and random targeting', () => {
  const combat = fixture();
  const ids = combat.rolls.map(roll => roll.dieId);
  const last = (size: number) => size - 1;
  const random = () => 1;
  const seal = planHazard({ kind: 'lock', value: 0, targeting: 'center' }, ids, () => {
    throw new Error('The aimed center slot needs no random draw');
  }, combat)!;
  const trap = planHazard({ kind: 'trap', value: 2, targeting: 'edge' }, ids, last, combat)!;
  const drain = planHazard({ kind: 'drain', value: 1 }, ids, random, combat)!;
  assert.deepEqual(seal, { kind: 'lock', value: 0, position: 2 });
  assert.deepEqual(trap, { kind: 'trap', value: 2, position: 4 });
  assert.deepEqual(drain, { kind: 'drain', value: 1, position: 1 });
  telegraph(combat, seal, trap, drain);

  assert.equal(slotLocked(combat, 2), true);
  assert.equal(slotPipPenalty(combat, 1), 1);
  assert.equal(playHazardDamage(combat, 4, ids[0]), 2);
  combat.enemies[0].hp = 0;
  assert.equal(slotLocked(combat, 2), false);
  assert.equal(slotPipPenalty(combat, 1), 0);
  assert.equal(playHazardDamage(combat, 4, ids[0]), 0);
});

test('on-use hazards affect the rolled physical face even when the play defeats their source', () => {
  const combat = fixture();
  const roll = combat.rolls[0];
  roll.slot = 'top';
  telegraph(combat, { kind: 'petrifyOnUse', value: 0, position: 1 });
  const triggered = slotHazards(combat, 1);
  assert.equal(faceHazard(combat, roll.dieId, 'top'), undefined);

  combat.enemies[0].hp = 0;
  applySlotAfterUse(combat, 1, roll, triggered);
  assert.deepEqual(faceHazard(combat, roll.dieId, 'top'), { kind: 'petrified' });
  assert.equal(faceHazard(combat, roll.dieId, 'left'), undefined);

  combat.enemies[0].hp = 8;
  roll.slot = 'left';
  telegraph(combat, { kind: 'corruptOnUse', value: 2, position: 1 });
  applySlotAfterUse(combat, 1, roll);
  assert.deepEqual(faceHazard(combat, roll.dieId, 'left'), { kind: 'corrupted', value: 2 });
});

test('direct hazards choose distinct unmarked faces and Pain combines with slot damage', () => {
  const combat = fixture();
  const die = combat.rolls[0].dieId;
  const first = () => 0;
  const petrify = planHazard({ kind: 'petrifyDice', value: 0 }, [die], first, combat)!;
  assert.deepEqual(petrify, { kind: 'petrifyDice', value: 0, dieId: die, faces: ['left', 'center'] });
  telegraph(combat, petrify);
  assert.deepEqual(dieHazards(combat, die), [petrify]);
  assert.equal(faceHazard(combat, die, 'left'), undefined);
  applyDirectHazard(combat, petrify);

  const corrupt = planHazard({ kind: 'corruptDice', value: 2, count: 3 }, [die], first, combat)!;
  assert.deepEqual(corrupt, { kind: 'corruptDice', value: 2, dieId: die, faces: ['right', 'far', 'top'] });
  applyDirectHazard(combat, corrupt);
  assert.deepEqual(faceHazard(combat, die, 'left'), { kind: 'petrified' });
  assert.deepEqual(faceHazard(combat, die, 'top'), { kind: 'corrupted', value: 2 });
  assert.equal(faceHazard(combat, die, 'bottom'), undefined);

  const pain = planHazard({ kind: 'pain', value: 1 }, [die], first, combat)!;
  applyDirectHazard(combat, pain);
  assert.equal(painValue(combat, die), 1);
  telegraph(combat, { kind: 'trap', value: 2, position: 0 });
  assert.equal(playHazardDamage(combat, 0, die), 3);
  assert.equal(planHazard({ kind: 'pain', value: 1 }, [die], first, combat), undefined);
});

test('the campaign mixes all eight hazards into the ordinary enemy dice', () => {
  const attacks = Object.values(CAMPAIGN_FIGHTS).flatMap(fight =>
    [...fight.dice, ...(fight.phaseTwo ?? [])].flatMap(die => die.faces));
  const kinds = [...new Set(attacks.flatMap(face => face[2] ? [face[2].kind] : []))].sort();
  assert.deepEqual(kinds, ['corruptDice', 'corruptOnUse', 'drain', 'lock', 'pain', 'petrifyDice', 'petrifyOnUse', 'trap']);
  assert(attacks.some(face => face[0] === 'hit' && !face[2]));
});
