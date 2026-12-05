# Changelog

## Unreleased

- Use `<ngx-blocknote-taiga-view>` to mount a caller-supplied BlockNote editor
  with Taiga UI in Angular. The component supports read-only mode and exposes
  document, selection, and focus events.
- Type `/` to find localized paragraph, heading, and list commands supported
  by the editor's schema. Select with the keyboard or mouse, or press Escape
  to keep the typed text. Focus stays in the editor, and assistive technology
  can identify the active option.
- Use the localized `+` button beside a hovered block to open the same command
  menu. It reuses an empty inline block or inserts a paragraph immediately
  after the hovered block.
- Select text to apply bold, italic, underline, strikethrough, or inline code
  from the floating toolbar. Buttons show the current styles and respect the
  editor schema. Press `Alt+F10` to enter the toolbar with the keyboard.
- Change the type of selected blocks from the floating toolbar. The dropdown
  shows the first selected block's type and offers choices supported by the
  editor schema. Undo a conversion across multiple blocks in one step.
