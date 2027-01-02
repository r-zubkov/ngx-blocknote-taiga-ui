import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', viewport: { width: 1200, height: 900 } });

async function insertTable(page: Page, viaAdd = false) {
  const editor = page.locator('.bn-editor');
  if (viaAdd) {
    await editor.locator('p').first().hover();
    await page.getByRole('button', { name: 'Add block' }).click();
  } else {
    await editor.press('End');
    await editor.press('Enter');
    await editor.press('/');
  }
  await editor.pressSequentially('table');
  const command = page.getByRole('option', { name: 'Table', exact: true });
  await expect(command).toBeVisible();
  if (viaAdd) {
    await command.click();
  } else {
    await editor.press('Enter');
  }
  await expect(editor.locator('tr')).toHaveCount(2);
  await expect(editor.locator('td')).toHaveCount(6);
  await expect(editor).toBeFocused();
  await page.keyboard.type('A');
  await expect(editor.locator('td').first()).toHaveText('A');
  return editor;
}

const handles = (page: Page) => page.locator('ngx-blocknote-taiga-table-handles');
const item = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true });

test('keeps the same opaque fill on table handles and resize buttons in both themes', async ({ page }) => {
  await page.goto('/?tables');
  const editor = await insertTable(page);
  await editor.locator('td').last().hover();
  const buttons = handles(page).getByRole('button');
  await expect(buttons).toHaveCount(5);
  for (const theme of ['light', 'dark']) {
    await page.locator('tui-root').evaluate((root, value) => root.setAttribute('tuiTheme', value), theme);
    const background = theme === 'light' ? 'rgb(246, 246, 246)' : 'rgb(51, 51, 51)';
    for (const button of await handles(page).locator('.handle').all()) {
      await expect(button).toHaveCSS('background-color', background);
      await button.hover();
      await expect(button).toHaveCSS('background-color', background);
      await expect(button).toHaveCSS('border-style', 'solid');
      await expect(button).toHaveCSS('border-width', '1px');
    }
    const bottom = handles(page).getByRole('button', { name: 'Add row below' });
    const right = handles(page).getByRole('button', { name: 'Add column right' });
    for (const button of [bottom, right]) {
      await expect(button).toHaveCSS('border-width', '0px');
      await expect(button).toHaveCSS('background-color', background);
    }
    const table = (await editor.locator('tbody').boundingBox())!;
    const x = table.x + table.width;
    const y = table.y + table.height;
    await page.mouse.move(x - 20, y + 2);
    await bottom.hover();
    await expect(bottom).toHaveCSS('background-color', background);
    await expect(bottom).toHaveCSS('cursor', 'row-resize');
    await editor.locator('td').last().hover();
    await page.mouse.move(x + 2, y - 20);
    await right.hover();
    await expect(right).toHaveCSS('background-color', background);
    await expect(right).toHaveCSS('cursor', 'col-resize');
    await editor.locator('td').last().hover();
  }
});

test('centers the row and column grips on the table borders', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  const cell = editor.locator('td').last();
  await cell.hover();
  const table = (await editor.locator('tbody').boundingBox())!;
  const bounds = (await cell.boundingBox())!;
  const center = async (name: string) => {
    const grip = (await handles(page).getByRole('button', { name }).locator('svg').boundingBox())!;
    return [grip.x + grip.width / 2, grip.y + grip.height / 2];
  };
  expect(await center('Delete row')).toEqual([table.x, bounds.y + bounds.height / 2]);
  expect(await center('Delete column')).toEqual([bounds.x + bounds.width / 2, table.y]);
});

