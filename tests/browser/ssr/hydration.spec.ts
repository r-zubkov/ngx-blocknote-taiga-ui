import { expect, test } from '@playwright/test';

test('hydrates the server-rendered shell, runs a slash command, and applies a themed color', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || /NG05\d\d/.test(message.text())) {
      errors.push(message.text());
    }
  });

  const browserScripts = Promise.withResolvers<void>();
  await page.route(/\/main(?:-[\w-]+)?\.js(?:\?|$)/, async (route) => {
    await browserScripts.promise;
    await route.continue();
  });

  const heading = page.getByRole('heading', { name: 'Editor integration' });
  const editor = page.locator('ngx-blocknote .bn-editor[contenteditable="true"]');
  let serverHeading;
  try {
    const response = await page.goto('/', { waitUntil: 'commit' });
    expect(response?.ok()).toBe(true);
    expect(await response?.text()).toMatch(/<h1[^>]*>Editor integration<\/h1>/);
    await expect(heading).toBeVisible();
    await expect(editor).toHaveCount(0);
    serverHeading = await heading.elementHandle();
  } finally {
    browserScripts.resolve();
  }

  await expect(editor).toHaveText('Editable document');
  expect(await serverHeading.evaluate((node) => node.isConnected)).toBe(true);
  await expect(heading).toHaveCount(1);
  await expect(page.locator('ngx-blocknote-taiga-ui')).toHaveCount(1);
  await expect(editor).toHaveCount(1);

  await editor.press('End');
  await editor.pressSequentially(' /h1');
  await expect(page.getByRole('option', { name: 'Heading 1', selected: true })).toBeVisible();
  await editor.press('Enter');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(editor).toBeFocused();
  await page.keyboard.type('Hydrated heading');
  await expect(editor.locator('h1')).toHaveText('Hydrated heading');

  await page.locator('tui-root').evaluate((element) => element.setAttribute('tuiTheme', 'dark'));
  await editor.press('Shift+Home');
  await page.getByRole('button', { name: 'Colors' }).click();
  await page.getByRole('group', { name: 'Text', exact: true })
    .getByRole('option', { name: 'Red', exact: true }).click();
  await expect(editor.locator('[data-style-type="textColor"][data-value="red"]'))
    .toHaveCSS('color', 'rgb(230, 151, 131)');
  expect(errors).toEqual([]);
});
