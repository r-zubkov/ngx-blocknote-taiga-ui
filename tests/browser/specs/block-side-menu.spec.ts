import { expect, test, type Locator } from '@playwright/test';

const block = '.bn-block[data-node-type="blockContainer"]';
const button = 'ngx-blocknote-taiga-block-side-menu button[aria-label="Add block"]';
const handleButton = { name: 'Open block menu' };
const panel = 'ngx-blocknote-taiga-slash-panel';

async function caretBlock(editor: Locator) {
  return editor.evaluate((element) =>
    element.ownerDocument.getSelection()?.anchorNode?.parentElement
      ?.closest('.bn-block')?.getAttribute('data-id'),
  );
}

async function expectRenderedIcon(control: Locator, name: string) {
  const icon = control.locator('svg.lucide-' + name);
  await expect(icon).toBeVisible();
  await expect(icon.locator('path, line, polyline, circle').first()).toBeAttached();
}

async function expectMenuCenter(scope: Locator, target: Locator, distanceFromTop: number) {
  await target.scrollIntoViewIfNeeded();
  await target.hover({ position: { x: 16, y: 10 } });
  const top = (await target.boundingBox())!.y;
  for (const control of [scope.locator(button), scope.getByRole('button', handleButton)]) {
    await expect(control).toBeVisible();
    await expect.poll(async () => {
      const bounds = (await control.boundingBox())!;
      return bounds.y + bounds.height / 2 - top;
    }).toBeCloseTo(distanceFromTop, 0);
  }
}

test('positions both buttons for tables, small headings, dividers and files', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const byId = (id: string) => fixture.locator(`${block}[data-id="${id}"]`);
  await expectMenuCenter(fixture, byId('table'), 30);
  await expectMenuCenter(fixture, byId('heading-4'), 15);
  await expectMenuCenter(fixture, byId('divider'), 15);
  await expectMenuCenter(fixture, byId('empty-file'), 27);
  await expectMenuCenter(fixture, byId('file'), 19);
});

test('anchors both buttons to the top of a multiline code block', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/pre');
  await page.locator(panel).getByRole('option', { name: 'Code Block' }).click();
  await page.keyboard.type('first');
  await page.keyboard.press('Enter');
  await page.keyboard.type('second');
  const code = editor.locator('pre');
  await expect(code).toHaveText('first\nsecond');
  const codeBlock = editor.locator(block).filter({ has: page.locator('pre') });
  await expectMenuCenter(page.locator('ngx-blocknote'), codeBlock, 15);
});

test('places Add block before the handle on the first line of a wrapped heading', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 640 });
  await page.goto('/');
  await page.addStyleTag({ content: '.bn-editor .bn-block-content { transition: none; }' });
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('/');
  const menu = page.locator(panel);
  await expect(menu.getByRole('option', { name: 'Heading 1', exact: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.type('A long heading that wraps onto several lines');
  const heading = editor.locator('h1');
  const add = page.locator(button);
  const handle = page.getByRole('button', handleButton);
  await heading.hover({ position: { x: 10, y: 15 } });
  await expect(add).toBeVisible();
  await expectRenderedIcon(add, 'plus');
  await expectRenderedIcon(handle, 'grip-vertical');
  const line = await heading.evaluate((element) => {
    const { left, top, height } = element.getBoundingClientRect();
    return { left, top, height, lineHeight: parseFloat(getComputedStyle(element).lineHeight) };
  });
  expect(line.height).toBeGreaterThan(line.lineHeight);
  const bounds = (await add.boundingBox())!;
  const handleBounds = (await handle.boundingBox())!;
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(handleBounds.x + 0.5);
  expect(line.left - (handleBounds.x + handleBounds.width)).toBeCloseTo(4, 0);
  expect(bounds.y + bounds.height / 2).toBeCloseTo(line.top + line.lineHeight / 2, 0);
  expect(handleBounds.y + handleBounds.height / 2).toBeCloseTo(line.top + line.lineHeight / 2, 0);

  const typography = await page.addStyleTag({
    content: `.bn-editor h1 { line-height: ${line.lineHeight + 16}px; }`,
  });
  await expect.poll(async () => (await add.boundingBox())?.y).toBeCloseTo(bounds.y + 8, 0);
  await typography.evaluate((element) => element.remove());
  await expect.poll(async () => (await add.boundingBox())?.y).toBeCloseTo(bounds.y, 0);

  await page.mouse.move(line.left - 2, bounds.y + bounds.height / 2);
  await expect(add).toBeVisible();
  await add.click();
  const option = menu.getByRole('option', { name: 'Heading 1', selected: true });
  await expect(option).toHaveAccessibleDescription('Top-level heading');
  await expectRenderedIcon(option, 'heading-1');
  await expect(option.locator('kbd')).toHaveText(/1$/);
  await expect(option.locator('kbd')).toBeVisible();
  await expect(editor).toBeFocused();

  await page.setViewportSize({ width: 260, height: 640 });
  await expect(option).toBeVisible();
  await expect(option.locator('kbd')).toBeHidden();
});

test('keeps the first-line gap and renders editor icons inside a Taiga dialog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Placement dialog' });
  const paragraph = dialog.getByText(/^Placement paragraph 1 with/);
  await paragraph.hover({ position: { x: 16, y: 12 } });
  const add = dialog.locator(button);
  const handle = dialog.getByRole('button', handleButton);
  await expect(add).toBeVisible();
  await expectRenderedIcon(add, 'plus');
  const line = (await paragraph.boundingBox())!;
  const bounds = (await add.boundingBox())!;
  const handleBounds = (await handle.boundingBox())!;
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(handleBounds.x + 0.5);
  expect(line.x - (handleBounds.x + handleBounds.width)).toBeCloseTo(4, 0);
  expect(bounds.y + bounds.height / 2).toBeCloseTo(line.y + line.height / 2, 0);
  await add.click();
  const menu = page.locator(panel);
  await expect(menu).toBeVisible();
  await expectRenderedIcon(menu.getByRole('option', { name: 'Heading 1', exact: true }), 'heading-1');
  await expect(dialog.locator('.bn-editor')).toBeFocused();
});

