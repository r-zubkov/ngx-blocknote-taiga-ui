import { expect, test, type Page } from '@playwright/test';
import { ru } from '@blocknote/core/locales';

const toolbar = '[role=toolbar]';
const file = { type: 'file', props: { name: 'notes.txt', url: '/stored/notes.txt' } };

async function restore(page: Page, block = file, options = '') {
  await page.context().route('**/*.txt', route => route.fulfill({ contentType: 'text/plain', body: 'Saved attachment' }));
  await page.route('**/*.png', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'),
  }));
  await page.goto('/');
  await page.evaluate(block => {
    localStorage.setItem('attachment-draft', JSON.stringify([{ type: 'paragraph', content: 'First' }, block]));
  }, block);
  await page.goto('/?draft&' + options);
  await page.reload();
  const attachment = page.locator('[data-content-type=' + block.type + ']');
  await attachment.click({ position: { x: 12, y: 2 } });
  return attachment;
}

async function expectActions(page: Page, labels: string[]) {
  const buttons = page.locator(toolbar).getByRole('button');
  await expect(buttons).toHaveCount(labels.length);
  for (const [index, label] of labels.entries()) {
    await expect(buttons.nth(index)).toHaveAccessibleName(label);
  }
  await expect(buttons.first()).toHaveAttribute('tabindex', '0');
}

test('edits file metadata live, restores focus and supports undo', async ({ page }) => {
  const block = await restore(page);
  const editor = page.locator('.bn-editor');
  await expectActions(page, ['Edit caption', 'Replace file', 'Rename file', 'Delete file', 'Download file']);
  await editor.press('Alt+F10');
  const caption = page.getByRole('button', { name: 'Edit caption' });
  await expect(caption).toBeFocused();
  await caption.press('Enter');
  const field = page.getByRole('textbox', { name: 'Edit caption' });
  await expect(field).toBeFocused();
  await field.fill('Meeting notes');
  await expect(block).toContainText('Meeting notes');
  await field.press('Enter');
  await expect(editor).toBeFocused();
  await editor.press('Alt+F10');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const rename = page.getByRole('button', { name: 'Rename file' });
  await expect(rename).toBeFocused();
  await rename.press('Enter');
  const name = page.getByRole('textbox', { name: 'Rename file' });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('notes.txt');
  await name.fill('summary.txt');
  await expect(block).toContainText('summary.txt');
  await name.press('Escape');
  await expect(editor).toBeFocused();
  await editor.press('Control+z');
  await expect(block).toContainText('notes.txt');
});

test('updates image alt text and restores caption and name after undoing deletion', async ({ page }) => {
  const block = await restore(page, { type: 'image', props: { name: 'Old', url: '/first.png' } });
  await expectActions(page, ['Edit caption', 'Replace image', 'Alternative text', 'Delete image', 'Download image',
    'Align text left', 'Align text center', 'Align text right']);
  for (const [label, value] of [['Edit caption', 'View'], ['Alternative text', 'Lake']]) {
    await page.getByRole('button', { name: label }).click();
    const field = page.getByRole('textbox', { name: label });
    await expect(field).toBeFocused();
    await field.fill(value);
    await field.press('Enter');
  }
  await expect(block.locator('img')).toHaveAttribute('alt', 'Lake');
  await page.getByRole('button', { name: 'Delete image' }).click();
  await expect(block).toHaveCount(0);
  const editor = page.locator('.bn-editor');
  await expect(editor).toBeFocused();
  await editor.press('Control+z');
  await expect(block.locator('img')).toHaveAttribute('alt', 'Lake');
  await expect(block).toContainText('View');
});

for (const mode of ['', 'readonly']) {
  for (const source of ['', 'resolve']) {
    test('opens the saved attachment after reload ' + (mode || 'editable') + ' ' + (source || 'direct'), async ({ page }) => {
      await restore(page, file, mode + '&' + source);
      const download = page.getByRole('button', { name: 'Download file' });
      if (mode) {
        await expectActions(page, ['Download file']);
      }
      const popup = page.waitForEvent('popup');
      await download.click();
      const tab = await popup;
      await expect(tab.locator('body')).toHaveText('Saved attachment');
      expect(new URL(tab.url()).pathname).toBe((source ? '/resolved' : '') + file.props.url);
    });
  }
}

test('reports a rejected resolver in the editor locale and retries without opening the stored URL', async ({ page }) => {
  await restore(page, file, 'ru&resolve&fail&readonly');
  const label = ru.formatting_toolbar.file_download.tooltip.file;
  await expectActions(page, [label]);
  const download = page.getByRole('button', { name: label });
  await download.click();
  await expect(page.getByRole('alert')).toHaveText(ru.versioning.action_failed);
  expect(page.context().pages()).toHaveLength(1);
  const popup = page.waitForEvent('popup');
  await download.click();
  expect(new URL((await popup).url()).pathname).toBe('/resolved/stored/notes.txt');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('checks the schema, panel availability and selection', async ({ page }) => {
  await restore(page, { ...file, type: 'attachment' });
  await expectActions(page, ['Replace file', 'Delete file', 'Download file']);
  await page.goto('/?draft&noFilePanel');
  await page.locator('[data-content-type=attachment]').click({ position: { x: 12, y: 2 } });
  await expectActions(page, ['Delete file', 'Download file']);
  await page.locator('.bn-editor').press('Control+a');
  await expect(page.getByRole('button', { name: 'Download file' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Delete file' })).toHaveCount(0);
});

test('hides Download for a blank URL', async ({ page }) => {
  await restore(page, { ...file, props: { ...file.props, url: ' ' } });
  await expectActions(page, ['Edit caption', 'Replace file', 'Rename file', 'Delete file']);
});

test('rejects a JavaScript URL without opening a new tab', async ({ page }) => {
  await restore(page, { ...file, props: { ...file.props, url: 'javascript:void(0)' } });
  await page.getByRole('button', { name: 'Download file' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
});

for (const type of ['audio', 'video']) {
  test('orders the ' + type + ' actions before alignment in the dark theme', async ({ page }) => {
    await restore(page, { ...file, type });
    await page.locator('tui-root').evaluate(root => root.setAttribute('tuiTheme', 'dark'));
    const labels = ['Edit caption', 'Replace ' + type, 'Rename ' + type, 'Delete ' + type, 'Download ' + type];
    if (type === 'video') {
      labels.push('Align text left', 'Align text center', 'Align text right');
    }
    await expectActions(page, labels);
  });
}
