# Changelog

## Unreleased

- Requires `@r-zubkov/ngx-blocknote` `^0.1.9`. Import `BlockNoteEditor`,
  `BlockNoteEditorOptions`, and `PartialBlock` from `@blocknote/core`. Import
  Angular editor events from `@r-zubkov/ngx-blocknote`.
- Project `<ngx-blocknote-taiga-ui>` inside `<ngx-blocknote>` to add Taiga menus
  and toolbars. The prerelease `<ngx-blocknote-taiga-view>` wrapper was removed.
  Bind `[editable]` and listen for editor events on `<ngx-blocknote>`.
- Type `/` to find localized paragraph, heading, and list commands supported
  by the editor's schema. Select with the keyboard or mouse, or press Escape
  to keep the typed text. Focus stays in the editor, and assistive technology
  can identify the active option.
- Use the localized `+` button beside a hovered block to open the same command
  menu. It reuses an empty inline block or inserts a paragraph immediately
  after the hovered block. The button aligns with the first line and leaves a
  small gap before the text. In a custom block, the first line is measured
  inside its editable content. The menu shows Lucide icons, localized
  descriptions, and available shortcuts.
- Select text to apply bold, italic, underline, strikethrough, or inline code
  from the floating toolbar. Icons follow the Taiga theme, reflect the current
  styles, and respect the editor schema. Press `Alt+F10` to enter the toolbar
  with the keyboard.
- Change the type of selected blocks from the first button in the floating
  toolbar. The button shows the first selected block's type with an icon and
  label. Its dropdown shows an icon for each type supported by the editor
  schema. Undo a conversion across multiple blocks in one step.
  Escape closes the list and keeps focus in the editor after a pointer open,
  or returns focus to the type button when navigating the options.
- Select text and choose **Create link** or press `Ctrl+K` (`Cmd+K` on Mac).
  The URL field opens below the toolbar. Press Enter to link the selection,
  or press Escape or click outside to dismiss. Addresses without a scheme
  use HTTPS.
- Hover a link or move the caret into it to edit its address and text, open
  it in a new tab, or remove it. Press `Alt+F10` from the caret to reach the
  link actions with the keyboard.
