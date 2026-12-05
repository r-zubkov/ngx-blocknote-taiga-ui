import { expect, test } from '@playwright/test';

test('isolates two editors and releases UI resources on replacement and removal', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' });
  const second = page.getByRole('region', { name: 'Second editor' });
  const firstEditor = first.locator('.bn-editor');
  const secondEditor = second.locator('.bn-editor');
  const firstPortal = page.getByRole('button', { name: 'First portal' });
  const secondPortal = page.getByRole('button', { name: 'Second portal' });
  await expect(firstPortal).toHaveAttribute('data-editor-owns-portal', 'true');
  await expect(secondPortal).toHaveAttribute('data-editor-owns-portal', 'true');
  await expect(first.getByRole('button', { name: 'First portal' })).toHaveCount(0);
  await firstPortal.press('a');
  await expect(firstPortal).toHaveAttribute('data-key-pressed', 'a');

  await firstEditor.press('End');
  await firstEditor.pressSequentially(' @alpha');
  await expect(first.getByRole('status')).toHaveText('alpha');
  await expect(second.getByRole('status')).toBeEmpty();

  const oldPortal = await firstPortal.elementHandle();
  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await expect(firstEditor).toHaveText('Replacement document');
  await expect(first.getByRole('status')).toBeEmpty();
  await expect(firstPortal).toHaveAttribute('data-editor-owns-portal', 'true');
  expect(await oldPortal.evaluate((panel) => {
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    return [panel.isConnected, panel.getAttribute('data-editor-owns-portal'),
      panel.getAttribute('data-key-pressed')];
  })).toEqual([false, 'false', 'a']);

  await page.getByRole('button', { name: 'Mount retired editor' }).click();
  const retired = page.getByRole('region', { name: 'Retired editor' }).locator('.bn-editor');
  await retired.press('End');
  await retired.pressSequentially(' @stale');
  await expect(retired).toHaveText('First document @alpha @stale');
  const triggerState = page.getByRole('status', { name: 'Trigger state' });
  await page.getByRole('button', { name: 'Read trigger state' }).click();
  await expect(triggerState).toHaveText('First: false, retired: false');
  await expect(first.getByRole('status')).toBeEmpty();

  await firstEditor.press('End');
  await firstEditor.pressSequentially(' @fresh');
  await expect(first.getByRole('status')).toHaveText('fresh');
  await page.getByRole('button', { name: 'Remove first UI' }).click();
  await expect(firstPortal).toHaveCount(0);
  await firstEditor.press('Escape');
  await firstEditor.press('End');
  await firstEditor.pressSequentially(' @removed');
  await expect(firstEditor).toHaveText('Replacement document @fresh @removed');
  await page.getByRole('button', { name: 'Read trigger state' }).click();
  await expect(triggerState).toHaveText('First: false, retired: false');
  await expect(secondPortal).toHaveCount(1);
  await secondEditor.press('End');
  await secondEditor.pressSequentially(' @beta');
  await expect(second.getByRole('status')).toHaveText('beta');
  expect(errors).toEqual([]);
});
