import { expect, test } from '@playwright/test';

test('scopes dark inline colors to the editor with Taiga UI', async ({ page }) => {
  await page.goto('/?namespace-css-vars');
  await page.locator('tui-root').evaluate((element) => element.setAttribute('tuiTheme', 'dark'));
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const retired = page.getByRole('region', { name: 'Retired editor' }).locator('.bn-editor');
  const textMark = '[data-style-type="textColor"][data-value="red"]';
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const darkRed = 'rgb(230, 151, 131)';
  const coreRed = 'rgb(224, 62, 62)';

  const applyRed = async () => {
    await first.press('End');
    await first.press('Shift+Home');
    await toolbar.getByRole('button', { name: 'Colors' }).click();
    await page.getByRole('group', { name: 'Text', exact: true })
      .getByRole('option', { name: 'Red', exact: true }).click();
    await expect(first.locator(textMark)).toHaveCSS('color', darkRed);
  };

  await applyRed();
  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await page.getByRole('button', { name: 'Mount retired editor' }).click();
  await expect(retired.locator(textMark)).toHaveCSS('color', coreRed);

  await applyRed();
  await page.getByRole('button', { name: 'Remove first UI' }).click();
  await expect(first.locator(textMark)).toHaveCSS('color', coreRed);
});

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
  await expect(first.getByRole('status', { name: 'Suggestion query' })).toHaveText('alpha');
  await expect(second.getByRole('status', { name: 'Suggestion query' })).toBeEmpty();

  const oldPortal = await firstPortal.elementHandle();
  await page.getByRole('button', { name: 'Replace first editor' }).click();
  await expect(firstEditor).toHaveText('Replacement document');
  await expect(first.getByRole('status', { name: 'Suggestion query' })).toBeEmpty();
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
  await expect(first.getByRole('status', { name: 'Suggestion query' })).toBeEmpty();

  await firstEditor.press('End');
  await firstEditor.pressSequentially(' @fresh');
  await expect(first.getByRole('status', { name: 'Suggestion query' })).toHaveText('fresh');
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
  await expect(second.getByRole('status', { name: 'Suggestion query' })).toHaveText('beta');
  expect(errors).toEqual([]);
});

test('keeps editing available when UI extensions are disabled', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  await page.getByRole('button', { name: 'Mount editor without UI extensions' }).click();
  const region = page.getByRole('region', { name: 'Editor without UI extensions' });
  const editor = region.locator('.bn-editor');
  const link = editor.getByRole('link', { name: 'guide' });

  await link.hover();
  await expect(region.locator('ngx-blocknote-taiga-block-side-menu button')).toHaveCount(0);
  await editor.press('End');
  await editor.press('ArrowLeft');
  await expect(page.getByRole('toolbar', { name: 'Link actions' })).toHaveCount(0);
  await editor.press('Shift+Home');
  await expect(page.getByRole('toolbar', { name: 'Text formatting' })).toHaveCount(0);
  await editor.press('Control+k');
  await expect(page.getByRole('form', { name: 'Create link' })).toHaveCount(0);
  await expect(editor).toBeFocused();

  await editor.press('Control+End');
  await editor.press('Enter');
  await editor.pressSequentially('/plain text');
  await expect(editor.locator('p').last()).toHaveText('/plain text');
  await expect(page.locator('ngx-blocknote-taiga-slash-panel')).toHaveCount(0);
  await expect(editor).toBeFocused();

  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  await first.press('End');
  await first.pressSequentially(' /heading');
  await expect(page.locator('ngx-blocknote-taiga-slash-panel')).toBeVisible();
  expect(errors).toEqual([]);
});
