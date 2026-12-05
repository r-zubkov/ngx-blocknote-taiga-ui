import { expect, test, type Locator } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox();
  if (!bounds) {
    throw new Error('Expected a rendered element');
  }
  return bounds;
}

test('filters schema-aware slash commands at the trigger and keeps focus in the editor', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const second = page.getByRole('region', { name: 'Second editor' }).locator('.bn-editor');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');

  await first.press('End');
  await first.pressSequentially(' /');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: /^Heading 1$/ })).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: /^Bullet List$/ })).toBeAttached();
  await expect(panel.getByRole('list').first()).toHaveAccessibleName('Headings');
  await expect(panel.getByText('Image', { exact: true })).toHaveCount(0);
  await expect(first).toBeFocused();
  const anchor = page.locator('ngx-blocknote-taiga-slash-menu .anchor');
  const initialAnchor = await anchor.boundingBox();
  const initialX = (await panel.boundingBox())!.x;

  await first.pressSequentially('BULLET');
  await expect(panel.getByRole('listitem')).toHaveText(['Bullet List']);
  expect(await anchor.boundingBox()).toEqual(initialAnchor);
  expect((await panel.boundingBox())!.x).toBeCloseTo(initialX);

  for (const _ of 'BULLET') {
    await first.press('Backspace');
  }
  await first.pressSequentially('ul');
  await expect(panel.getByRole('listitem').filter({ hasText: /^Bullet List$/ })).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: /^Paragraph$/ })).toHaveCount(0);
  await first.pressSequentially('zzz');
  await expect(panel.getByRole('status')).toHaveText('No items found');
  await expect(first).toBeFocused();
  await first.pressSequentially('z');
  await expect(panel).toHaveCount(0);
  await expect(first).toHaveText('First document /ulzzzz');
  await expect(first).toBeFocused();

  await first.pressSequentially(' /');
  await expect(panel).toBeVisible();
  await page.getByRole('button', { name: 'Make first editor read-only' }).click();
  await expect(panel).toHaveCount(0);
  await expect(first).toHaveText('First document /ulzzzz /');
  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await expect(first).toHaveAttribute('contenteditable', 'true');
  await expect(panel).toHaveCount(0);

  await second.press('End');
  await second.pressSequentially(' /');
  await expect(panel.getByRole('listitem')).toHaveText(['Параграф']);
  await expect(panel.getByRole('list')).toHaveAccessibleName('Базовые блоки');
  await second.pressSequentially('zzz');
  await expect(panel.getByRole('status')).toHaveText('ничего не найдено');
  await expect(second).toBeFocused();

  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await expect(panel.getByRole('status')).toHaveText('ничего не найдено');
  await first.press('End');
  await first.pressSequentially(' /');
  await expect(panel.getByRole('listitem').filter({ hasText: /^Heading 1$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Mount retired editor' }).click();
  const retired = page.getByRole('region', { name: 'Retired editor' }).locator('.bn-editor');
  await retired.press('End');
  await retired.pressSequentially(' /');
  await expect(retired).toHaveText('Replacement document / /');
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('preserves consecutive groups and leaves slashes in table cells as text', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');
  await fixture.getByText(/^Placement paragraph 5 with/).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' /');
  const groups = panel.getByRole('list');
  await expect(groups.nth(0)).toHaveAccessibleName('Headings');
  await expect(groups.nth(0).getByRole('listitem')).toHaveText(['Heading 1', 'Heading 2', 'Heading 3']);
  await expect(groups.nth(1)).toHaveAccessibleName('Basic blocks');
  await expect(groups.nth(1).getByRole('listitem')).toHaveText(['Toggle List', 'Numbered List']);
  await expect(groups.nth(2)).toHaveAccessibleName('Headings');
  await expect(groups.nth(2).getByRole('listitem')).toHaveText(['Bullet List']);
  await expect(groups.nth(3).getByRole('listitem')).toHaveText(['Check List', 'Paragraph']);

  const cell = fixture.getByRole('cell', { name: 'Table cell' });
  await cell.click();
  await page.keyboard.press('End');
  await page.keyboard.type('/');
  await expect(cell).toHaveText('Table cell/');
  await expect(panel).toHaveCount(0);
});

test('tracks the slash trigger on both scroll axes and hides when clipped', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const scroll = fixture.locator('.placement-scroll');
  const anchor = fixture.locator('ngx-blocknote-taiga-slash-menu .anchor');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');
  await fixture.getByText(/^Placement paragraph 5 with/).click();
  await page.keyboard.press('Home');
  for (let index = 0; index < 18; index++) {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.type(' /bullet');
  await expect(panel.getByRole('listitem')).toHaveText(['Bullet List']);
  const before = await box(anchor);
  const popup = await box(panel);

  await scroll.evaluate((element) => element.scrollTo(55, 30));
  await expect.poll(async () => Math.round((await box(anchor)).x - before.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(anchor)).y - before.y)).toBe(-30);
  await expect.poll(async () => Math.round((await box(panel)).x - popup.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(panel)).y - popup.y)).toBe(-30);

  await scroll.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  await expect(panel).toHaveCount(0);
  await scroll.evaluate((element) => element.scrollTo(0, 0));
  await expect(panel).toBeVisible();
  await scroll.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(panel).toHaveCount(0);
  await expect(fixture.locator('.bn-editor')).toBeFocused();
});

test('places the slash popup within the viewport and above the Taiga dialog overlay', async ({ page }) => {
  await page.setViewportSize({ width: 520, height: 420 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Placement dialog' });
  const paragraph = dialog.getByText(/^Placement paragraph 5 with/);
  await paragraph.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' /');
  const anchor = dialog.locator('ngx-blocknote-taiga-slash-menu .anchor');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');
  const dropdown = page.locator('tui-dropdown').filter({
    has: page.locator('ngx-blocknote-taiga-slash-panel'),
  });
  await expect.poll(async () => {
    const popup = await box(dropdown);
    const trigger = await box(anchor);
    return popup.x >= 0 && popup.x + popup.width <= 520 && popup.y >= 0 &&
      popup.y + popup.height <= trigger.y + 1;
  }).toBe(true);
  await expect.poll(() => panel.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(x + width / 2, y + Math.min(height / 2, 20)));
  })).toBe(true);
  await expect(dialog.locator('.bn-editor')).toBeFocused();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(panel).toHaveCount(0);
});
