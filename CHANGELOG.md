# Changelog

## 0.1.8 (2027-01-02)

- Added Table to the `/` and `+` menus. Use the handles to insert, delete
  and reorder rows and columns, or press `Alt+Shift+F10` in a cell to reach
  the menus by keyboard. [Table settings](docs/editor-configuration.md#tables)
  enable headers, cell colors, merging and splitting.
- Widening a table column now moves the following columns to the right
  and preserves their set widths. Scroll horizontally to reach the table edge.
- Row and column handles are centered on the table borders. The add-row
  button stays within the visible part of the table as you scroll horizontally.

## 0.1.7 (2026-12-29)

- The block type menu now marks the current type with a checkmark and
  keeps the same width when you switch types.
- Raised the height limit for the `/` and `+` menus from 400 to 600 px
  so more commands fit on larger screens.
- Fixed dropdowns that showed only a few block types or clipped a form
  when there was enough room on the other side of the trigger.
- Added Image, Video, Audio, and File to the `/` and `+` menus. Embed a URL
  or upload a file with the editor's `uploadFile` callback. The panel shows
  upload progress and lets you retry after an error.
- Added caption editing, replacement, renaming, image alternative text,
  deletion and download to the [attachment toolbar](docs/file-uploads.md#manage-an-attachment).
  Download works in read-only mode and supports retry after a failed
  `resolveFileUrl` call.

## 0.1.6 (2026-12-28)

- Bumped the `@r-zubkov/ngx-blocknote` version to `0.3.0`.
- Added Quote, Code Block, and Divider to the `/` and `+` menus when the
  editor schema supports them. Code blocks use the editor's language settings.
- Aligned the add button and drag handle with BlockNote's default side menu
  for code blocks, headings 4–6, dividers, tables, files and media.
- Fixed the arrow, empty toggle prompt and hover colors in toggle lists
  and headings. They now follow the active Taiga theme.

## 0.1.5 (2026-12-22)

- Bumped the `@r-zubkov/ngx-blocknote` version to `0.2.0`.
- Lowered the minimum supported Taiga UI version to `5.33.0`.
- Added a Colors submenu to the block menu for applying or resetting the
  target block's text and background colors.
- Added a formatting toolbar palette for applying and resetting inline text
  and background colors. The palette and rendered styles follow the active
  Taiga theme.
- Added left, center, and right alignment and block nesting controls to the
  formatting toolbar.
- Restored the indent guide for nested blocks in light and dark themes.

## 0.1.4 (2026-12-18)

- Added a block menu for moving and deleting blocks by pointer or keyboard.
- Added drag reordering from the block handle. Escape cancels the drag.

## 0.1.3 (2026-12-16)

- Bumped the `@r-zubkov/ngx-blocknote` version to `0.1.10`.

## 0.1.2 (2026-12-16)

- Renamed the GitHub Actions secret for first-time npm publishing to
  `NPM_TOKEN`.

## 0.1.1 (2026-12-15)

- Simplified the README Quick Start to a single `npm install` command. The
  packed-package smoke test verifies npm's automatic peer installation and
  runs the example in Chromium, Firefox, and WebKit.
- Stabilized browser checks for slash-menu dismissal when the editor becomes
  read-only or is replaced. CI and the release workflow now retain Playwright
  traces on failure.

## 0.1.0 (2026-12-15)

First stable release of the Taiga UI adapter for
`@r-zubkov/ngx-blocknote` `^0.1.9`. Project `<ngx-blocknote-taiga-ui>`
inside `<ngx-blocknote>` to add the editor controls.

- **Slash menu.** Type `/` to find localized insertion commands supported by
  the editor's schema. Use the keyboard or mouse to choose a command. Focus
  stays in the editor, and pressing Escape keeps the text you typed.
- **Block insertion.** Click the `+` beside a hovered block to open the same
  menu. It reuses an empty inline block or inserts a paragraph directly
  after the hovered block.
- **Inline formatting.** Select text to apply bold, italic, underline,
  strikethrough, or inline code. The floating toolbar reflects the styles
  already applied. Press `Alt+F10` to reach it from the editor.
- **Block types.** Use the toolbar's first control to switch selected blocks
  to a type supported by the schema. A change across multiple blocks can be
  undone in one step.
- **Link creation.** Select text and use the toolbar or press `Ctrl+K`
  (`Cmd+K` on macOS). Press Enter to apply the link or Escape to cancel.
  Addresses entered without a scheme use HTTPS.
- **Link editing.** Hover an existing link or move the caret into it to open,
  edit, or remove it. Press `Alt+F10` from the caret to reach the actions
  with the keyboard.
- **Angular integration.** The controls follow Taiga's light and dark
  themes and dismiss when the editor becomes read-only. The editor shell
  supports server rendering and hydration with browser-side initialization.
