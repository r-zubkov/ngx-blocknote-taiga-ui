import { expect, test } from '@playwright/test';
import { ru } from '@blocknote/core/locales';

test.use({ reducedMotion: 'reduce' });

test('opens the full block list below a toolbar near the top and scrolls on short screens', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 });
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.locator('p').first().evaluate(p => {
    p.closest<HTMLElement>('.bn-editor')!.style.marginTop = (190 - p.getBoundingClientRect().top) + 'px';
  });
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  const selector = page.getByRole('toolbar').getByRole('button', { name: 'Paragraph' });
  await expect(selector).toBeVisible();
  await page.keyboard.press('Alt+F10');
  await expect(selector).toBeFocused();
  await page.keyboard.press('Enter');
  const list = page.getByRole('listbox');
  await expect(list.getByRole('option').last()).toBeInViewport({ ratio: 1 });
  expect((await list.boundingBox())!.y).toBeGreaterThan((await selector.boundingBox())!.y);
  await page.setViewportSize({ width: 600, height: 340 });
  await expect.poll(() => list.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect(list).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('ArrowDown');
  await expect(list.getByRole('option').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(selector).toBeFocused();
});

test('shows block type first and renders neutral formatting icons in both themes', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const selector = toolbar.getByRole('button', { name: 'Paragraph', exact: true });
  const buttons = toolbar.getByRole('button');

  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(buttons.first()).toHaveAccessibleName('Paragraph');
  await expect(buttons).toHaveCount(13);
  await expect(selector).toHaveAttribute('tabindex', '0');
  await expect(selector.locator('svg').first()).toHaveClass(/\blucide-pilcrow\b/);
  const icons = toolbar.locator('button > svg');
  await expect(icons).toHaveCount(13);
  for (const icon of await icons.all()) {
    await expect(icon).toBeVisible();
    await expect(icon.locator(':scope > :is(path, line, polyline)').first()).toBeAttached();
  }

  const lightColor = await toolbar.evaluate((element) => getComputedStyle(element).color);
  await expect(selector).toHaveCSS('color', lightColor);
  await page.locator('tui-root').evaluate((element) => element.setAttribute('tuiTheme', 'dark'));
  await expect(toolbar).not.toHaveCSS('color', lightColor);
  const darkColor = await toolbar.evaluate((element) => getComputedStyle(element).color);
  for (const button of await buttons.all()) {
    await expect(button).toHaveCSS('color', darkColor);
  }

  const bold = toolbar.getByRole('button', { name: 'Bold', exact: true });
  await expect(bold).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await bold.click();
  await page.mouse.move(0, 0);
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).toHaveCSS('color', darkColor);
  await expect(bold).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  await page.keyboard.press('Alt+F10');
  await expect(selector).toBeFocused();
  await page.keyboard.press('Enter');
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(list.getByRole('option', { name: 'Paragraph', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(selector).toBeFocused();
});

test('formats the same selection by pointer and keyboard', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const selector = toolbar.getByRole('button', { name: 'Paragraph', exact: true });
  const bold = toolbar.getByRole('button', { name: 'Bold', exact: true });
  const italic = toolbar.getByRole('button', { name: 'Italic', exact: true });
  const selectedText = () => page.evaluate(() => getSelection()?.toString());

  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(toolbar.getByRole('button')).toHaveCount(13);
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(selectedText).toBe('document');

  await bold.click();
  await expect(editor.locator('strong')).toHaveText('document');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(editor).toBeFocused();
  await expect.poll(selectedText).toBe('document');

  await page.keyboard.press('Alt+F10');
  await expect(selector).toBeFocused();
  await page.keyboard.press('End');
  await expect(toolbar.getByRole('button', { name: 'Create link' })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(selector).toBeFocused();
  await page.keyboard.press('ArrowRight');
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
  await expect(selector).toBeFocused();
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
  const selector = toolbar.locator(':scope > button[aria-haspopup="listbox"]');
  const list = page.getByRole('listbox');

  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();
  await toolbar.getByRole('button', { name: 'Colors' }).click();
  await expect(list).toBeVisible();

  await page.getByRole('button', { name: 'Make first editor read-only' }).click();
  await expect(toolbar).toHaveCount(0);
  await expect(list).toHaveCount(0);

  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();
  await selector.click();
  await expect(list).toBeVisible();
  // Replace while the list covers the fixture button, without an outside pointer press.
  await page.getByRole('button', { name: 'Replace first editor' }).dispatchEvent('click');
  await expect(toolbar).toHaveCount(0);
  await expect(list).toHaveCount(0);
  await first.press('End');
  await first.press('Shift+Home');
  await expect(toolbar).toBeVisible();
  await expect(selector).toHaveAttribute('aria-expanded', 'false');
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
  await expect(toolbar.getByRole('button', { name: ru.formatting_toolbar.align_left.tooltip })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: ru.formatting_toolbar.colors.tooltip })).toHaveCount(0);
  await expect(toolbar.locator('button[aria-pressed]')).toHaveCount(4);
  await toolbar.locator(':scope > button[aria-haspopup="listbox"]').click();
  await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('option', { selected: true })).toBeVisible();

  await outside.focus();
  await expect(toolbar).toHaveCount(0);
  await second.focus();
  await expect(toolbar.locator('button[aria-pressed]')).toHaveCount(4);
  await second.press('ArrowRight');
  await expect(toolbar).toHaveCount(0);

  await page.getByRole('button', { name: 'Mount custom block editor' }).click();
  const custom = page.getByRole('region', { name: 'Custom block editor' }).locator('.bn-editor');
  await custom.getByText('Editable callout').click();
  await custom.press('End');
  await custom.press('Shift+Home');
  await expect(toolbar.getByRole('button', { name: 'Nest block', exact: true })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: /Align text/ })).toHaveCount(0);
  await toolbar.getByRole('button', { name: 'Colors' }).click();
  const palette = page.getByRole('listbox');
  await expect(palette.getByRole('group', { name: 'Text', exact: true })).toBeVisible();
  await expect(palette.getByRole('group', { name: 'Background', exact: true })).toHaveCount(0);
  await expect(palette.getByRole('option')).toHaveCount(10);
});

