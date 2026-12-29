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

test('uses the available space up to 600 px for slash and add block commands', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const popup = page.locator('tui-dropdown:has(ngx-blocknote-taiga-slash-panel)');
  await editor.press('End');
  await editor.press('Enter');
  await editor.press('/');
  await expect(popup).toHaveJSProperty('clientHeight', 600);
  await editor.pressSequentially('bullet');
  await expect(popup.getByRole('option')).toHaveCount(1);
  await expect.poll(async () => (await box(popup)).height).toBeLessThan(200);
  await editor.press('Escape');
  await expect(popup).toBeHidden();

  await editor.locator('p').first().hover();
  await page.getByRole('button', { name: 'Add block' }).click();
  await expect(popup).toHaveJSProperty('clientHeight', 600);
  await page.setViewportSize({ width: 390, height: 520 });
  await expect(popup).toBeInViewport({ ratio: 1 });
  await editor.press('ArrowUp');
  await expect(popup.getByRole('option').last()).toBeInViewport({ ratio: 1 });
  await expect(editor).toBeFocused();
});

test('filters schema-aware slash commands at the trigger and keeps focus in the editor', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.setViewportSize({ width: 560, height: 520 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const second = page.getByRole('region', { name: 'Second editor' }).locator('.bn-editor');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');
  const replaceFirst = page.getByRole('button', { name: 'Replace first editor' });

  await first.press('End');
  await first.pressSequentially(' /');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('option', { name: 'Heading 1', exact: true })).toBeVisible();
  await expect(panel.getByRole('option', { name: 'Bullet List', exact: true })).toBeAttached();
  await expect(panel.getByRole('group').first()).toHaveAccessibleName('Headings');
  const firstMenuId = await first.getAttribute('aria-controls');
  expect(firstMenuId).toBeTruthy();
  await expect(panel.getByRole('group', { name: 'Media' }).locator('.title'))
    .toHaveText(['Image', 'Video', 'Audio', 'File']);
  await expect(first).toBeFocused();
  const anchor = page.locator('ngx-blocknote-taiga-slash-menu .anchor');
  const initialAnchor = await anchor.boundingBox();
  const initialX = (await panel.boundingBox())!.x;

  await first.pressSequentially('BULLET');
  await expect(panel.locator('.title')).toHaveText(['Bullet List']);
  expect(await anchor.boundingBox()).toEqual(initialAnchor);
  expect((await panel.boundingBox())!.x).toBeCloseTo(initialX);

  for (const _ of 'BULLET') {
    await first.press('Backspace');
  }
  await first.pressSequentially('ul');
  await expect(panel.getByRole('option', { name: 'Bullet List', exact: true })).toBeVisible();
  await expect(panel.getByRole('option', { name: 'Paragraph', exact: true })).toHaveCount(0);
  await first.pressSequentially('zzz');
  await expect(panel.getByRole('status')).toHaveText('No items found');
  await expect(first).toBeFocused();
  await first.pressSequentially('z');
  await expect(panel).toHaveCount(0);
  await expect(first).toHaveText('First document /ulzzzz');
  await expect(first).toBeFocused();

  await first.pressSequentially(' /');
  await expect(panel).toBeVisible();
  // Change fixture state while the editor keeps focus and the popup can cover the controls.
  await page.getByRole('button', { name: 'Make first editor read-only' })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(first).toHaveAttribute('contenteditable', 'false');
  await expect(panel).toHaveCount(0);
  await expect(first).toHaveText('First document /ulzzzz /');
  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await expect(first).toHaveAttribute('contenteditable', 'true');
  await expect(panel).toHaveCount(0);

  await second.press('End');
  await second.pressSequentially(' /');
  await expect(panel.locator('.title')).toHaveText(['Параграф']);
  await expect(panel.getByRole('group')).toHaveAccessibleName('Базовые блоки');
  const secondMenuId = await second.getAttribute('aria-controls');
  expect(secondMenuId).toBeTruthy();
  expect(secondMenuId).not.toBe(firstMenuId);
  await second.pressSequentially('zzz');
  await expect(panel.getByRole('status')).toHaveText('ничего не найдено');
  await expect(second).toBeFocused();

  await replaceFirst.evaluate((button: HTMLButtonElement) => button.click());
  await expect(first).toHaveText('Replacement document');
  await expect(panel.getByRole('status')).toHaveText('ничего не найдено');
  await expect(second).toBeFocused();
  await first.press('End');
  await first.pressSequentially(' /');
  await expect(panel.getByRole('option', { name: 'Heading 1', exact: true })).toBeVisible();
  await replaceFirst.evaluate((button: HTMLButtonElement) => button.click());
  await expect(first).toHaveText('Replacement document');
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Mount retired editor' }).click();
  const retired = page.getByRole('region', { name: 'Retired editor' }).locator('.bn-editor');
  await retired.press('End');
  await retired.pressSequentially(' /');
  await expect(retired).toHaveText('Replacement document / /');
  await expect(retired).not.toHaveAttribute('aria-controls');
  await expect(retired).toHaveAttribute('role', 'textbox');
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('filters quote, code block, and divider by alias and shows their icons', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const panel = page.locator('ngx-blocknote-taiga-slash-panel');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/');
  for (const [alias, title, icon] of [
    ['bq', 'Quote', 'quote'],
    ['pre', 'Code Block', 'code'],
    ['hr', 'Divider', 'minus'],
  ]) {
    await page.keyboard.type(alias);
    await expect(panel.locator('.title')).toHaveText([title]);
    await expect(panel.locator('svg.lucide-' + icon)).toBeVisible();
    for (const _ of alias) {
      await page.keyboard.press('Backspace');
    }
  }
});

test('themes the open toggle controls and keeps the editor focused when adding a child', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/toggle');
  await page.getByRole('option', { name: 'Toggle List' }).click();
  await page.keyboard.type('Parent');
  const toggle = editor.getByRole('button', { name: 'Expand or collapse' });
  const add = editor.getByRole('button', { name: 'Empty toggle. Click to add a block.' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(add).toBeVisible();

  const root = page.locator('tui-root');
  for (const theme of ['dark', 'light']) {
    await root.evaluate((el, value) => el.setAttribute('tuiTheme', value), theme);
    const colors = await editor.evaluate((el) => {
      const style = getComputedStyle(el);
      const sample = el.ownerDocument.createElement('span').style;
      const color = (token: string) => {
        sample.color = style.getPropertyValue(token);
        return sample.color;
      };
      return {
        arrow: color('--tui-text-primary'),
        hint: color('--tui-text-secondary'),
        hover: color('--tui-background-neutral-1-hover'),
      };
    });
    await expect(toggle).toHaveCSS('color', colors.arrow);
    await expect(add).toHaveCSS('color', colors.hint);
    await toggle.hover();
    await expect(toggle).toHaveCSS('background-color', colors.hover);
    await add.hover();
    await expect(add).toHaveCSS('background-color', colors.hover);
    await expect(toggle).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }

  await add.click();
  await expect(editor).toBeFocused();
  await expect(add).toHaveCount(0);
  await page.keyboard.type('Child');
  await expect(editor.locator('.bn-toggle-slot .bn-block-group')).toHaveText('Child');
});

test('inserts a quote and multiline code and updates the configured language', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  const panel = page.locator('ngx-blocknote-taiga-slash-panel');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/bq');
  await expect(panel.getByRole('option', { name: 'Quote', selected: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(editor).toBeFocused();
  await page.keyboard.type('Excerpt');
  await expect(editor.locator('blockquote')).toHaveText('Excerpt');

  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/pre');
  await panel.getByRole('option', { name: 'Code Block' }).click();
  await expect(editor).toBeFocused();
  await page.keyboard.type('first');
  await page.keyboard.press('Enter');
  await page.keyboard.type('second');
  const code = editor.locator('pre');
  await expect(code).toHaveText('first\nsecond');
  const language = editor.locator('select');
  await expect(language.locator('option')).toHaveText(['JavaScript', 'TypeScript']);
  await expect(language).toHaveValue('javascript');
  await code.hover();
  await expect(language).toHaveCSS('opacity', '0.5');
  await language.selectOption('typescript');
  await expect(page.getByLabel('Document markdown')).toContainText('```typescript');
  await expect(code).toHaveText('first\nsecond');
});

test('moves the caret into a new paragraph after a final divider', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/hr');
  await expect(page.getByRole('option', { name: 'Divider', selected: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(editor).toBeFocused();
  await page.keyboard.type('After');
  await expect(editor.locator('[data-content-type]')).toHaveText(['Editable document', '', 'After']);
  await expect(editor.locator('hr')).toBeVisible();
  await expect(editor.locator('p').last()).toHaveText('After');
});

test('preserves consecutive groups and leaves slashes in table cells as text', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const panel = page.locator('tui-dropdown ngx-blocknote-taiga-slash-panel');
  await fixture.getByText(/^Placement paragraph 5 with/).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' /');
  const groups = panel.getByRole('group');
  await expect(groups.nth(0)).toHaveAccessibleName('Headings');
  await expect(groups.nth(0).locator('.title')).toHaveText(['Heading 1', 'Heading 2', 'Heading 3']);
  await expect(groups.nth(1)).toHaveAccessibleName('Basic blocks');
  await expect(groups.nth(1).locator('.title')).toHaveText(['Quote', 'Toggle List', 'Numbered List']);
  await expect(groups.nth(2)).toHaveAccessibleName('Headings');
  await expect(groups.nth(2).getByRole('option')).toHaveAccessibleName('Bullet List');
  await expect(groups.nth(3).locator('.title')).toHaveText(['Check List', 'Paragraph', 'Code Block', 'Divider']);

  const cell = fixture.getByRole('cell', { name: 'Table cell' });
  await cell.click();
  await page.keyboard.press('End');
  await page.keyboard.type('/');
  await expect(cell).toHaveText('Table cell/');
  await expect(panel).toHaveCount(0);
});

test('navigates and executes a slash command while keeping the caret ready for typing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const editor = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const listbox = page.getByRole('listbox');
  const active = listbox.getByRole('option', { selected: true });
  const last = listbox.getByRole('option').last();

  await editor.press('End');
  await editor.pressSequentially(' /');
  await expect(active).toHaveAccessibleName('Heading 1');
  await expect(editor).toHaveAttribute('aria-controls', (await listbox.getAttribute('id'))!);
  await expect(editor).toHaveAttribute('aria-expanded', 'true');
  await editor.press('ArrowUp');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await editor.press('ArrowDown');
  await expect(active).toHaveAccessibleName('Heading 1');
  await editor.press('PageDown');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(active).toBeInViewport();
  await editor.press('PageUp');
  await expect(active).toHaveAccessibleName('Heading 1');
  await editor.press('PageDown');
  await editor.pressSequentially('head');
  await expect(active).toHaveAccessibleName('Heading 1');
  await editor.press('ArrowDown');
  await expect(active).toHaveAccessibleName('Heading 2');
  await expect(editor).toHaveAttribute('aria-activedescendant', (await active.getAttribute('id'))!);
  await expect(editor).toBeFocused();
  await editor.press('Enter');
  await expect(listbox).toHaveCount(0);
  await expect(editor).not.toHaveAttribute('aria-activedescendant');
  await expect(editor).not.toHaveAttribute('aria-controls');
  await expect(editor).toBeFocused();
  await page.keyboard.type('New heading');
  await expect(editor.locator('h2')).toHaveText(['New heading']);
  await expect(editor.locator('[data-content-type]')).toHaveCount(2);
  await expect(editor).toHaveText('First document New heading');
});

test('keeps focus for pointer selection and preserves text on Escape with no results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const editor = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const listbox = page.getByRole('listbox');
  await editor.press('End');
  await editor.pressSequentially(' /zz');
  const status = page.locator('ngx-blocknote-taiga-slash-panel').getByRole('status');
  await expect(status).toHaveText('No items found');
  await expect(editor).not.toHaveAttribute('aria-activedescendant');
  await editor.press('Enter');
  await expect(status).toBeVisible();
  await editor.press('Escape');
  await expect(listbox).toHaveCount(0);
  await expect(editor).toHaveText('First document /zz');
  await expect(editor).toBeFocused();
  await editor.pressSequentially(' /bull');
  const bullet = listbox.getByRole('option', { name: 'Bullet List' });
  await bullet.hover();
  await page.mouse.down();
  await expect(editor).toBeFocused();
  await page.mouse.up();
  await expect(listbox).toHaveCount(0);
  await expect(editor).toBeFocused();
  await page.keyboard.type('New bullet');
  await expect(editor.locator('[data-content-type="bulletListItem"]')).toHaveText(['New bullet']);
  await expect(editor.locator('[data-content-type]')).toHaveCount(2);
  await expect(editor).toHaveText('First document /zz New bullet');
});

test('lets Chromium compose a query before Enter executes the command', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const editor = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
  const listbox = page.getByRole('listbox');
  await editor.press('End');
  await editor.pressSequentially(' /');
  await expect(listbox).toBeVisible();

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'head', selectionStart: 4, selectionEnd: 4 });
  await expect(editor).toHaveText('First document /head');
  await expect(listbox.getByRole('option', { name: 'Heading 1', exact: true })).toBeVisible();
  const handled = await editor.evaluate((element) => !element.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Enter',
    isComposing: true,
    cancelable: true,
    bubbles: true,
  })));
  expect(handled).toBe(false);
  await expect(listbox).toBeVisible();
  await cdp.send('Input.insertText', { text: 'head' });
  await expect(editor).toHaveText('First document /head');
  await editor.press('Enter');
  await expect(listbox).toHaveCount(0);
  await page.keyboard.type('After composition');
  await expect(editor.locator('h1')).toHaveText(['After composition']);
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
  await expect(panel.locator('.title')).toHaveText(['Bullet List']);
  const before = await box(anchor);
  const popup = await box(panel);

  await scroll.evaluate((element) => element.scrollTo(55, 30));
  await expect.poll(async () => Math.round((await box(anchor)).x - before.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(anchor)).y - before.y)).toBe(-30);
  await expect.poll(async () => Math.round((await box(panel)).x - popup.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(panel)).y - popup.y)).toBe(-30);

  await scroll.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  await expect(panel).toHaveCount(0);
  await expect(fixture.locator('.bn-editor')).not.toHaveAttribute('aria-activedescendant');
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
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(panel).toHaveCount(0);
});