test('reuses an empty block and resumes typing there after Escape', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  const blocks = editor.locator(block);
  await expect(blocks).toHaveCount(2);
  const empty = blocks.nth(1);
  const id = await empty.getAttribute('data-id');
  await empty.hover();
  const add = page.locator(button);
  await expect(add).toHaveAccessibleName('Add block');
  await page.getByRole('button', { name: 'Open placement fixture' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', handleButton)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator(panel)).toBeVisible();
  await expect(editor).toBeFocused();
  await expect(blocks).toHaveCount(2);
  await expect(empty).toHaveText('');
  expect(await caretBlock(editor)).toBe(id);
  await page.keyboard.press('Escape');
  await expect(page.locator(panel)).toHaveCount(0);
  await page.keyboard.type('New text');
  await expect(empty).toHaveText('New text');
});

test('aligns the add button with the editable slot of a custom Angular block', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  await page.getByRole('button', { name: 'Mount custom block editor' }).click();
  const region = page.getByRole('region', { name: 'Custom block editor' });
  const callout = region.locator(`${block}[data-id="callout"]`);
  const slot = callout.getByText('Editable callout');
  const add = region.locator(button);
  const handle = region.getByRole('button', handleButton);

  await slot.hover();
  await expect(add).toBeVisible();
  const firstLineCenter = await slot.evaluate((element) =>
    element.getBoundingClientRect().top + parseFloat(getComputedStyle(element).lineHeight) / 2,
  );
  const bounds = (await add.boundingBox())!;
  const handleBounds = (await handle.boundingBox())!;
  const outer = (await callout.boundingBox())!;
  expect(bounds.y + bounds.height / 2).toBeCloseTo(firstLineCenter, 0);
  expect(outer.x - (handleBounds.x + handleBounds.width)).toBeCloseTo(4, 0);
});

test('reuses an empty nested block when the schema has no paragraph', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  await page.getByRole('button', { name: 'Mount heading-only editor' }).click();
  const region = page.getByRole('region', { name: 'Heading-only editor' });
  const editor = region.locator('.bn-editor');
  const add = region.locator(button);
  await region.getByText('Parent heading').hover();
  await expect(add).toHaveCount(0);

  const child = editor.locator(`${block}[data-id="empty-child"]`);
  await child.hover();
  await expect(add).toBeVisible();
  await add.click();
  await expect(page.locator(panel)).toBeVisible();
  await expect(editor.locator(block)).toHaveCount(2);
  expect(await caretBlock(editor)).toBe('empty-child');
  await page.keyboard.press('Escape');
  await page.keyboard.type('Child heading');
  await expect(child).toHaveText('Child heading');
  await child.hover();
  await expect(region.getByRole('button', handleButton)).toBeVisible();
  await expect(add).toHaveCount(0);
  await page.keyboard.press('Shift+Home');
  await page.keyboard.press('Backspace');
  await expect(child).toHaveText('');
  await region.getByText('Parent heading').hover();
  await child.hover();
  await expect(add).toBeVisible();
});

