import { expect, test, type Locator } from '@playwright/test';

const block = '.bn-block[data-node-type="blockContainer"]';
const button = 'ngx-blocknote-taiga-block-side-menu button';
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
  await expect(icon.locator('path, line, polyline').first()).toBeAttached();
}

test('centers the add button on the first line of a wrapped heading', async ({ page }) => {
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
  await heading.hover({ position: { x: 10, y: 15 } });
  await expect(add).toBeVisible();
  await expectRenderedIcon(add, 'plus');
  const line = await heading.evaluate((element) => {
    const { left, top, height } = element.getBoundingClientRect();
    return { left, top, height, lineHeight: parseFloat(getComputedStyle(element).lineHeight) };
  });
  expect(line.height).toBeGreaterThan(line.lineHeight);
  const bounds = (await add.boundingBox())!;
  expect(line.left - (bounds.x + bounds.width)).toBeCloseTo(4, 0);
  expect(bounds.y + bounds.height / 2).toBeCloseTo(line.top + line.lineHeight / 2, 0);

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
  await expect(add).toBeVisible();
  await expectRenderedIcon(add, 'plus');
  const line = (await paragraph.boundingBox())!;
  const bounds = (await add.boundingBox())!;
  expect(line.x - (bounds.x + bounds.width)).toBeCloseTo(4, 0);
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

  await slot.hover();
  await expect(add).toBeVisible();
  const firstLineCenter = await slot.evaluate((element) =>
    element.getBoundingClientRect().top + parseFloat(getComputedStyle(element).lineHeight) / 2,
  );
  const bounds = (await add.boundingBox())!;
  const outer = (await callout.boundingBox())!;
  expect(bounds.y + bounds.height / 2).toBeCloseTo(firstLineCenter, 0);
  expect(outer.x - (bounds.x + bounds.width)).toBeCloseTo(4, 0);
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
