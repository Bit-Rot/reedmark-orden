import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { newLinearRun } from '../../src/game.ts';

const slot = (page: Page, index: number) => page.locator(`[data-socket="${index}"]`);
const die = (page: Page, id: string) => page.locator(`button[data-die="${id}"]`);

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Cannot find drag position');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function mouseDrag(page: Page, source: Locator, target: Locator) {
  const start = await center(source);
  const end = await center(target);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

async function loadBattle(page: Page) {
  const state = newLinearRun('fixed', 231, 'orden');
  const combat = state.combat!;
  const owner = combat.enemies[0].id;
  combat.intents = combat.intents.map((intent, index) =>
    index === 1 ? { owner, move: 'hit', value: 8 } : { ...intent, move: 'wait', value: 0 });
  for (const roll of combat.rolls) roll.slot = 'left';
  await page.addInitScript(save => {
    if (!localStorage.getItem('reedmark:orden:v1')) localStorage.setItem('reedmark:orden:v1', JSON.stringify(save));
  }, state);
  await page.goto('/?character=orden&route=linear');
  await expect(page.locator('[data-world-die]')).toHaveCount(5);
}

test('drag locks arbitrary slots, click does not place, aim and reroll preserve placement', async ({ page }) => {
  await loadBattle(page);
  const attacker = page.locator('[data-actor="gnat-a"]');
  await expect(attacker).toHaveAccessibleDescription('Slot 2, 8 Damage');
  await expect(attacker.locator('.intent--hit .actor-intent-slot')).toHaveText('2');
  await expect(attacker.locator('.intent--hit .chip--hit')).toHaveText('8');
  await expect(page.getByText('Enemy actions', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Slot 2, Mire Gnat 1 · 8 Damage' })).toBeVisible();
  await die(page, 'd0').click();
  await expect(die(page, 'd0')).toHaveAttribute('data-world-die', 'd0');
  await mouseDrag(page, die(page, 'd0'), slot(page, 4));
  await expect(slot(page, 4).locator(die(page, 'd0'))).toHaveAccessibleName(/5 Damage/);
  await page.locator('[data-actor="gnat-b"]').click();
  await expect(slot(page, 4).locator(die(page, 'd0'))).toHaveAccessibleName(/aiming at Mire Gnat/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('reedmark:orden:v1')!).combat.formation[4].targetId)).toBe('gnat-b');

  await mouseDrag(page, die(page, 'd2'), slot(page, 4));
  await expect(die(page, 'd2')).toHaveAttribute('data-world-die', 'd2');
  await mouseDrag(page, die(page, 'd0'), slot(page, 0));
  await expect(slot(page, 4).locator(die(page, 'd0'))).toBeVisible();
  await die(page, 'd2').focus();
  await page.keyboard.press('2');
  await expect(slot(page, 1).locator(die(page, 'd2'))).toHaveAccessibleName(/4 Block/);
  await expect(page.getByRole('img', { name: /Slot 2.*2 matched Block/ })).toBeVisible();

  for (let count = 3; count > 0; count--) await page.getByRole('button', { name: `Reroll, ${count} left` }).click();
  await expect(page.getByRole('button', { name: 'Reroll, 0 left' })).toBeDisabled();
  await page.reload();
  await expect(slot(page, 4).locator(die(page, 'd0'))).toBeVisible();
  await expect(slot(page, 1).locator(die(page, 'd2'))).toBeVisible();
  await mouseDrag(page, die(page, 'd4'), slot(page, 3));
  await expect(slot(page, 4).locator(die(page, 'd0'))).toBeVisible();
  await page.getByRole('button', { name: 'Resolve turn' }).click();
  await expect(page.locator('[data-threat]')).toContainText('Turn 2');
  await expect(page.locator('[data-world-die]')).toHaveCount(5);
});

test('tap leaves a die loose and a touch drag seats it on a narrow phone', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await loadBattle(page);
    const attack = page.locator('[data-actor="gnat-a"] .intent--hit');
    await expect(attack).toBeVisible();
    const badge = (await attack.boundingBox())!;
    const enemy = (await page.locator('[data-actor="gnat-a"] .actor-caption').boundingBox())!;
    expect(badge.y + badge.height).toBeLessThan(enemy.y);
    expect(badge.x + badge.width).toBeLessThanOrEqual(320);
    const source = die(page, 'd2');
    await source.tap();
    await expect(source).toHaveAttribute('data-world-die', 'd2');
    await expect(page.getByRole('tooltip')).toContainText('when a living enemy attacks in this slot');
    const start = await center(source);
    const end = await center(slot(page, 1));
    const session = await context.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    for (let step = 1; step <= 6; step++) {
      const x = start.x + (end.x - start.x) * step / 6;
      const y = start.y + (end.y - start.y) * step / 6;
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(slot(page, 1).locator(source)).toHaveAccessibleName(/4 Block/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    await context.close();
  }
});
