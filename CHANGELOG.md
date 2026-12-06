# Changelog

## Unreleased

- Requires `@r-zubkov/ngx-blocknote` `^0.1.7`. Import `BlockNoteEditor`,
  `BlockNoteEditorOptions`, and `PartialBlock` from `@blocknote/core`. Import
  Angular editor events from `@r-zubkov/ngx-blocknote`.
- Project `<ngx-blocknote-taiga-ui>` inside `<ngx-blocknote>` to add Taiga menus
  and toolbars. `<ngx-blocknote-taiga-view>` provides the same composition
  as a single component and forwards read-only mode and editor events.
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
  from the floating toolbar. Buttons show the current styles and respect the
  editor schema. Press `Alt+F10` to enter the toolbar with the keyboard.
- Change the type of selected blocks from the floating toolbar. The dropdown
  shows the first selected block's type and offers choices supported by the
  editor schema. Undo a conversion across multiple blocks in one step.