test('follows adjacent blocks, then inserts and executes in the intended paragraph', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const editor = fixture.locator('.bn-editor');
  const blocks = editor.locator(block);
  const add = fixture.locator(button);
  const first = blocks.nth(0);
  const second = blocks.nth(1);
  const thirdId = await blocks.nth(2).getAttribute('data-id');
  const initialCount = await blocks.count();
  const hoverNearText = { position: { x: 16, y: 15 } };
  await first.hover(hoverNearText);
  await expect(add).toBeVisible();
  const firstTop = (await add.boundingBox())!.y;
  await second.hover(hoverNearText);
  await expect.poll(async () => (await add.boundingBox())?.y).toBeGreaterThan(firstTop);
  await add.hover();
  await expect(add).toBeVisible();
  await add.click();

  const menu = page.locator(panel);
  await expect(menu).toBeVisible();
  await expect(blocks).toHaveCount(initialCount + 1);
  const inserted = blocks.nth(2);
  await expect(inserted).toHaveText('');
  await expect(blocks.nth(3)).toHaveAttribute('data-id', thirdId!);
  expect(await caretBlock(editor)).toBe(await inserted.getAttribute('data-id'));
  await page.keyboard.type('bullet');
  await expect(menu.locator('.title')).toHaveText(['Bullet List']);
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await page.keyboard.type('New item');
  await expect(inserted.locator('[data-content-type="bulletListItem"]')).toHaveText('New item');
  await expect(second).toContainText('Placement paragraph 2');

  await second.hover(hoverNearText);
  await expect(add).toBeVisible();
  await fixture.locator('.placement-scroll').evaluate((element) => { element.scrollTop += 32; });
  await expect(add).toHaveCount(0);
});

test('inserts a divider with + and continues in the existing next block', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await page.keyboard.type('Next');
  await editor.locator('p').first().hover();
  await page.locator(button).click();
  const menu = page.locator(panel);
  for (const name of ['Quote', 'Code Block', 'Divider']) {
    await expect(menu.getByRole('option', { name, exact: true })).toBeAttached();
  }
  await menu.getByRole('option', { name: 'Divider' }).click();
  await expect(editor).toBeFocused();
  await page.keyboard.type('!');
  await expect(editor.locator('[data-content-type]')).toHaveText(['Editable document', '', 'Next!']);
  await expect(editor.locator('hr')).toBeVisible();
});

test('cleans up the button for read-only mode and editor replacement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' });
  const add = first.locator(button);
  await first.getByText('First document').hover();
  await expect(add).toBeVisible();
  await page.getByRole('button', { name: 'Make first editor read-only' }).evaluate((element) => element.click());
  await expect(add).toHaveCount(0);
  await first.getByText('First document').hover();
  await expect(add).toHaveCount(0);

  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await first.getByText('First document').hover();
  const staleButton = await add.elementHandle();
  await page.getByRole('button', { name: 'Replace first editor' }).evaluate((element) => element.click());
  await expect(first.getByText('Replacement document')).toBeVisible();
  await expect(add).toHaveCount(0);
  expect(await staleButton!.evaluate((element) => element.isConnected)).toBe(false);
  await page.getByRole('button', { name: 'Mount retired editor' }).click();
  await page.getByRole('region', { name: 'Retired editor' }).getByText('First document').hover();
  await expect(page.locator(button)).toHaveCount(0);
  await first.getByText('Replacement document').hover();
  await expect(add).toBeVisible();
});

test('keeps the action menu on the hovered block and moves it with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const editor = page.locator('placement-fixture .bn-editor');
  const blocks = editor.locator(block);
  const first = blocks.nth(0);
  const second = blocks.nth(1);
  const firstId = await first.getAttribute('data-id');
  const secondId = await second.getAttribute('data-id');
  await first.click({ position: { x: 16, y: 12 } });
  await second.hover({ position: { x: 16, y: 12 } });
  const handle = page.getByRole('button', handleButton);
  await handle.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  const position = await handle.boundingBox();
  await first.hover({ position: { x: 16, y: 12 } });
  expect(await handle.boundingBox()).toEqual(position);
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem', { name: 'Move up' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(first).toHaveAttribute('data-id', secondId!);
  await expect(second).toHaveAttribute('data-id', firstId!);
  await expect(editor).toBeFocused();

  await first.hover({ position: { x: 16, y: 12 } });
  await handle.click();
  await menu.getByRole('menuitem', { name: 'Move down' }).click();
  await expect(second).toHaveAttribute('data-id', secondId!);
});

