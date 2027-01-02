# Architecture

## Dependency baseline

| Dependency                | Spike version | Basis                                                                                                                                                                                                                                                                                            |
| ------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Angular framework and CDK | `22.3.2`      | The adapter declares Angular core and common `^22.0.0`. Use matching Angular framework and CDK versions in the initial consumer. [Adapter manifest](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/package.json)                                                                          |
| `@r-zubkov/ngx-blocknote` | `0.3.0`       | Published Angular Package Format library with a single public entry point. Its declared Node range is `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0`. [npm metadata](https://registry.npmjs.org/@r-zubkov%2fngx-blocknote/0.3.0)                                                                         |
| `@blocknote/core`         | `0.58.0`      | The adapter declares `>=0.58.0 <0.59.0`. The core package publishes extension types and editor styles through explicit entry points. [npm metadata](https://registry.npmjs.org/@blocknote%2fcore/0.58.0)                                                                                         |
| Taiga UI                  | `5.35.0`      | Taiga UI Core and CDK declare Angular `>=19.0.0`. Use one matching version of the Taiga packages and verify their behavior in a zoneless Angular 22 app. [Core manifest](https://registry.npmjs.org/@taiga-ui%2fcore/5.35.0) · [CDK manifest](https://registry.npmjs.org/@taiga-ui%2fcdk/5.35.0) |

The current package manifest inherits the Angular minimum from the adapter.
The development setup pins the Angular framework, CDK, `@angular/cli`, and
`@angular/build` to `22.3.2`. The
[dependency support policy](MAINTENANCE.md#dependency-support-policy) describes
the Angular and Taiga UI peer ranges and the versions to verify for a release.
The library build and browser fixture use Taiga UI `5.35.0`. The routine
packed quick start uses the fixture's Angular and Taiga UI versions. The
packaged library declares `^5.33.0` for Taiga UI consumers.

The root manifest declares the adapter as a peer. pnpm installs that peer for
the library build and exposes its resolved Core peer for direct imports. The
browser fixture links the local library as a workspace dependency and uses the
same adapter and Core modules. The workspace lockfile pins both versions.

The [browser fixture](../tests/browser/README.md) builds and edits a document with
these versions in Chrome. It uses `provideTaiga()` and `provideRouter([])`
because Taiga's dialog close handling subscribes to router events.

## Editor and UI ownership

- The application creates its editor through `BlockNoteEditor.create()`
  from `@blocknote/core`, with its schema, extensions, dictionary, and
  optional upload callback. BlockNote owns the document, selection, history,
  and editing commands.
- `<ngx-blocknote>` mounts the caller's editor and projects Angular children
  beside the editor's DOM mount. It exposes `[editable]`, content, selection,
  and focus events. `injectBlockNoteEditor()` gives a projected child access to
  the current editor. [Adapter usage guide](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/docs/usage.md#editor-api)
- Project `<ngx-blocknote-taiga-ui>` inside `<ngx-blocknote>` to bind its UI
  to the nearest adapter's active editor. Design opt-outs and typed
  customization after the first working flows. Read public extensions through
  `editor.getExtension()` and invoke commands through the editor or its
  registered extensions.
  [BlockNote 0.58.0 extension exports](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/index.ts)

## Upstream reuse

Import the editor, schema types, and helpers from `@blocknote/core`, and
extensions from `@blocknote/core/extensions`. Call editor methods on the
editor instance. Import Angular components, context, signals, and events
from `@r-zubkov/ngx-blocknote`.

For an accepted suggestion, follow the upstream order of
`closeMenu()`, `clearQuery()`, and the item's `onItemClick()`.
Angular can manage the active item with a signal and render it through Taiga.
Use the same [behavior and implementation reference](UI_IMPLEMENTATION.md) for
the editor calls, event ordering, and browser scenarios.

This package's own code is Apache-2.0. BlockNote core and React UI at
`0.58.0` declare MPL-2.0. Import the released core package and use the React
source as a reference for the Angular integration. If a change incorporates
upstream source, record its origin and keep the applicable license and notices
with the covered files. When distributing those files or their compiled form,
make the covered source available to recipients under its license.
[Core manifest](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/package.json) ·
[React UI manifest](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/package.json) ·
[Mozilla Public License, sections 1 and 3](https://www.mozilla.org/en-US/MPL/2.0/) ·
[Angular adapter attribution](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/NOTICE)

## State and lifecycle

- Each UI host creates an Angular environment injector after browser render for
  the active editor. Surfaces use it for `toBlockNoteSignal()` and register
  trigger, listener, and popup cleanup with its `DestroyRef`. The host destroys
  the scope on editor replacement and UI destruction. Surfaces resolve the editor
  through the adapter with the host's schema types and obtain a scope only for
  that editor. Ignore completions from a stale editor. Missing extensions and
  unsupported schema actions suppress their dependent UI.
  [Adapter store bridge](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/src/to-block-note-signal.ts)
- Use signals read by standalone OnPush templates so editor updates reach the
  view in zoneless Angular. Use `computed()` for derived UI state such as the
  filtered options. Keep active suggestions, open submenus, and form drafts in
  Angular. Resolve the current target block before dispatch and preserve the
  relevant selection across pointer and keyboard interactions.
  [Angular zoneless compatibility](https://angular.dev/guide/zoneless#requirements-for-zoneless-compatibility)
- Use browser render hooks for DOM integration once the adapter mounts the
  editor. Keep server markup stable and verify the editor mount and interaction
  after hydration. Exercise the surface's pointer and keyboard paths in the
  zoneless consumer. Hide editing controls when read-only and dismiss existing
  popups when editing becomes unavailable.
  [Angular render effects](https://angular.dev/api/core/afterRenderEffect) ·
  [Browser fixture](../tests/browser/README.md) ·
  [Verification plan](DEVELOPMENT_PLAN.md#verification)
- The packed SSR consumer renders a Taiga editor shell on the server and
  supplies `provideClientHydration()` to both Angular bootstraps. Its server
  bootstrap uses `provideUniversal()` from `@ng-web-apis/universal`
  for browser APIs read by Taiga initialization, including `matchMedia`. The caller
  creates its BlockNote editor in `afterNextRender` and mounts the adapter
  and its projected UI once the editor is available. The browser check
  verifies that the server-rendered heading survives hydration and that
  the hydrated editor executes a slash command.
  [Taiga SSR guide](https://taiga-ui.dev/ssr/) ·
  [Packed SSR fixture](../tests/browser/README.md#server-rendering-and-hydration)

## Anchors, portals, and focus

The suggestion extension supplies a trigger rectangle, the side menu extension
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
`getSelectionBoundingBox()` for an expanded selection.
See the [placement fixture](../tests/browser/README.md#floating-placement).
[BlockNote editor API](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/editor/BlockNoteEditor.ts) ·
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
[BlockNote editor API](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/editor/BlockNoteEditor.ts) ·
[Adapter usage guide](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/docs/usage.md#editor-api)

## Taiga UI implementation notes

The [UI implementation reference](UI_IMPLEMENTATION.md) applies across UI
libraries. This project's [UI scope](../docs/ui-scope.md) defines which
surfaces and commands ship with Taiga.

Use the closest existing Taiga editor surface as the visual baseline for
related controls. Reuse its theme tokens and styles for spacing, typography,
corner radii, and active, hover, and focus states. Use neutral focus colors
for editor controls and keep keyboard focus visible. Before handing off a
UI change, compare the rendered surface with that baseline in both light
and dark themes. Open each changed popup and focus its fields and actions
with the keyboard. Check corner radii, borders and focus outlines, hover
and active colors, icon alignment, and the legibility of labels and
placeholder text.

- **Slash menu.** Taiga positions its manual dropdown from a fixed element
  that represents the visible portion of the suggestion store's
  `referencePos`. BlockNote updates the rectangle on editor transactions and
  ancestor scroll. Angular intersects it with the viewport and the editor's
  clipping ancestors. A fully clipped trigger hides the dropdown, which can
  return when scrolling brings the trigger back into view. Taiga controls
  alignment and flipping in its root popup outlet, including inside dialogs.
  The shared `/` and `+` dropdown uses BlockNote's 600 px height limit.
  Taiga constrains it to the available space and shrinks it for short results.
  The dismissal rule reads each suggestion store update because Angular can
  render several keystrokes together. A microtask calls `closeMenu()` after
  the current editor update.
  The manual dropdown contains a grouped listbox. The editor uses combobox
  semantics and references the selected option while the popup is rendered.
  Panel teardown restores the editor attributes. Pointer down on listbox rows
  preserves editor focus. The capture listener leaves composing keystrokes to
  the IME. The panel scrolls the active option within Taiga's dropdown.
  Rows use Taiga Cell, Title, and Appearance. BlockNote supplies the
  titles, descriptions, and shortcuts. The panel hides shortcut badges when
  there is too little space for them. Taiga resolves its named icons from image
  assets. The editor uses individual `@lucide/angular` exports from the same
  icon set so consumers can install the package without configuring icon assets.
  The browser fixture checks rendered icons in both the editor and a Taiga dialog.
  The slash icon map extends the toolbar map with `code_block` and `divider`.
  Both menus use the same schema-filtered Core commands. Quote text uses
  `--tui-text-secondary` and the quote and divider rules use
  `--tui-text-tertiary` through Core's scoped CSS variables. Core renders
  the code block and its native language selector.
  [Task 07a](DEVELOPMENT_PLAN.md#quote-code-block-and-divider)
  [Taiga icon documentation](https://taiga-ui.dev/components/icon/#bundled)
  [Lucide Angular documentation](https://lucide.dev/guide/angular)
  [Task 05a](DEVELOPMENT_PLAN.md#slash-menu-parity)
  [Slash component](../src/slash-menu.ts)
- **Block side menu.** A Taiga icon button uses the imported Lucide plus
  icon and grayscale appearance. The extension supplies the hovered block
  ID. The add button reads live block content and refreshes on document changes.
  The menu resolves the hovered block element
  through BlockNote's `getNodeById()` and `getBlockElementForNode()`.
  The menu resolves the start of the block's own text with
  `getBlockInfoFromNode()` and maps it to the editable element using
  ProseMirror's `domAtPos()`. A local helper measures the first-line anchor
  from that element for ordinary text, headings 1–3 and custom editable slots.
  Headings 4–6, code, dividers, tables and file blocks use the controller's
  offsets from the block top. The offset updates on document changes, including
  when a file gains a URL. CSS centers the 24 px Taiga buttons on the same
  point as the 30 px reference menu. BlockNote's stored rectangle
  supplies the fallback if the block element is unavailable. A
  `ResizeObserver` refreshes the anchor when the block or inline content
  changes size. The fixed placement
  fits this surface because it uses one side of the block and dismisses
  on scroll and viewport resize. A browser
  trial of `tuiDropdownSided` placed the button correctly but moved it from
  the editor's DOM sequence into Taiga's root popup outlet. Shift+Tab from
  the following control skipped the add button. Keeping the controls by the
  editor preserves their tab order. Angular renders `+` before the handle
  in the DOM and registers the positioned menu with BlockNote for pointer
  travel and focus ownership. Its 4 px padding separates the handle from the
  text and keeps the registered edge at the block boundary for BlockNote's
  hover probe.
  Ancestor scroll, viewport resize, and read-only transitions dismiss the
  button. The active editor scope owns the store subscription and the
  rendered button owns its registration, position updates, and DOM observers.
  [Tab order and insertion scenarios](../tests/browser/specs/block-side-menu.spec.ts)
  [Task 07](DEVELOPMENT_PLAN.md#2-slash-and-block-insertion)
- **Block actions.** The side menu includes a Taiga dropdown with move and
  delete actions. Its data list registers with the active editor for focus
  ownership. Opening the dropdown freezes the hovered block. Dismissal,
  ancestor scroll, viewport resize, read-only changes, target removal, and
  editor replacement release the freeze. Disposal leaves focus with the
  active application control. The add button separately checks
  whether slash insertion is supported. The handle and Delete labels come from
  the BlockNote dictionary. Move up and Move down use English labels because
  the dictionary has no entries for those actions.
  [Block actions scenarios](../tests/browser/specs/block-side-menu.spec.ts)
- **Block colors.** A sided Taiga dropdown shares its swatches and options
  with the formatting toolbar palette. It groups menu radio items by block
  property and scrolls the list when space is limited. The palette uses the
  active Taiga color scheme for swatches and rendered block colors. Opening
  with the inline-end arrow, Enter, or Space moves focus into the palette.
  Escape or the inline-start arrow returns focus to Colors.
- **Toggle controls.** The mounted editor maps Core's toggle properties to
  Taiga's primary text, secondary text, neutral hover background and extra
  small radius. Both toggle lists and toggle headings inherit these values.
- **Indent guides.** The editor uses Core's existing guide geometry and
  Taiga's `--tui-text-tertiary` token for the border in both themes.
- **Block dragging.** The Taiga grip is draggable while its dropdown is
  closed. The side menu forwards native drag events to BlockNote and ends the
  drag on the originating editor when read-only mode or disposal removes the
  handle.
  [Block drag scenarios](../tests/browser/specs/block-side-menu.spec.ts)
- **Table handles.** Fixed Taiga buttons use Core's cell and table rectangles.
  The row grip sits on the inline-start border at the hovered row's
  midpoint. The column grip sits on the top border at the column's midpoint.
  For first-row selections, the formatting toolbar adds 16 px to its
  default offset to clear the column grip.
  Handles and borderless edge buttons share the opaque alternate base
  background, including on hover. Handles have a 1 px border where
  they overlap the grid. Check all five buttons on
  the last cell in both themes. Edge buttons sit 4 px beyond the table
  and use the resize cursor for the corresponding axis.
  Mantine 0.58.0 spans the full table width with the add-row button.
  Taiga centers the plus within the visible part of the table and limits
  the button to that area, even when scrolling with the pointer still.
  In Mantine 0.58.0, Core's `width: auto !important` lets the browser
  shrink columns when all widths are set. Taiga uses `min-width: max-content`
  on the table to preserve those widths. ProseMirror's inline minimum still
  takes precedence for automatic columns. The inner wrapper fits the table
  so the scrollable area includes space for the trailing button.
  Sided dropdowns share the block color palette. The edge buttons capture
  the pointer during resizing. The editor scope releases handles, menus and
  drag state when the editor changes or becomes read-only.
  `Alt+Shift+F10` targets the caret's cell and focuses the row handle.
  Core 0.58.0 resolves the target table through its mousemove listener,
  so the shortcut dispatches that event on the cell before focusing the
  handle. Tab reaches the column handle. Merge cells appears for a cell
  range when enabled and returns focus to the editor after activation.
  [Table scenarios](../tests/browser/specs/table-handles.spec.ts)
- **Formatting toolbar.** A manual Taiga dropdown prefers placement above the
  clipped selection rectangle and uses the same root popup outlet as the
  slash menu. The buttons render imported Lucide icons with BlockNote's
  localized labels. Taiga's grayscale appearances use the theme's primary
  text color and distinguish active styles with a neutral background. The
  toolbar group uses the accessible name “Text formatting”.
  `Alt+F10` moves focus from the editor into the registered
  toolbar. Arrow keys, Home, and End move among controls. Activation returns
  focus to the editor before applying the style, and Escape from the toolbar
  returns focus and dismisses it. The editor scope owns the visibility
  subscription, and the surface removes its listeners and portal registration
  on teardown.
  Keyboard navigation skips disabled nesting buttons. All block alignment
  updates run in one transaction. In a table, the pressed alignment button
  follows the first selected cell. Mantine v0.58.0 checks every cell in the
  selection when determining whether to show an alignment button as pressed.
  The block type button comes first and opens a Taiga dropdown with a data
  list. The button and each option show a leading Lucide icon from the
  same map used by the slash menu. Each option reserves 1 rem at the
  trailing edge for the Lucide check on the option with `aria-selected="true"`.
  Pointer activation
  preserves editor focus. Keyboard users can move from the button into the
  list with the arrow keys.
  The toolbar and list register with the active editor as their views are
  created, so BlockNote recognizes focus on the first keyboard interaction.
  Escape closes the list through `TuiDropdownOpen.toggle(false)`, which lets
  Taiga return focus from an option to the trigger. Escape from the editor
  closes a pointer-opened list while keeping the editor focused.
  The inline color button opens a scrollable Taiga data list with localized
  group labels and a check beside the active option in each group. Swatches
  and named inline marks in the editor use BlockNote Core's light and dark
  palettes under Taiga's inherited CSS `color-scheme`. The editor UI scope
  adds one class to the mounted editor root to limit the mark rules to that
  editor. It removes the class and palette properties on editor unmount,
  replacement, or UI removal. Switching `tuiTheme` restyles existing marks
  through CSS.
  Pointer opening keeps editor focus. From the focused trigger, Arrow Down
  enters the open list and Escape from an option returns to the trigger.
  The create-link form uses a separate Taiga dropdown anchored to the link
  button and prefers placement below the toolbar. The second portal is
  registered to the same editor.
  The form closes if the document, selection, active editor, or editability
  changes, or if the toolbar loses its visible anchor. Enter submits the
  single-field form and Escape discards it. Both return focus to the editor.
  A pointer press outside the form and trigger dismisses the form and leaves
  the pointer's target free to take focus. BlockNote supplies the field label.
  The active editor owns the keyboard listener, and the shortcut
  measures the current selection even before the dropdown has rendered.
  [Formatting component](../src/formatting-toolbar.ts)
- **Existing links.** A manual Taiga dropdown prefers placement above the
  clipped anchor element returned by BlockNote. Entering the dropdown cancels
  the pointer close timer. At the caret, `Alt+F10` enters the toolbar and the
  arrow keys, Home, and End move among its controls. The pencil icon follows
  the edit label. A second Taiga dropdown prefers placement below the edit
  button. The editor owns both portals. The editor scope gives the link
  actions priority over the formatting toolbar while the link popup is open.
  [Link component](../src/link-toolbar.ts)
- **Dropdown placement.** Set `[tuiDropdownDirection]="null"` on the block
  selector, formatting palette, toolbar forms and file panel. This lets
  Taiga measure the content before choosing a side. Nested controls would
  otherwise inherit the toolbar's top preference. A fixed direction can
  keep a popup on that side with only 80 px available. Allow up to 480 px
  for the block list so the standard choices fit at the default font size.
  Keep scrolling available when neither side fits the content.
- **Toolbar forms.** Use the shared styles for Taiga dropdown forms with
  the same compact layout. The dropdown supplies the single outer boundary.
  Fields stay transparent in both themes, and the text caret indicates
  focus. Lucide icons sit at the leading edge. Placeholders use `0.8125rem`,
  and entered text uses the default Taiga size. The link creation and
  editing forms both use this style. A form can also use the shared
  visually hidden submit style when its reference calls for it.
  [Shared styles](../src/toolbar-form-styles.ts)

- **File panel.** Use a manual Taiga dropdown anchored to the block with a
  10 px offset. The formatting toolbar opens the same block-anchored panel
  for Replace. Mantine anchors Replace to its toolbar button. Verify that
  clicking an image, choosing Replace and pressing Escape restores editor
  focus. Taiga supplies the tab buttons, field, loader and theme colors.
  Each editor tracks outstanding uploads by block ID. Closing the panel
  allows the upload to finish. Deletion, a changed URL, read-only mode or
  editor replacement invalidates the result. [Panel](../src/file-panel.ts)

- **Attachment actions.** The toolbar uses the [default action order](UI_IMPLEMENTATION.md#attachment-toolbar)
  for one selected block with a string URL. Caption and name use Taiga
  dropdowns with a text field anchored to each button. Replace requires
  the file panel extension. Download remains available in read-only mode
  and hides for blank URLs. It opens a new tab with `noopener`. A failed
  resolution shows the dictionary's `versioning.action_failed` message and
  leaves Download available for retry. The toolbar discards late results
  when the selected attachment or editor changes. [Actions](../src/attachment-actions.ts)

## Packaging

Keep one publishable Angular library at the repository root. Run browser and
distribution checks in consumer environments. Expose supported symbols through
the package root and publish
partially compiled Angular ESM. The adapter and Taiga UI are package peers.
The adapter declares Angular and BlockNote Core as peers in the same graph.
The host app configures Taiga UI and supplies `<tui-root>` and the global
styles. The usage guide will show which imports the app needs.
[Angular library authoring](https://angular.dev/tools/libraries/creating-libraries) ·
[Taiga UI setup](https://taiga-ui.dev/getting-started/)