test('resizing a middle column pushes fixed columns past the editor edge', async ({ page }) => {
  await page.addInitScript(() => {
    const table = {
      type: 'table',
      content: {
        type: 'tableContent',
        columnWidths: [140, 140, 140],
        rows: [{ cells: ['A', 'B', 'C'] }, { cells: ['', '', ''] }],
      },
    };
    localStorage.setItem('attachment-draft', JSON.stringify([table]));
  });
  await page.goto('/?draft');
  const editor = page.locator('.bn-editor');
  await editor.evaluate(element => {
    element.style.width = '500px';
  });
  const cells = editor.locator('tr').first().locator('td');
  const widths = () => cells.evaluateAll(row => row.map(cell => cell.getBoundingClientRect().width));
  await cells.first().click();
  await expect.poll(widths).toEqual([140, 140, 140]);
  const middle = (await cells.nth(1).boundingBox())!;
  const x = middle.x + middle.width - 2;
  const y = middle.y + middle.height / 2;
  await page.mouse.move(x, y);
  await expect(editor).toHaveClass(/resize-cursor/);
  await page.mouse.down();
  await page.mouse.move(x + 180, y, { steps: 10 });
  await expect.poll(widths).toEqual([140, 320, 140]);
  await page.mouse.up();
  await expect.poll(widths).toEqual([140, 320, 140]);

  const wrapper = editor.locator('.tableWrapper');
  await wrapper.evaluate(element => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect.poll(() => wrapper.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await cells.last().hover();
  const addColumn = handles(page).getByRole('button', { name: 'Add column right' });
  await addColumn.hover();
  const rightEdge = (locator: Locator) => locator.evaluate(element => element.getBoundingClientRect().right);
  expect(await rightEdge(addColumn)).toBeLessThanOrEqual(await rightEdge(wrapper));
  await expect(editor).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(widths).toEqual([140, 140, 140]);
});

test('keeps the add-row button under the visible part of a scrolling table', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  const wrapper = editor.locator('.tableWrapper');
  await wrapper.evaluate(element => {
    element.style.width = '240px';
  });
  await editor.locator('tr').last().locator('td').first().hover();
  const bottom = handles(page).getByRole('button', { name: 'Add row below' });
  const viewport = (await wrapper.boundingBox())!;
  for (const fraction of [0, 0.5, 1]) {
    await wrapper.evaluate((element, value) => {
      element.scrollLeft = (element.scrollWidth - element.clientWidth) * value;
    }, fraction);
    const table = (await editor.locator('tbody').boundingBox())!;
    const left = Math.max(viewport.x, table.x);
    const right = Math.min(viewport.x + viewport.width, table.x + table.width);
    await expect.poll(async () => {
      const bounds = (await bottom.boundingBox())!;
      return [bounds.x, bounds.x + bounds.width];
    }).toEqual([left, right]);
    const plus = (await bottom.locator('svg').boundingBox())!;
    expect(plus.x + plus.width / 2).toBeCloseTo((left + right) / 2, 0);
  }
  await bottom.click();
  await expect(editor.locator('tr')).toHaveCount(3);
  await expect(editor).toBeFocused();
});

test('inserts a table with + and extends the last row and column', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page, true);
  await editor.locator('td').first().hover();
  await expect(handles(page).getByRole('button')).toHaveCount(2);
  await editor.locator('td').last().hover();
  await handles(page).getByRole('button', { name: 'Add row below' }).click();
  await expect(editor.locator('tr')).toHaveCount(3);
  await editor.locator('td').last().hover();
  await handles(page).getByRole('button', { name: 'Add column right' }).click();
  await expect(editor.locator('td')).toHaveCount(12);
  await expect(editor.locator('td').first()).toHaveText('A');
});

test('drags the table edges to extend or trim empty cells without losing content', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  const cells = editor.locator('td');
  await cells.last().hover();
  const edge = handles(page).getByRole('button', { name: 'Add row below' });
  const bounds = (await edge.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 62);
  await expect(editor.locator('tr')).toHaveCount(4);
  await page.mouse.up();
  await expect(editor.locator('tr')).toHaveCount(4);
  await cells.last().hover();
  const column = handles(page).getByRole('button', { name: 'Add column right' });
  const right = (await column.boundingBox())!;
  await column.hover();
  await page.mouse.down();
  await page.mouse.move(right.x - 230, right.y + 24);
  await page.mouse.up();
  await expect(cells).toHaveCount(4);
  await expect(cells.first()).toHaveText('A');
});

test('freezes the hovered row and column, applies commands and undoes deletion', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  await editor.locator('td').first().hover();
  const row = handles(page).getByRole('button', { name: 'Delete row' });
  await row.click();
  await expect(page.getByRole('menuitem')).toHaveText(['Delete row', 'Add row above', 'Add row below']);
  await editor.locator('td').last().hover();
  await item(page, 'Add row below').click();
  await expect(editor.locator('tr')).toHaveCount(3);
  await expect(editor.locator('.selectedCell')).toHaveCount(1);
  await expect(editor).toBeFocused();
  await editor.locator('td').first().hover();
  await handles(page).getByRole('button', { name: 'Delete column' }).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Delete column', 'Add column left', 'Add column right']);
  await item(page, 'Delete column').click();
  await expect(editor.locator('td')).toHaveCount(6);
  await expect(editor).not.toContainText('A');
  await page.keyboard.press('Control+z');
  await expect(editor.locator('td').first()).toHaveText('A');
});

