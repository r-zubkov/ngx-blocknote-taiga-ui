import { expect, test, type Locator, type Page } from '@playwright/test';

const panel = 'tui-dropdown .panel';

async function insert(editor: Locator, command: string) {
  await editor.press('End');
  await editor.press('Enter');
  await editor.pressSequentially('/' + command);
  await editor.press('Enter');
}

test('flips the embed panel above audio when only part of the form fits below', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 });
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await editor.press('/');
  await page.getByRole('option', { name: 'Audio', exact: true }).click();
  const input = page.getByPlaceholder('Enter URL');
  await input.press('Escape');
  await expect(page.locator(panel)).toBeHidden();
  const audio = editor.locator('.bn-add-file-button');
  await audio.evaluate(button => {
    button.closest<HTMLElement>('.bn-editor')!.style.marginTop =
      (window.innerHeight - 106 - button.getBoundingClientRect().bottom) + 'px';
  });
  await audio.click();
  await expect(input).toBeFocused();
  const popup = page.locator(panel);
  await expect(popup).toBeInViewport({ ratio: 1 });
  const bounds = (await popup.boundingBox())!;
  expect(bounds.y + bounds.height).toBeLessThan((await audio.boundingBox())!.y);
  await input.press('Escape');
  await expect(editor).toBeFocused();
});

async function upload(page: Page, name: string) {
  await page.locator(panel).locator('input[type=file]').setInputFiles({
    name, mimeType: 'image/png', buffer: Buffer.from('test'),
  });
}

test('embeds an image, keeps its block ID on replacement and restores focus on Escape', async ({ page }) => {
  await page.route('**/*.png', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'),
  }));
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await insert(editor, 'image');
  const popup = page.locator(panel);
  const input = popup.getByRole('textbox', { name: 'Enter URL' });
  await expect(input).toBeFocused();
  await expect(popup.getByRole('tab')).toHaveText(['Embed']);
  const block = editor.locator('[data-content-type=image]');
  const id = await block.locator('..').getAttribute('data-id');
  expect(id).toBeTruthy();
  await input.fill('/first.png');
  await input.press('Enter');
  await expect(popup).toBeHidden();
  const image = block.locator('img');
  await expect(image).toHaveAttribute('src', '/first.png');
  await image.click();
  const replace = page.getByRole('button', { name: 'Replace image' });
  await replace.click();
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(editor).toBeFocused();
  await expect(popup).toBeHidden();
  await image.click();
  await replace.click();
  await input.fill('/second.png');
  await popup.getByRole('button', { name: 'Embed image' }).click();
  await expect(image).toHaveAttribute('src', '/second.png');
  expect(await block.locator('..').getAttribute('data-id')).toBe(id);
});

test('opens the same file panel from + and an empty attachment', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.bn-editor');
  await editor.locator('p').first().hover();
  await page.getByRole('button', { name: 'Add block' }).click();
  await page.getByRole('option', { name: 'File', exact: true }).click();
  const input = page.getByPlaceholder('Enter URL');
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(page.locator(panel)).toBeHidden();
  await editor.locator('.bn-add-file-button').click();
  await expect(input).toBeFocused();
  await input.fill('/files/notes.txt');
  await page.getByRole('button', { name: 'Embed file' }).click();
  await expect(editor.locator('.bn-file-name')).toHaveText('notes.txt');
  await expect(editor.locator('p').first()).toHaveText('Editable document');
});

test('localizes the media commands and uses the selected block type for the file chooser', async ({ page }) => {
  await page.goto('/?ru&upload');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await editor.press('/');
  await page.getByRole('option', { name: 'Видео', exact: true }).click();
  const popup = page.locator(panel);
  await expect(popup.getByRole('tab')).toHaveText(['Загрузить', 'Вставить']);
  await expect(popup.getByRole('button', { name: 'Загрузить видео' })).toBeFocused();
  await expect(popup.locator('input[type=file]')).toHaveAttribute('accept', 'video/*');
  await popup.getByRole('tab', { name: 'Вставить' }).click();
  await expect(popup.getByPlaceholder('Введите URL')).toBeFocused();
  await popup.getByRole('button', { name: 'Вставить видео' }).press('Escape');
  await expect(popup).toHaveCount(0);
  await insert(editor, 'audio');
  await expect(popup.locator('input[type=file]')).toHaveAttribute('accept', 'audio/*');
  await expect(popup.getByRole('button', { name: 'Загрузить аудио' })).toBeFocused();
});

test('omits media commands when the file panel extension is disabled', async ({ page }) => {
  await page.goto('/?noFilePanel');
  const editor = page.locator('.bn-editor');
  await editor.press('End');
  await editor.press('Enter');
  await editor.press('/');
  await expect(page.getByRole('option', { name: 'Paragraph' })).toBeAttached();
  await expect(page.getByRole('group', { name: 'Media' })).toHaveCount(0);
});

test('supports tab switching, reports a failed upload and retries the same file', async ({ page }) => {
  await page.goto('/?upload');
  await insert(page.locator('.bn-editor'), 'image');
  const popup = page.locator(panel);
  const choose = popup.getByRole('button', { name: 'Upload image' });
  await expect(choose).toBeFocused();
  await expect(popup.locator('input[type=file]')).toHaveAttribute('accept', 'image/*');
  await popup.getByRole('tab', { name: 'Upload' }).press('ArrowRight');
  await expect(popup.getByPlaceholder('Enter URL')).toBeFocused();
  await popup.getByRole('tab', { name: 'Upload' }).click();
  await upload(page, 'fail.png');
  await expect(popup).toHaveAttribute('aria-busy', 'true');
  await expect(choose).toBeDisabled();
  await expect(popup.getByRole('alert')).toHaveText('Error: Upload failed');
  await expect(choose).toBeFocused();
  await upload(page, 'fail.png');
  await expect(popup.getByRole('alert')).toBeHidden();
  await expect(popup.getByRole('alert')).toBeVisible();
  await upload(page, 'ok.png');
  await expect(popup).toBeHidden();
  await expect(page.locator('.bn-editor img')).toHaveAttribute('src', '/ok.png');
});

test('passes the target block ID to uploadFile and applies returned block props', async ({ page }) => {
  await page.goto('/?upload');
  const editor = page.locator('.bn-editor');
  await insert(editor, 'file');
  const id = await editor.locator('[data-content-type=file]').locator('..').getAttribute('data-id');
  expect(id).toBeTruthy();
  await upload(page, 'notes.txt');
  await expect(editor.locator('.bn-file-name')).toHaveText(id!);
});

for (const action of ['Remove attachment', 'Replace first editor']) {
  test('ignores a pending upload after ' + action, async ({ page }) => {
    await page.goto('/?upload');
    await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
    const first = page.getByRole('region', { name: 'First editor' }).locator('.bn-editor');
    await insert(first, 'file');
    await upload(page, 'notes.txt');
    await expect(page.locator(panel)).toHaveAttribute('aria-busy', 'true');
    await page.getByRole('button', { name: action }).evaluate((button: HTMLButtonElement) => button.click());
    await expect(page.locator(panel)).toBeHidden();
    await page.getByRole('button', { name: 'Finish upload' }).click();
    if (action === 'Replace first editor') {
      await page.getByRole('button', { name: 'Mount retired editor' }).click();
      await expect(page.getByRole('region', { name: 'Retired editor' }).locator('.bn-add-file-button')).toBeVisible();
    }
    await expect(first.locator('[data-content-type=file]')).toHaveCount(0);
  });
}
