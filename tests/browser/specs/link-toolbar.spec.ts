import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

async function linkLastWord(page: Page, editor: Locator) {
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await editor.press('Control+k');
  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await url.fill('example.com/docs');
  await url.press('Enter');
  await expect(editor.locator('a')).toHaveText('document');
  await editor.press('Home');
  return editor.locator('a');
}

test('hovers a link and moves into the anchored toolbar to open and edit it', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const link = await linkLastWord(page, editor);
  const toolbar = page.getByRole('toolbar', { name: 'Link actions' });
  const edit = toolbar.getByRole('button', { name: 'Edit link', exact: true });
  await link.hover();
  await expect(toolbar).toBeVisible();
  const linkBox = (await link.boundingBox())!;
  const toolbarBox = (await toolbar.boundingBox())!;
  expect(Math.abs(toolbarBox.y + toolbarBox.height - linkBox.y)).toBeLessThan(20);

  const open = toolbar.getByRole('link', { name: 'Open in new tab' });
  await expect(open).toHaveAttribute('href', 'https://example.com/docs');
  await expect(open).toHaveAttribute('target', '_blank');
  await page.context().route('https://example.com/docs', (route) => route.fulfill({ body: 'Link destination' }));
  const [popup] = await Promise.all([page.waitForEvent('popup'), open.click()]);
  await expect(popup.getByText('Link destination')).toBeVisible();
  await popup.close();

  await link.hover();
  await edit.hover();
  await edit.click();
  const form = page.getByRole('form', { name: 'Edit link' });
  const url = form.getByRole('textbox', { name: 'Edit URL' });
  await expect(url).toBeFocused();
  await expect(url).toHaveValue('https://example.com/docs');
  await expect(toolbar).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Text formatting' })).toHaveCount(0);
  await expect(edit).toHaveAttribute('aria-expanded', 'true');
  const formBox = (await form.boundingBox())!;
  const actionsBox = (await toolbar.boundingBox())!;
  expect(formBox.y).toBeGreaterThanOrEqual(actionsBox.y + actionsBox.height);
  await expect(form.locator('svg.lucide-link')).toBeVisible();
  await expect(form.locator('svg.lucide-letter-t')).toBeVisible();
  await expect(form.locator('button[type="submit"]')).toHaveCSS('clip-path', 'inset(50%)');
  for (const theme of ['dark', 'light']) {
    await page.locator('tui-root').evaluate((root, theme) => root.setAttribute('tuiTheme', theme), theme);
    for (const field of await form.locator('tui-textfield').all()) {
      await expect(field).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
      await expect(field).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
  }
  await url.fill('javascript:123');
  await url.press('Enter');
  await expect(url).toBeFocused();
  await expect(link).toHaveAttribute('href', 'https://example.com/docs');

  await url.fill('example.org/new');
  const title = page.getByRole('textbox', { name: 'Edit title' });
  await expect(title).toHaveValue('document');
  await title.fill('reference');
  await title.press('Enter');
  await expect(link).toHaveText('reference');
  await expect(link).toHaveAttribute('href', 'https://example.org/new');
  await expect(editor).toBeFocused();
  await expect(toolbar).toHaveCount(0);
});

test('enters link actions from the caret, cancels with Escape, and removes with the keyboard', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const link = await linkLastWord(page, editor);
  const toolbar = page.getByRole('toolbar', { name: 'Link actions' });
  const edit = toolbar.getByRole('button', { name: 'Edit link', exact: true });
  await editor.press('End');
  await editor.press('ArrowLeft');
  await expect(toolbar).toBeVisible();
  await editor.press('Alt+F10');
  await expect(edit).toBeFocused();
  await edit.press('Enter');
  const url = page.getByRole('textbox', { name: 'Edit URL' });
  await expect(url).toBeFocused();
  await url.fill('example.org');
  await url.press('Escape');
  await expect(editor).toBeFocused();
  await expect(toolbar).toHaveCount(0);
  await expect(link).toHaveAttribute('href', 'https://example.com/docs');

  await editor.press('ArrowLeft');
  await expect(toolbar).toBeVisible();
  await editor.press('Alt+F10');
  await edit.press('End');
  const remove = toolbar.getByRole('button', { name: 'Remove link' });
  await expect(remove).toBeFocused();
  await remove.press('Enter');
  await expect(link).toHaveCount(0);
  await expect(editor).toContainText('document');
  await expect(editor).toBeFocused();
});

test('dismisses hover and discards an edit on editor replacement or read-only mode', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const editor = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const second = page.getByRole('region', { name: 'Second editor' }).locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Link actions' });
  const url = page.getByRole('textbox', { name: 'Edit URL' });

  for (const action of ['Replace first editor', 'Make first editor read-only']) {
    const link = await linkLastWord(page, editor);
    await link.hover();
    await expect(toolbar).toBeVisible();
    await second.hover();
    await expect(toolbar).toHaveCount(0);
    await link.hover();
    await toolbar.getByRole('button', { name: 'Edit link', exact: true }).click();
    await expect(url).toBeFocused();
    await url.fill('example.org');
    await page.getByRole('button', { name: action }).evaluate((button: HTMLButtonElement) => button.click());
    await expect(url).toHaveCount(0);
    await expect(toolbar).toHaveCount(0);
    await expect(second.locator('a')).toHaveCount(0);
  }

  await editor.locator('a').hover();
  await expect(editor.locator('a')).toHaveAttribute('href', 'https://example.com/docs');
  // Give the hover timer time to fire before checking that read-only mode suppresses it.
  await page.waitForTimeout(350);
  await expect(toolbar).toHaveCount(0);
});
