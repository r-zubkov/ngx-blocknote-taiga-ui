import { expect, test as base, type Locator } from '@playwright/test';

const test = base.extend<{ browserErrors: void }>({
  browserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(`${message.text()} (${message.location().url})`);
        }
      });
      await page.exposeFunction('reportWindowError', (message: string) => {
        errors.push(message);
      });
      await page.addInitScript(() => {
        const browser = window as Window & { reportWindowError: (message: string) => Promise<void> };
        window.addEventListener('error', (event) => {
          if (event.message) {
            void browser.reportWindowError(event.message);
          }
        });
      });

      await use();

      // ResizeObserver reports undelivered notifications at the end of a render cycle.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

test.use({ reducedMotion: 'reduce' });

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox();
  if (!bounds) {
    throw new Error('Expected a rendered element');
  }
  return bounds;
}

test('tracks a caret on both scroll axes and hides when the scrollport clips it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const scroll = fixture.locator('.placement-scroll');
  const paragraph = fixture.getByText(/^Placement paragraph 5 with/);
  const anchor = fixture.getByTestId('placement-anchor');
  const panel = page.getByTestId('placement-panel');
  await fixture.getByRole('button', { name: 'Caret' }).click();
  await paragraph.click();
  await page.keyboard.press('Home');
  for (let index = 0; index < 18; index++) {
    await page.keyboard.press('ArrowRight');
  }
  await expect(panel).toHaveText('Caret popup');
  await expect(fixture.locator('.bn-editor')).toBeFocused();
  await expect(
    page.locator('tui-root tui-popups tui-dropdown').getByTestId('placement-panel'),
  ).toHaveCount(1);

  // Wait for the placement frame to catch up with the final keyboard move.
  await expect.poll(async () => anchor.evaluate((element) => {
    const selection = element.ownerDocument.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed) {
      return false;
    }
    const caret = selection.getRangeAt(0).getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    return Math.abs(bounds.x - caret.x) < 1 && Math.abs(bounds.y - caret.y) < 1;
  })).toBe(true);

  await expect.poll(async () => {
    const caret = await box(anchor);
    return (await box(panel)).y - caret.y - caret.height;
  }).toBeGreaterThanOrEqual(0);
  const before = await box(panel);
  const originalAnchor = await box(anchor);
  await scroll.evaluate((element) => element.scrollTo(55, 30));
  await expect.poll(async () => Math.round((await box(anchor)).x - originalAnchor.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(anchor)).y - originalAnchor.y)).toBe(-30);
  await expect.poll(async () => Math.round((await box(panel)).x - before.x)).toBe(-55);
  await expect.poll(async () => Math.round((await box(panel)).y - before.y)).toBe(-30);

  await scroll.evaluate((element) => element.scrollTo(0, 1000));
  await expect(panel).toHaveCount(0);
  await scroll.evaluate((element) => element.scrollTo(0, 0));
  await expect(panel).toHaveText('Caret popup');
  await scroll.evaluate((element) => (element.scrollLeft = element.scrollWidth));
  await expect(panel).toHaveCount(0);
});

test('flips a selection popup above the anchor and keeps it within the viewport', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement fixture' }).click();
  const fixture = page.locator('placement-fixture');
  const anchor = fixture.getByTestId('placement-anchor');
  const panel = page.getByTestId('placement-panel');
  const paragraph = fixture.getByText(/^Placement paragraph 5 with/);
  await fixture.getByRole('button', { name: 'Selection' }).click();
  await paragraph.click();
  await page.keyboard.press('End');
  for (let index = 0; index < 5; index++) {
    await page.keyboard.press('Shift+ArrowLeft');
  }
  await expect(panel).toHaveText('Selection popup');
  const selection = await box(anchor);
  const dropdown = page.locator('tui-popups tui-dropdown').filter({ has: panel });
  const height = Math.ceil(selection.y + selection.height + 16);
  const width = Math.ceil(selection.x + selection.width + 24);
  await page.setViewportSize({ width, height });
  await expect.poll(async () => {
    const popup = await box(dropdown);
    const current = await box(anchor);
    return popup.y + popup.height <= current.y && popup.x >= 0 && popup.x + popup.width <= width;
  }).toBe(true);

  await page.keyboard.press('ArrowRight');
  await expect(panel).toHaveCount(0);
});

test('places a block popup above the dialog overlay and removes it when the dialog closes', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open placement dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Placement dialog' });
  const scroll = dialog.locator('.placement-scroll');
  const paragraph = dialog.getByText(/^Placement paragraph 5 with/);
  const anchor = dialog.getByTestId('placement-anchor');
  const panel = page.getByTestId('placement-panel');
  await dialog.getByRole('button', { name: 'Block' }).click();
  await paragraph.hover();
  await expect(panel).toHaveText('Block popup');
  const block = await box(paragraph);
  const reference = await box(anchor);
  expect(reference.y).toBeLessThanOrEqual(block.y + block.height);
  expect(reference.y + reference.height).toBeGreaterThanOrEqual(block.y);
  await expect.poll(() =>
    panel.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }),
  ).toBe(true);

  await scroll.evaluate((element) => element.scrollTo(0, 1000));
  await expect(panel).toHaveCount(0);
  await scroll.evaluate((element) => element.scrollTo(0, 0));
  await page.mouse.move(0, 0);
  await paragraph.hover();
  await expect(panel).toHaveText('Block popup');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(panel).toHaveCount(0);
});
