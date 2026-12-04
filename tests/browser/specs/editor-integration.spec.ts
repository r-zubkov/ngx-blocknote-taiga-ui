import { expect, test } from '@playwright/test';

test('edits a styled BlockNote document inside a zoneless Taiga root', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto('/');

  const root = page.locator('tui-root');
  const editor = root.locator('.bn-editor[contenteditable="true"]');
  await expect(editor).toHaveText('Editable document');
  await expect(editor).toHaveCSS('padding-inline-start', '54px');
  await expect(root).toHaveCSS('--tui-background-base', /\S/);
  expect(await page.evaluate(() => 'Zone' in globalThis)).toBe(false);

  await editor.press('End');
  await editor.pressSequentially(' updated');
  await expect(editor).toHaveText('Editable document updated');
  await expect(root.getByRole('status', { name: 'Document markdown' })).toHaveText(
    'Editable document updated',
  );
  expect(errors).toEqual([]);
});
