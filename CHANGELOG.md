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
  the caret. The list matches titles and aliases, shows schema-supported
  paragraph, heading, and list commands, and uses the editor's dictionary.
  The library now declares BlockNote core and Taiga UI core as peers.
