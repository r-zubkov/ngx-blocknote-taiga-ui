# Usage guide

Start with the [README quick start](../README.md#quick-start). Create and
configure the editor with `BlockNoteEditor.create()` from `@blocknote/core`.
Pass it to `<ngx-blocknote>` and project one `<ngx-blocknote-taiga-ui />`
inside each editor that needs Taiga controls.

With pnpm's default isolated linker, declare `@blocknote/core` in your app's
dependencies for the direct imports in the quick start. Use a version within
the peer range declared by `@r-zubkov/ngx-blocknote`.

## Configure the editor

`<ngx-blocknote-taiga-ui />` reads the editor from the nearest
`<ngx-blocknote>` host. It has no inputs or outputs of its own.

| What you want to do | Where to configure it |
| --- | --- |
| Change the menu language, available block types, or code languages | Set the dictionary and schema in [`BlockNoteEditor.create()`](editor-configuration.md). |
| Enable uploads | Supply [`uploadFile(file, blockId)`](file-uploads.md) when creating the editor. Without it, the panel opens on Embed. |
| Hide a menu or diagnose a missing button | Check the [required extensions and schema](editor-configuration.md#menu-dependencies). |
| Toggle read-only mode, track focus and selection, or save a draft | Bind inputs and events on [`<ngx-blocknote>`](editor-events.md). |
| Change the theme | Apply the Taiga theme to `<tui-root>`. Named text and background colors follow it in the document and palette. |

To switch editors, pass the new instance to `[editor]` on the host. The UI
closes popups and releases subscriptions to the previous instance. To supply
your own controls, omit `<ngx-blocknote-taiga-ui />` and use the adapter's
[editor context](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/docs/usage.md#editor-context-and-signals).

## Editing controls

| Action | Interaction |
| --- | --- |
| Insert a block | Type `/` in an inline block or click the `+` beside a hovered block. Use arrows and Enter to choose an option. Escape dismisses the menu. |
| Insert a quote, code block, or divider | In English, search for `bq`, `pre`, or `hr` in either menu. A divider moves the caret to the next editable block and adds a paragraph if needed. |
| Change the code language | [Configure multiple languages](editor-configuration.md#code-languages). Hover over the code block or focus the language selector. |
| Insert a table | Choose Table in either insertion menu. The caret starts in the first cell of a two-row, three-column table. |
| Edit rows and columns | Hover a cell or press `Alt+Shift+F10` in it. Use Tab to move from the row handle to the column handle. Enter opens the menu. Choose an action with the arrow keys and Enter. Escape returns focus to the editor. |
| Resize or reorder a table | Click the `+` on the bottom or trailing edge to add one row or column. Drag the edge to add several or trim empty cells. Drag a row or column handle to move it. Escape cancels the move. |
| Merge or split cells | Enable [cell merging](editor-configuration.md#tables). Select a range of cells and choose Merge cells in the formatting toolbar. Open the merged cell's menu and choose Split cell. |
| Insert or replace an attachment | Choose Image, Video, Audio, or File in either insertion menu. Select an existing attachment and choose Replace in the toolbar. [Upload or embed](file-uploads.md) the new file. |
| Edit or open an attachment | Select one block and use the [attachment actions](file-uploads.md#manage-an-attachment). Download opens the stored or resolved URL in a new tab. |
| Reorder blocks | Drag the block handle. Escape cancels the drag. |
| Move or delete a block | Open the block menu beside the hovered block. Use the arrow keys and Enter or click an action. Delete applies to the selection when it includes the hovered block. Escape dismisses the menu. |
| Change a block's colors | Open **Colors** in the block menu and choose a text or background color. **Auto** resets that color. The menu shows the current values and offers only groups supported by the block. |
| Format selected text | Select text, then click a style or press `Alt+F10` to reach the toolbar by keyboard. |
| Change block type | Open the first toolbar control and choose an available type. |
| Align text | Select text and choose left, center, or right. Alignment applies to supported blocks or selected table cells. |
| Change block nesting | Use Nest block or Unnest block on the toolbar. Availability follows the current block position. |
| Create a link | Select text and use the link button, `Ctrl+K`, or `Cmd+K`. Submit with Enter or close with Escape. Bare addresses use HTTPS. |
| Manage a link | Hover the link or move the caret into it. Press `Alt+F10` to reach the actions by keyboard. Open, edit, or remove the link from the toolbar. |

See the [UI scope](ui-scope.md#planned-controls) for planned controls.

## Server rendering and hydration

Render the Angular shell on the server and create the BlockNote instance
inside `afterNextRender`, as in the quick start. In an Angular SSR app,
configure `provideClientHydration()` and add Taiga's `provideUniversal()`
from `@ng-web-apis/universal` to the server providers. Install the universal
package at a version compatible with your Taiga dependencies. Keep the
same shell markup on the server and the browser so Angular can reuse it
during hydration.