test('dismisses the action menu on Escape and deletes the hovered block by pointer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Placement dialog' });
  const first = dialog.getByText(/^Placement paragraph 1 with/);
  const second = dialog.getByText(/^Placement paragraph 2 with/);
  await first.click({ position: { x: 16, y: 12 } });
  await second.hover({ position: { x: 16, y: 12 } });
  const handle = dialog.getByRole('button', handleButton);
  const menu = page.getByRole('menu');
  await handle.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(second).toBeVisible();
  await expect(dialog.locator('.bn-editor')).toBeFocused();
  await first.hover({ position: { x: 16, y: 12 } });
  await second.hover({ position: { x: 16, y: 12 } });
  await handle.click();
  await menu.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(second).toHaveCount(0);
  await expect(first).toBeVisible();
});

test('releases the action menu when its editor becomes read-only or is replaced', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' });
  const handle = first.getByRole('button', handleButton);
  const menu = page.getByRole('menu');
  await first.getByText('First document').hover();
  await handle.click();
  await expect(menu).toBeVisible();
  await page.getByRole('menuitem', { name: 'Colors' }).hover();
  await expect(page.getByRole('menuitemradio', { name: 'Red' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Make first editor read-only' }).evaluate((element) => element.click());
  await expect(menu).toHaveCount(0);
  await expect(handle).toHaveCount(0);

  await page.getByRole('button', { name: 'Make first editor editable' }).click();
  await first.getByText('First document').hover();
  await handle.click();
  await expect(menu).toBeVisible();
  await page.getByRole('menuitem', { name: 'Colors' }).hover();
  await expect(page.getByRole('menuitemradio', { name: 'Red' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Replace first editor' }).evaluate((element) => element.click());
  await expect(menu).toHaveCount(0);
  await expect(first.getByText('Replacement document')).toBeVisible();
  await first.getByText('Replacement document').hover();
  await handle.click();
  await expect(menu).toBeVisible();
});

test('deletes the selected blocks by keyboard when the handle is in the selection', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const editor = page.locator('placement-fixture .bn-editor');
  const first = editor.getByText(/^Placement paragraph 1 with/);
  const second = editor.getByText(/^Placement paragraph 2 with/);
  const third = editor.getByText(/^Placement paragraph 3 with/);
  await first.click({ position: { x: 16, y: 12 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+End');
  await expect.poll(() => page.evaluate(() => getSelection()?.toString()))
    .toContain('Placement paragraph 2');

  await second.hover({ position: { x: 16, y: 12 } });
  const handle = page.getByRole('button', handleButton);
  await handle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Colors' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(first).toHaveCount(0);
  await expect(second).toHaveCount(0);
  await expect(third).toBeVisible();
  await expect(editor).toBeFocused();
});

test('drags the hovered block past its neighbor and can undo the reorder', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const blocks = page.locator('placement-fixture .bn-editor').locator(block);
  const first = blocks.nth(0);
  const second = blocks.nth(1);
  const firstId = (await first.getAttribute('data-id'))!;
  const secondId = (await second.getAttribute('data-id'))!;
  const count = await blocks.count();
  const handle = page.getByRole('button', handleButton);

  await first.click({ position: { x: 16, y: 12 } });
  await second.hover({ position: { x: 16, y: 12 } });
  await handle.hover();
  const { x, y, width, height } = (await handle.boundingBox())!;
  const target = (await first.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 12, y + height / 2);
  const preview = page.locator('.bn-drag-preview');
  await expect(preview).toContainText('Placement paragraph 2');
  await page.mouse.move(target.x + 22, target.y + 4);
  await page.mouse.move(target.x + 24, target.y + 5);
  await page.mouse.up();
  await expect(first).toHaveAttribute('data-id', secondId);
  await expect(second).toHaveAttribute('data-id', firstId);
  await expect(blocks).toHaveCount(count);
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(preview).toHaveCount(0);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(first).toHaveAttribute('data-id', firstId);
  await expect(second).toHaveAttribute('data-id', secondId);
});

test('releases the drag handle after cancellation and follows another block', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const blocks = page.locator('placement-fixture .bn-editor').locator(block);
  const first = blocks.nth(0);
  const second = blocks.nth(1);
  const firstId = (await first.getAttribute('data-id'))!;
  const secondId = (await second.getAttribute('data-id'))!;
  const handle = page.getByRole('button', handleButton);

  await first.hover({ position: { x: 16, y: 12 } });
  await handle.hover();
  const { x, y, width, height } = (await handle.boundingBox())!;
  const target = (await second.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 12, y + height / 2);
  await page.mouse.move(target.x + 16, target.y + 12);
  const preview = page.locator('.bn-drag-preview');
  await expect(preview).toContainText('Placement paragraph 1');
  expect(await handle.boundingBox()).toEqual({ x, y, width, height });
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await expect(handle).toHaveCount(0);
  await expect(preview).toHaveCount(0);
  await expect(first).toHaveAttribute('data-id', firstId);
  await expect(second).toHaveAttribute('data-id', secondId);
  await second.hover({ position: { x: 20, y: 12 } });
  await expect.poll(async () => (await handle.boundingBox())?.y).toBeGreaterThan(y);
  await handle.click();
  await expect(page.getByRole('menu')).toBeVisible();
});

test('removes the drag preview when the editor is replaced during a drag', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const region = page.getByRole('region', { name: 'First editor' });
  const handle = region.getByRole('button', handleButton);
  await region.getByText('First document').hover();
  await handle.hover();
  const { x, y, width, height } = (await handle.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 12, y + height / 2);
  const preview = page.locator('.bn-drag-preview');
  await expect(preview).toContainText('First document');
  await page.getByRole('button', { name: 'Replace first editor' }).evaluate((element) => element.click());
  await expect(preview).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await region.getByText('Replacement document').hover();
  await handle.click();
  await expect(page.getByRole('menu')).toBeVisible();
  expect(errors).toEqual([]);
});

test('colors the frozen block, exposes the current choices and resets them by keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const editor = page.locator('placement-fixture .bn-editor');
  const first = editor.locator(block).nth(0);
  const target = editor.locator(block).nth(1);
  const content = target.locator('.bn-block-content');
  const handle = page.getByRole('button', handleButton);
  const colors = page.getByRole('menuitem', { name: 'Colors' });
  const palette = page.getByRole('menu').filter({ has: page.getByRole('menuitemradio') });
  const text = palette.getByRole('group', { name: 'Text' });
  const background = palette.getByRole('group', { name: 'Background' });
  const red = text.getByRole('menuitemradio', { name: 'Red' });
  const auto = text.getByRole('menuitemradio').first();

  await first.click({ position: { x: 16, y: 12 } });
  await target.hover({ position: { x: 16, y: 12 } });
  await handle.click();
  await colors.hover();
  await expect(red).toBeVisible();
  await expect(auto).toHaveAttribute('aria-checked', 'true');
  await expect(red.locator('.swatch')).toHaveCSS('color', 'rgb(153, 74, 55)');
  await red.click();
  await expect(palette).toBeHidden();
  await expect(content).toHaveAttribute('data-text-color', 'red');
  await expect(content).toHaveCSS('color', 'rgb(153, 74, 55)');
  await expect(first.locator('[data-text-color]')).toHaveCount(0);
  await expect(editor).toBeFocused();
  expect(await caretBlock(editor)).toBe(await first.getAttribute('data-id'));

  await target.hover({ position: { x: 16, y: 12 } });
  await handle.press('Enter');
  await colors.focus();
  await page.keyboard.press('ArrowRight');
  await expect(auto).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(text.getByRole('menuitemradio', { name: 'Gray' })).toBeFocused();
  await expect(red).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
  await expect(colors).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(auto).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(content).not.toHaveAttribute('data-text-color', 'red');
  await expect(palette).toHaveCount(0);
  await expect(colors).toHaveCount(0);

  await page.locator('tui-root').evaluate((element) => element.setAttribute('tuiTheme', 'dark'));
  await target.hover({ position: { x: 16, y: 12 } });
  await handle.click();
  await colors.hover();
  const blue = background.getByRole('menuitemradio', { name: 'Blue' });
  await expect(blue.locator('.swatch')).toHaveCSS('background-color', 'rgb(0, 61, 91)');
  await blue.click();
  await expect(content).toHaveAttribute('data-background-color', 'blue');
  await expect(content).toHaveCSS('background-color', 'rgb(0, 61, 91)');
});

test('omits block colors for a custom block without color properties', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  await page.getByRole('button', { name: 'Mount custom block editor' }).click();
  const region = page.getByRole('region', { name: 'Custom block editor' });
  await region.getByText('Editable callout').hover();
  await region.getByRole('button', handleButton).click();
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Colors' })).toHaveCount(0);
});
