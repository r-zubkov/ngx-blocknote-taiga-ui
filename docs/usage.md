# Usage guide

Start with the [README quick start](../README.md#quick-start). Create and
configure the editor with `BlockNoteEditor.create()` from `@blocknote/core`.
Pass it to `<ngx-blocknote>` and project one `<ngx-blocknote-taiga-ui />`
inside each editor that needs Taiga controls.

With pnpm's default isolated linker, declare `@blocknote/core` in your app's
dependencies for the direct imports in the quick start. Use a version within
the peer range declared by `@r-zubkov/ngx-blocknote`.

## Configure the editor

- Bind `[editable]` on `<ngx-blocknote>` to switch between editing and
  read-only views. The Taiga controls dismiss when editing is disabled.
- Listen to `(contentChange)`, `(selectionChange)`, and `(focusChange)`
  on `<ngx-blocknote>`. For event types, document persistence, and custom
  Angular renderers, see the [adapter usage guide](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/docs/usage.md).
- Set the schema, dictionary, and extensions on the BlockNote editor. The
  controls use the editor dictionary and offer actions supported by its
  schema and enabled extensions. For example, disabling the suggestion menu
  extension disables the slash and block insertion commands. Disabling the
  side menu extension hides the block menu and the `+` button.
- Drag the block handle to reorder blocks, or click it to open the block
  actions. Press Escape to cancel a drag.
- Apply your Taiga light or dark theme to the surrounding `<tui-root>`.
  The controls use Taiga's theme tokens and ship their Lucide icons with the
  library. Named inline text and background colors follow the active theme
  in both the editor and the formatting palette.

The UI component binds to the active editor resolved from its host. The
application owns the editor instance and can replace it through the adapter's
`[editor]` input. The UI releases the old editor's subscriptions and popups
on replacement. Omit the projected component when supplying your own controls.

## Editing controls

| Action | Interaction |
| --- | --- |
| Insert a block | Type `/` in an inline block or click the `+` beside a hovered block. Use arrows and Enter to choose an option. Escape dismisses the menu. |
| Insert a quote, code block, or divider | In English, search for `bq`, `pre`, or `hr` in either menu. A divider moves the caret to the next editable block and adds a paragraph if needed. |
| Change the code language | Configure multiple `supportedLanguages` with `createCodeBlockSpec()` from `@blocknote/core`. Hover over the code block or focus the language selector to choose a language. |
| Move or delete a block | Open the block menu beside the hovered block. Use the arrow keys and Enter or click an action. Delete applies to the selection when it includes the hovered block. Escape dismisses the menu. |
| Change a block's colors | Open **Colors** in the block menu and choose a text or background color. **Auto** resets that color. The menu shows the current values and offers only groups supported by the block. |
| Format selected text | Select text, then click a style or press `Alt+F10` to reach the toolbar by keyboard. |
| Change block type | Open the first toolbar control and choose an available type. |
| Align text | Select text and choose left, center, or right. Alignment applies to supported blocks or selected table cells. |
| Change block nesting | Use Nest block or Unnest block on the toolbar. Availability follows the current block position. |
| Create a link | Select text and use the link button, `Ctrl+K`, or `Cmd+K`. Submit with Enter or close with Escape. Bare addresses use HTTPS. |
| Manage a link | Hover the link or move the caret into it. Press `Alt+F10` to reach the actions by keyboard. Open, edit, or remove the link from the toolbar. |

See the [UI scope](ui-scope.md) for planned controls.

## Server rendering and hydration

Render the Angular shell on the server and create the BlockNote instance
inside `afterNextRender`, as in the quick start. In an Angular SSR app,
configure `provideClientHydration()` and add Taiga's `provideUniversal()`
from `@ng-web-apis/universal` to the server providers. Install the universal
package at a version compatible with your Taiga dependencies. Keep the
same shell markup on the server and the browser so Angular can reuse it
during hydration.
