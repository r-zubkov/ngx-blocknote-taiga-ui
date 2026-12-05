# Architecture

## Dependency baseline

| Dependency                | Spike version | Basis                                                                                                                                                                                                                                                                                            |
| ------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Angular framework and CDK | `22.3.2`      | The adapter declares Angular core and common `>=22.0.0`. Use matching Angular framework and CDK versions in the initial consumer. [Adapter manifest](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.6/package.json)                                                                         |
| `@r-zubkov/ngx-blocknote` | `0.1.6`       | Published Angular Package Format library with a single public entry point. Its declared Node range is `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0`. [npm metadata](https://registry.npmjs.org/@r-zubkov%2fngx-blocknote/0.1.6)                                                                         |
| `@blocknote/core`         | `0.57.0`      | The adapter declares `>=0.57.0 <0.58.0`. The core package publishes extension types and editor styles through explicit entry points. [npm metadata](https://registry.npmjs.org/@blocknote%2fcore/0.57.0)                                                                                         |
| Taiga UI                  | `5.35.0`      | Taiga UI Core and CDK declare Angular `>=19.0.0`. Use one matching version of the Taiga packages and verify their behavior in a zoneless Angular 22 app. [Core manifest](https://registry.npmjs.org/@taiga-ui%2fcore/5.35.0) · [CDK manifest](https://registry.npmjs.org/@taiga-ui%2fcdk/5.35.0) |

The library declares `@angular/core >=22.0.0` as a peer, and the development setup
pins the development framework to `22.3.2`.

The matrix records the integration baseline as of 2026-12-05. The
[browser fixture](../tests/browser/README.md) builds and edits a document with
these versions in Chrome. It uses `provideTaiga()` and `provideRouter([])`
because Taiga's dialog close handling subscribes to router events. The packed
consumer and peer-boundary checks will determine the ranges to publish.
The project keeps its Apache-2.0
license. Write the Angular UI against public APIs, using upstream UI behavior as
a reference. [Adapter attribution](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.6/NOTICE)

## Editor and UI ownership

- The application creates its editor through `NgxBlockNoteEditor`, the
  adapter's re-export of `BlockNoteEditor`, with its schema, extensions,
  dictionary, and optional upload callback. The adapter also exports the
  `NgxBlockNoteEditorOptions` and `PartialBlock` types. BlockNote owns the
  document, selection, history, and editing commands.
- `<ngx-blocknote>` mounts the caller's editor and projects Angular children
  beside the editor's DOM mount. It exposes `[editable]`, content, selection,
  and focus events. `injectBlockNoteEditor()` gives a projected child access to
  the current editor. [Adapter usage guide](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.6/docs/usage.md#editor-api)
- Project `<ngx-blocknote-taiga-ui>` inside `<ngx-blocknote>` to bind its UI
  to the nearest adapter's active editor. Design opt-outs and typed
  customization after the first working flows. Read public extensions through
  `editor.getExtension()` and invoke commands through the editor or its
  registered extensions.
  [BlockNote 0.57.0 extension exports](https://github.com/TypeCellOS/BlockNote/blob/v0.57.0/packages/core/src/extensions/index.ts)

## State and lifecycle

- Each UI host creates an Angular environment injector after browser render for
  the active editor. Surfaces use it for `toBlockNoteSignal()` and register
  trigger, listener, and popup cleanup with its `DestroyRef`. The host destroys
  the scope on editor replacement and UI destruction. Surfaces resolve the editor
  through the adapter with the host's schema types and obtain a scope only for
  that editor. Ignore completions from a stale editor. Missing extensions and
  unsupported schema actions suppress their dependent UI.
  [Adapter store bridge](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.6/src/to-block-note-signal.ts)
- Read state from the active editor and its extensions. Local Angular state
  covers UI concerns such as the active suggestion, open submenus, and form
  drafts. Resolve the current target block before dispatch and preserve the
  relevant selection across pointer and keyboard interactions.
- Use browser render hooks for editor DOM, measurements, and listeners. Keep
  the server output stable for hydration. Hide editing controls when read-only
  and dismiss existing popups when editing becomes unavailable.

## Anchors, portals, and focus

The suggestion extension supplies a caret rectangle, the side menu extension
supplies a block rectangle, and BlockNote exposes
`editor.getSelectionBoundingBox()` for selection. Prototype Taiga UI dropdowns
for submenus attached to buttons. `TuiDropdownSelection` works from a DOM range
and controls its visibility, so verify it against BlockNote's selection behavior.
For caret and block rectangles, check Taiga's public positioning API and consider
a dedicated positioning library if the public API lacks the required anchors.
The placement fixture uses `TuiDropdown` with `tuiDropdownManual` on a fixed
element that represents the visible part of the editor rectangle. It selects
Taiga's measured positioning path through `TUI_ANCHOR_SUPPORT` so Taiga can
recompute placement when the rectangle moves. Taiga mounts the dropdown in the
popup outlet of the same `<tui-root>`, including for an editor inside a dialog.
Taiga owns viewport flipping and alignment. The fixture owns measurement,
clipping at the editor scrollport, and removing the anchor when it is stale.

The fixture measures a collapsed DOM range for the caret, resolves the current
DOM rectangle of the block identified by the side-menu store, and reads
`getSelectionBoundingBox()` for an expanded selection. The slash menu reads
visibility and query from the suggestion extension. The extension's rectangle
tracks the slash decoration as the user types. The menu instead uses the
collapsed DOM selection to follow the end of the query. It measures once per
animation frame while the extension shows a slash query and clips the anchor
to the viewport and overflow ancestors.
See the [placement fixture](../tests/browser/README.md#floating-placement).
[BlockNote editor API](https://github.com/TypeCellOS/BlockNote/blob/v0.57.0/packages/core/src/editor/BlockNoteEditor.ts) ·
[Taiga dropdown](https://taiga-ui.dev/directives/dropdown/) ·
[Taiga selection dropdown](https://github.com/taiga-family/taiga-ui/blob/v5.35.0/projects/core/portals/dropdown/dropdown-selection.directive.ts) ·
[Taiga portals](https://taiga-ui.dev/portals/)

Keep focus in the editor while typing a suggestion query. Toolbars and forms
can take focus intentionally and return it to their origin on completion or
cancellation as appropriate. For portalled UI, verify BlockNote's public
`registerPortalElement()` and `unregisterPortalElement()` lifecycle and its
UI-inclusive focus tracking. Register the overlay subtree for the specific
editor. The adapter's `(focusChange)` observes the content area, so a blur may
also mean focus moved into a toolbar.
[BlockNote editor API](https://github.com/TypeCellOS/BlockNote/blob/v0.57.0/packages/core/src/editor/BlockNoteEditor.ts) ·
[Adapter usage guide](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.6/docs/usage.md#editor-api)

## Packaging

Keep one publishable Angular library at the repository root. Run browser and
distribution checks in consumer environments. Expose supported symbols through
the package root and publish
partially compiled Angular ESM. Angular, BlockNote, the adapter, and directly
used Taiga UI packages belong in the consumer's dependency graph as peers.
The host app configures Taiga UI and supplies `<tui-root>` and the global
styles. The usage guide will show which imports the app needs.
[Angular library authoring](https://angular.dev/tools/libraries/creating-libraries) ·
[Taiga UI setup](https://taiga-ui.dev/getting-started/)