test('reaches either handle from the caret and restores editor focus on Escape', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  await page.keyboard.press('Alt+Shift+F10');
  await expect(handles(page).getByRole('button', { name: 'Delete row' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(item(page, 'Add row above')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(editor).toBeFocused();
  await expect(item(page, 'Add row above')).toBeHidden();
  await page.keyboard.press('Alt+Shift+F10');
  await expect(handles(page).getByRole('button', { name: 'Delete row' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(handles(page).getByRole('button', { name: 'Delete column' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(item(page, 'Delete column')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item(page, 'Add column left')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor.locator('td')).toHaveCount(8);
  await expect(editor.locator('td').nth(1)).toHaveText('A');
  await expect(editor).toBeFocused();
  await page.keyboard.press('Alt+Shift+F10');
  await expect(handles(page).getByRole('button', { name: 'Delete row' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(item(page, 'Delete row')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(editor.locator('tr')).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(editor.locator('td').nth(1)).toHaveText('A');
});

test('localizes insertion and row actions and respects the disabled table extension', async ({ page }) => {
  for (const disabled of [false, true]) {
    await page.goto(disabled ? '/?ru&noTableHandles' : '/?ru');
    const editor = page.locator('.bn-editor');
    await editor.press('End');
    await editor.press('Enter');
    await editor.pressSequentially('/table');
    await expect(page.getByRole('option', { name: 'Таблица', exact: true })).toBeVisible();
    await editor.press('Enter');
    await editor.locator('td').first().hover();
    if (disabled) {
      await expect(handles(page).getByRole('button')).toHaveCount(0);
    } else {
      await handles(page).getByRole('button', { name: 'Удалить строку' }).click();
      await expect(page.getByRole('menuitem')).toHaveText([
        'Удалить строку', 'Добавить строку выше', 'Добавить строку ниже',
      ]);
    }
  }
});

test('drags a row and a column, then cancels a drag without moving the cells', async ({ page }) => {
  await page.goto('/');
  const editor = await insertTable(page);
  const cells = editor.locator('td');
  const row = handles(page).getByRole('button', { name: 'Delete row' });
  const column = handles(page).getByRole('button', { name: 'Delete column' });
  async function drag(handle: Locator, target: Locator, count: number) {
    await handle.hover();
    const start = (await handle.boundingBox())!;
    const end = (await target.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2);
    await page.mouse.move(end.x + 32, end.y + 12);
    await page.mouse.move(end.x + 34, end.y + 14);
    await expect(editor.locator('.bn-table-drop-cursor')).toHaveCount(count);
  }
  await cells.first().hover();
  await drag(row, cells.last(), 3);
  await page.mouse.up();
  await expect(cells.nth(3)).toHaveText('A');
  await cells.nth(3).hover();
  await drag(column, cells.last(), 2);
  await page.mouse.up();
  await expect(cells.last()).toHaveText('A');
  await cells.last().hover();
  await drag(row, cells.first(), 3);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(cells.last()).toHaveText('A');
  await cells.first().hover();
  await expect(column).toBeVisible();
  await expect(row).toBeVisible();
});

test('applies header and cell options only where the editor allows them', async ({ page }) => {
  await page.goto('/?tables');
  const editor = await insertTable(page);
  await editor.locator('td').first().hover();
  await handles(page).getByRole('button', { name: 'Delete row' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Header row' }).click();
  await expect(editor.locator('th')).toHaveCount(3);
  await editor.locator('td').last().hover();
  await handles(page).getByRole('button', { name: 'Delete column' }).click();
  await expect(page.getByRole('menuitemcheckbox')).toHaveCount(0);
  await item(page, 'Colors').click();
  await page.getByRole('menuitemradio', { name: 'Red' }).last().click();
  await expect(editor.locator('th').last()).toHaveAttribute('data-background-color', 'red');
  await expect(editor.locator('td').last()).toHaveAttribute('data-background-color', 'red');
  await expect(editor.locator('td').first()).not.toHaveAttribute('data-background-color', 'red');
});

test('merges a cell range and splits it from the cell menu when enabled', async ({ page }) => {
  await page.goto('/?tables');
  const editor = await insertTable(page);
  const first = editor.locator('td').first();
  await first.hover();
  await page.mouse.down();
  await editor.locator('td').nth(1).hover();
  await page.mouse.up();
  await expect(editor.locator('.selectedCell')).toHaveCount(2);
  await page.getByRole('button', { name: 'Merge cells' }).click();
  await expect(first).toHaveAttribute('colspan', '2');
  await first.hover();
  await handles(page).getByRole('button', { name: 'Split cell' }).click();
  await item(page, 'Split cell').click();
  await expect(editor.locator('td')).toHaveCount(6);
  await expect(first).toHaveText('A');
});

test('closes the menu on read-only transition or editor replacement', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open editor scope fixture' }).click();
  const first = page.getByRole('region', { name: 'First editor' });
  const second = page.getByRole('region', { name: 'Second editor' });
  await second.locator('.bn-editor').press('End');
  await page.keyboard.type(' /');
  await expect(page.getByRole('option', { name: 'Table', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await first.locator('.bn-editor').press('End');
  await page.keyboard.type(' /table');
  await page.keyboard.press('Enter');
  for (const action of ['Make first editor read-only', 'Replace first editor']) {
    await first.locator('td').first().hover();
    await first.getByRole('button', { name: 'Delete row' }).click();
    await expect(item(page, 'Delete row')).toBeVisible();
    await page.getByRole('button', { name: action }).click();
    await expect(item(page, 'Delete row')).toBeHidden();
    await expect(first.locator('ngx-blocknote-taiga-table-handles button')).toHaveCount(0);
    if (action === 'Make first editor read-only') {
      await page.getByRole('button', { name: 'Make first editor editable' }).click();
    }
  }
  expect(errors).toEqual([]);
});
