import { expect, test } from '@playwright/test';

test('renders schema-aware slash commands at the caret and keeps query focus in the editor', async ({ page }) => {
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
  const initialX = (await panel.boundingBox())!.x;

  await first.pressSequentially('BULLET');
  await expect(panel.getByRole('listitem')).toHaveText(['Bullet List']);
  await expect.poll(async () => (await panel.boundingBox())!.x).toBeGreaterThan(initialX);

  for (const _ of 'BULLET') {
    await first.press('Backspace');
  }
  await first.pressSequentially('ul');
  await expect(panel.getByRole('listitem').filter({ hasText: /^Bullet List$/ })).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: /^Paragraph$/ })).toHaveCount(0);
  await first.pressSequentially('zzz');
  await expect(panel.getByRole('status')).toHaveText('No items found');
  await expect(first).toBeFocused();

  await page.getByRole('button', { name: 'Make first editor read-only' }).click();
  await expect(panel).toHaveCount(0);
  await expect(first).toHaveText('First document /ulzzz');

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
