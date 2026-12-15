import { expect, test } from '@playwright/test';

test('runs the README quick start with the packaged UI', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  const editor = page.locator('ngx-blocknote .bn-editor[contenteditable="true"]');
  const paragraph = editor.getByText('Hello BlockNote');
  await expect(paragraph).toBeVisible();
  await expect(page.locator('tui-root ngx-blocknote-taiga-ui')).toHaveCount(1);

  await paragraph.click();
  await editor.press('End');
  await editor.pressSequentially(' /h1');
  await expect(page.getByRole('option', { name: 'Heading 1', selected: true })).toBeVisible();
  await editor.press('Enter');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(editor).toBeFocused();
  await page.keyboard.type('Packaged editor');
  await expect(editor.locator('h1')).toHaveText('Packaged editor');
  expect(errors).toEqual([]);
});