test('aligns the selection and skips disabled nesting buttons in keyboard navigation', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const center = toolbar.getByRole('button', { name: 'Align text center' });
  const left = toolbar.getByRole('button', { name: 'Align text left' });
  const right = toolbar.getByRole('button', { name: 'Align text right' });
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(left).toHaveAttribute('aria-pressed', 'true');
  await expect(toolbar.getByRole('button', { name: 'Nest block', exact: true })).toBeDisabled();
  await expect(toolbar.getByRole('button', { name: 'Unnest block' })).toBeDisabled();
  await center.click();
  await expect(center).toHaveAttribute('aria-pressed', 'true');
  await expect(editor.locator('[data-text-alignment="center"]')).toHaveCount(1);
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');

  await page.keyboard.press('Alt+F10');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await expect(toolbar.getByRole('button', { name: 'Colors' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(right).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await expect(editor.locator('[data-text-alignment="right"]')).toHaveCount(1);
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');
});

test('applies and resets inline colors while preserving the selection', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const trigger = toolbar.getByRole('button', { name: 'Colors' });
  const palette = page.getByRole('listbox');
  const options = palette.getByRole('option');
  const selection = () => page.evaluate(() => getSelection()?.toString());
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');

  await trigger.click();
  await expect(options).toHaveCount(20);
  await expect(palette.getByRole('group', { name: 'Text', exact: true })).toBeVisible();
  await expect(palette.getByRole('group', { name: 'Background', exact: true })).toBeVisible();
  await expect(palette.getByRole('option', { selected: true, name: 'Auto', exact: true })).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(palette).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(selection).toBe('document');

  await trigger.click();
  await palette.getByRole('option', { name: 'Red', exact: true }).first().click();
  const coloredText = editor.locator('[data-style-type="textColor"][data-value="red"]');
  await expect(coloredText).toHaveText('document');
  const swatch = trigger.locator('.swatch');
  const taigaRoot = page.locator('tui-root');
  await expect(swatch).toHaveCSS('color', 'rgb(153, 74, 55)');
  await expect(coloredText).toHaveCSS('color', 'rgb(153, 74, 55)');
  await taigaRoot.evaluate((element) => element.setAttribute('tuiTheme', 'dark'));
  await expect(swatch).toHaveCSS('color', 'rgb(230, 151, 131)');
  await expect(coloredText).toHaveCSS('color', 'rgb(230, 151, 131)');
  await expect(editor).toBeFocused();
  await expect.poll(selection).toBe('document');

  await page.keyboard.press('Alt+F10');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(options.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(palette).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(coloredText).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(selection).toBe('document');

  await trigger.click();
  await palette.getByRole('option', { name: 'Blue', exact: true }).last().click();
  const highlightedText = editor.locator('[data-style-type="backgroundColor"][data-value="blue"]');
  await expect(highlightedText).toHaveText('document');
  await expect(swatch).toHaveCSS('background-color', 'rgb(0, 61, 91)');
  await expect(highlightedText).toHaveCSS('background-color', 'rgb(0, 61, 91)');
  await taigaRoot.evaluate((element) => element.setAttribute('tuiTheme', 'light'));
  await expect(swatch).toHaveCSS('background-color', 'rgb(207, 237, 255)');
  await expect(highlightedText).toHaveCSS('background-color', 'rgb(207, 237, 255)');
  await trigger.click();
  await expect(palette.getByRole('option', { name: 'Blue', exact: true }).last())
    .toHaveAttribute('aria-selected', 'true');
  await palette.getByRole('option', { name: 'Auto', exact: true }).last().click();
  await expect(highlightedText).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect.poll(selection).toBe('document');
});

test('nests and unnests the selected block from the formatting toolbar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const editor = page.locator('placement-fixture .bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const nest = toolbar.getByRole('button', { name: 'Nest block', exact: true });
  const unnest = toolbar.getByRole('button', { name: 'Unnest block' });
  const text = 'Placement paragraph 2 with editable text';
  const paragraph = editor.getByText(text, { exact: true });
  const nested = editor.locator('.bn-block-group .bn-block-group').getByText(text, { exact: true });
  const guide = () => paragraph.evaluate((element) => {
    const outer = element.closest('.bn-block-outer')!;
    const style = getComputedStyle(outer, '::before');
    const theme = element.ownerDocument.createElement('span').style;
    theme.color = getComputedStyle(outer).getPropertyValue('--tui-text-tertiary');
    return {
      width: style.borderInlineStartWidth,
      color: style.borderInlineStartColor,
      themeColor: theme.color,
    };
  });
  await expect.poll(async () => (await guide()).width).toBe('0px');
  await paragraph.click();
  await editor.press('End');
  await editor.press('Shift+Home');
  await expect(nest).toBeEnabled();
  await expect(unnest).toBeDisabled();
  await nest.click();
  await expect(nested).toBeVisible();
  for (const theme of ['light', 'dark']) {
    await page.locator('tui-root').evaluate((element, value) => element.setAttribute('tuiTheme', value), theme);
    await expect.poll(async () => (await guide()).width).toBe('1px');
    await expect.poll(async () => (await guide()).color).toBe((await guide()).themeColor);
  }
  await expect(editor).toBeFocused();
  await expect(unnest).toBeEnabled();
  await page.keyboard.press('Alt+F10');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await expect(unnest).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(nested).toHaveCount(0);
  await expect(paragraph).toBeVisible();
  await expect.poll(async () => (await guide()).width).toBe('0px');
  await expect(editor).toBeFocused();
});

test('aligns the selected table cell and restores the cursor to the table', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const editor = page.locator('placement-fixture .bn-editor');
  const cell = editor.getByRole('cell', { name: 'Table cell' });
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  await cell.click();
  await editor.press('End');
  await editor.press('Shift+Home');
  await toolbar.getByRole('button', { name: 'Align text right' }).click();
  await expect(cell).toHaveAttribute('data-text-alignment', 'right');
  await expect(cell).toHaveCSS('text-align', 'end');
  await expect(editor).toBeFocused();
  await expect.poll(() => cell.evaluate((element) => element.contains(getSelection()?.anchorNode ?? null))).toBe(true);
});

