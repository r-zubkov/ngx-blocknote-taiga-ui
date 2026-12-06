import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('creates a link on the selected text and preserves its formatting and range', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const button = toolbar.getByRole('button', { name: 'Create link' });
  await button.click();
  await expect(url).toBeFocused();
  await expect(toolbar).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const form = page.getByRole('form', { name: 'Create link' });
  await expect(form.getByRole('button')).toHaveCount(0);
  await expect(form.locator('svg.lucide-link')).toBeVisible();
  expect(await url.evaluate((input) => parseFloat(getComputedStyle(input, '::placeholder').fontSize)))
    .toBeLessThan(await url.evaluate((input) => parseFloat(getComputedStyle(input).fontSize)));
  await expect.poll(async () => {
    const [barBounds, formBounds] = await Promise.all([toolbar.boundingBox(), form.boundingBox()]);
    return !!barBounds && !!formBounds && formBounds.y >= barBounds.y + barBounds.height;
  }).toBe(true);
  await expect(editor.locator('[data-show-selection]')).toHaveText('document');
  await url.fill('example.com/docs');
  await url.press('Enter');

  const link = editor.locator('a');
  await expect(link).toHaveAttribute('href', 'https://example.com/docs');
  await expect(link).toHaveText('document');
  await expect(editor.locator('strong')).toHaveText('document');
  await expect(url).toHaveCount(0);
  await expect(editor.locator('[data-show-selection]')).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');
});

test('closes on an outside click without saving or taking focus back', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await page.getByRole('button', { name: 'Create link' }).click();
  await url.fill('example.com');

  const outside = page.getByRole('button', { name: 'Open editor scope fixture' });
  await outside.click();
  await expect(url).toHaveCount(0);
  await expect(outside).toBeFocused();
  await expect(editor.first().locator('a, [data-show-selection]')).toHaveCount(0);
});

test('opens with Control+K, rejects unsupported protocols, and cancels with Escape', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(page.getByRole('button', { name: 'Create link' })).toBeVisible();
  await editor.press('Control+k');
  await expect(url).toBeFocused();
  await url.fill('javascript:123');
  await url.press('Enter');
  await expect(url).toBeFocused();
  await expect(url).toHaveJSProperty('validationMessage', 'Enter a valid URL with a supported protocol.');
  await expect(editor.locator('a')).toHaveCount(0);
  await url.press('Escape');
  await expect(url).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');

  await editor.press('Control+k');
  await url.fill('mailto:editor@example.com');
  await url.press('Enter');
  await expect(editor.locator('a')).toHaveAttribute('href', 'mailto:editor@example.com');
  await expect(editor).toBeFocused();
});

test('dismisses the link form when the editor is replaced or made read-only', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const editor = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const url = page.getByRole('textbox', { name: 'Edit URL' });

  for (const action of ['Replace first editor', 'Make first editor read-only']) {
    await editor.press('End');
    await editor.press('Shift+Home');
    await page.getByRole('button', { name: 'Create link' }).click();
    await url.fill('example.com');
    await page.getByRole('button', { name: action }).evaluate((button: HTMLButtonElement) => button.click());
    await expect(url).toHaveCount(0);
    await expect(editor.locator('a')).toHaveCount(0);
  }
});

test('opens before the toolbar renders and saves an absolute URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const second = page.getByRole('region', { name: 'Second editor' }).locator('.bn-editor');
  await expect(first).toHaveText('First document');
  await page.getByRole('button', { name: 'Select first document and press Ctrl+K' }).click();

  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await expect(url).toBeFocused();
  await url.fill('https:example.com/docs');
  await url.press('Enter');
  const link = first.locator('a');
  await expect(link).toHaveAttribute('href', 'https://example.com/docs');
  await expect(link).toHaveText('First document');
  await expect(second.locator('a')).toHaveCount(0);
  await expect(first).toBeFocused();
});
