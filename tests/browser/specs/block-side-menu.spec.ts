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
  await first.hover();
  await expect(add).toBeVisible();
  const firstTop = (await add.boundingBox())!.y;
  await second.hover();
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
  await expect(menu.getByRole('option')).toHaveText(['Bullet List']);
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await page.keyboard.type('New item');
  await expect(inserted.locator('[data-content-type="bulletListItem"]')).toHaveText('New item');
  await expect(second).toContainText('Placement paragraph 2');

  await second.hover();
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