test('converts the selected paragraph to a quote and preserves the selection', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await page.getByRole('toolbar').getByRole('button', { name: 'Paragraph' }).click();
  await page.getByRole('option', { name: 'Quote', exact: true }).click();
  await expect(editor.locator('blockquote')).toHaveText('Editable document');
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');
});

test('changes block types by pointer and keyboard and preserves the selected text', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const toolbar = page.getByRole('toolbar', { name: 'Text formatting' });
  const selector = toolbar.locator(':scope > button[aria-haspopup="listbox"]');
  const list = page.getByRole('listbox');
  const paragraph = list.getByRole('option', { name: 'Paragraph', exact: true });
  const heading = list.getByRole('option', { name: 'Heading 2', exact: true });
  const checkList = list.getByRole('option', { name: 'Check List', exact: true });

  await editor.press('End');
  await editor.press('Control+Shift+ArrowLeft');
  await expect(selector).toHaveText(/Paragraph/);
  await selector.click();
  await expect(editor).toBeFocused();
  await expect(paragraph).toHaveAttribute('aria-selected', 'true');
  await expect(list.locator('button > svg[aria-hidden="true"]:first-child')).toHaveCount(await list.getByRole('option').count());
  await expect(list.locator('svg.lucide-check')).toHaveCount(1);
  await expect(paragraph.locator('[aria-hidden="true"] svg.lucide-check')).toBeVisible();
  const checkPosition = () => list.locator('svg.lucide-check').evaluate(check => {
    const row = check.closest('button')!.getBoundingClientRect();
    return { width: row.width, offset: row.right - check.getBoundingClientRect().right };
  });
  const paragraphCheck = await checkPosition();
  await expect(paragraph.locator('svg.lucide-pilcrow')).toBeVisible();
  await expect(heading.locator('svg.lucide-heading-2')).toBeVisible();
  await expect(checkList.locator('svg.lucide-list-checks')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(editor).toBeFocused();
  await selector.click();
  await heading.click();
  await expect(editor.locator('h2')).toHaveText('Editable document');
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');

  await page.keyboard.press('Alt+F10');
  await expect(selector).toBeFocused();
  await expect(selector).toHaveText(/Heading 2/);
  await expect(selector.locator('svg').first()).toHaveClass(/\blucide-heading-2\b/);
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await expect(heading).toHaveAttribute('aria-selected', 'true');
  await expect(heading.locator('svg.lucide-check')).toBeVisible();
  await expect(paragraph.locator('svg.lucide-check')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(paragraph).toBeFocused();
  await expect(heading.locator('svg.lucide-check')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(selector).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(paragraph).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor.locator('p')).toHaveText('Editable document');
  await expect(editor).toBeFocused();

  await selector.click();
  await checkList.click();
  await expect(selector).toHaveAccessibleName('Check List');
  await expect(selector.locator('svg').first()).toHaveClass(/\blucide-list-checks\b/);
  await expect(editor).toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('document');

  await selector.click();
  const toggleHeading = list.getByRole('option', { name: 'Toggle Heading 2', exact: true });
  await toggleHeading.click();
  await selector.click();
  const toggleCheck = toggleHeading.locator('svg.lucide-check');
  await expect(toggleCheck).toBeVisible();
  expect(await checkPosition()).toEqual(paragraphCheck);
});

test('changes all selected blocks together and undoes the change in one step', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const selector = page.getByRole('toolbar').locator(':scope > button[aria-haspopup="listbox"]');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.insertText('Second block');
  await editor.press('Control+Shift+Home');
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toMatch(
    /Editable document\s+Second block/,
  );
  await selector.click();
  await page.getByRole('option', { name: 'Heading 1', exact: true }).click();
  await expect(editor.locator('h1')).toHaveText(['Editable document', 'Second block']);
  await expect(editor).toBeFocused();
  await editor.press('Control+z');
  await expect(editor.locator('p')).toHaveText(['Editable document', 'Second block']);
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
