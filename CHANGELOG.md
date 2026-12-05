# Changelog

## Unreleased

- Scaffolded the root Angular library. It declares
  Angular `>=22.0.0` as a peer dependency.
- Updated the adapter baseline to `@r-zubkov/ngx-blocknote` 0.1.6. The browser
  fixture creates editors with the adapter's `NgxBlockNoteEditor` export.
- The projected `<ngx-blocknote-taiga-ui>` component scopes UI resources to the
  active editor and releases them on replacement or destruction. The library
  declares `@r-zubkov/ngx-blocknote` `^0.1.6` as a peer.
- Typing `/` in an editable BlockNote document displays a Taiga UI dropdown at
  the slash position. In table cells it inserts a literal slash. The list
  preserves command order, matches titles and aliases, shows schema-supported
  paragraph, heading, and list commands, and uses the editor's dictionary.
  An unmatched query closes the dropdown once it grows more than three
  characters beyond the last matching query, preserving the typed text.
  The library now declares BlockNote core and Taiga UI core as peers.
- Slash commands support arrow and page navigation, selection by Enter or
  click, and dismissal with Escape. Focus stays in the editor and assistive
  technology can identify the active option.
