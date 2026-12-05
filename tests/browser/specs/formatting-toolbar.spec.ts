import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('formats the same selection by pointer and keyboard', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const bold = toolbar.getByRole('button', { name: 'Bold', exact: true });
  const italic = toolbar.getByRole('button', { name: 'Italic', exact: true });
  const selectedText = () => page.evaluate(() => getSelection()?.toString());

  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(toolbar.getByRole('button')).toHaveCount(5);
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(selectedText).toBe('document');

  await bold.click();
  await expect(editor.locator('strong')).toHaveText('document');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(editor).toBeFocused();
  await expect.poll(selectedText).toBe('document');

  await page.keyboard.press('Alt+F10');
  await expect(bold).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(italic).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor.locator('em')).toHaveText('document');
  await expect(italic).toHaveAttribute('aria-pressed', 'true');
  await expect(editor).toBeFocused();
  await expect.poll(selectedText).toBe('document');

  await bold.click();
  await expect(editor.locator('strong')).toHaveCount(0);
  await expect(bold).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('Alt+F10');
  await expect(bold).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toolbar).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(selectedText).toBe('document');
});

test('dismisses the toolbar when the editor becomes read-only or is replaced', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });

  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();

  await page.getByRole('button', { name: 'Make first editor read-only' }).click();
  await expect(toolbar).toHaveCount(0);

  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();
  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await expect(toolbar).toHaveCount(0);
  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();
  await toolbar.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(first.locator('strong')).toHaveText('Replacement document');
});

test('offers only schema-supported styles and hides when the editor loses focus', async ({ page }) => {
  await page.goto('/');
  const outside = page.getByRole('button', { name: 'Open editor scope fixture' });
  await outside.click();
  const second = page.getByRole('region', { name: 'Second editor' }).locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  await second.press('End');
  await second.press('Shift+Home');
  await expect(toolbar.getByRole('button')).toHaveCount(1);

  await outside.focus();
  await expect(toolbar).toHaveCount(0);
  await second.focus();
  await expect(toolbar.getByRole('button')).toHaveCount(1);
  await second.press('ArrowRight');
  await expect(toolbar).toHaveCount(0);
});

test('tracks a text selection in a scrolling editor and hides when clipped', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const scroll = fixture.locator('.placement-scroll');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  await fixture.getByText(/^Placement paragraph 5 with/).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Shift+Home');
  await expect(toolbar).toBeVisible();

  const anchor = fixture.locator('ngx-blocknote-taiga-formatting-toolbar .anchor');
  const before = (await anchor.boundingBox())!;
  await scroll.evaluate((element) => element.scrollTo(0, 24));
  await expect.poll(async () => Math.round((await anchor.boundingBox())!.y - before.y)).toBe(-24);
  await expect(toolbar).toBeVisible();
  await scroll.evaluate((element) => element.scrollTo(0, 1000));
  await expect(toolbar).toHaveCount(0);
  await scroll.evaluate((element) => element.scrollTo(0, 0));
  await expect(toolbar).toBeVisible();
});
