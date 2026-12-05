# Development log

## 2026-12-05

- Reviewed the published `@r-zubkov/ngx-blocknote@0.1.5` dependency contract,
  the BlockNote 0.57.0 UI extensions, and the Taiga UI 5.35.0 candidates.
- Resolved the Angular 22.3.2 and Taiga UI 5.35.0 baseline with strict npm peer
  resolution in a disposable lockfile. The browser build remains a task for
  the integration milestone.
- Recorded the UI scope, architecture, development tasks, and maintenance
  process. Library scaffolding and browser integration start with
  [the first development milestone](DEVELOPMENT_PLAN.md#1-working-integration).
- Completed task 01. Set up the library as the root package at version 0.1.0,
  with pnpm 10.34.9, Angular 22.3.2, Angular CLI and build tooling 22.3.0,
  and TypeScript 6.0.3. Enabled strict
  TypeScript and template checks. The publishable library uses partial
  compilation and declares Angular core `>=22.0.0` as a peer.
- Verified a frozen-lockfile install and the library build. Confirmed the
  partial declarations and inspected the package contents with
  `npm pack --dry-run`.
- Completed task 02 in [the standalone browser fixture](../tests/browser/README.md).
  Verified a frozen-lockfile install and production build with Node 24.20.0
  and pnpm 10.34.9. The Playwright smoke test passed in Chrome 158.0.8127.37
  on Windows. The test checks keyboard input, the adapter's content change
  output, both packages' styles, and that Zone.js is absent.
- Configured Taiga with the router and used native scrollbars in the fixture
  after Chrome reported a ResizeObserver loop during startup with custom
  scrollbars. The production build reports a CommonJS warning for BlockNote's
  `fast-deep-equal` dependency. Strict pnpm peer checking reports a version
  mismatch in Angular's optional WASI parser tooling. The standard frozen
  install and the browser build succeed.
- Updated the adapter to `0.1.6` and switched the browser fixture to the
  `NgxBlockNoteEditor` export. Verified the fixture's frozen-lockfile install,
  both Angular builds, and the keyboard editing smoke test in Chrome
  158.0.8127.37.
- Completed task 03 in the standalone browser fixture. A fixed rectangle
  drives a manual Taiga dropdown in the root popup outlet. Verified caret
  tracking on both scroll axes, clipping, viewport flipping and alignment,
  selection dismissal, and dialog stacking and teardown. The library and
  fixture builds passed. All four Playwright scenarios passed twice in Chrome
  158.0.8127.37 on Windows. The dev server intermittently reported Chrome's
  ResizeObserver loop error during the placement scenarios. The production
  fixture build still reports the BlockNote CommonJS warning.
- Traced the ResizeObserver error to Taiga's iframe-based OS font scaling in
  the browser fixture. Disabled that option in the fixture and added Playwright
  checks for window errors and console errors. Configured the fixture to serve
  the dialog close icon after the checks exposed a missing asset. All four
  scenarios passed eight consecutive runs in Chrome 158.0.8127.37, with no
  recurrence in the dev server log.
- Completed task 04. The projected UI host reads the active editor from the
  adapter and creates a browser-rendered Angular injector for that editor's UI
  resources. Verified independent editors, replacement and remount of the
  retired editor, and removal of the UI while its editor stays mounted. The
  browser fixture exercises suggestion store updates, trigger and key listener
  cleanup, and Taiga popup and BlockNote portal teardown.
- Verified the root frozen-lockfile install, library and production fixture
  builds, and a Node import of the library bundle with the Angular compiler.
  The first parallel browser run sampled the caret anchor before it caught up
  with keyboard input. Added a wait for the anchor to match the DOM selection.
  All five Playwright scenarios passed twice with two workers in Chrome
  158.0.8127.37 on Windows. The production fixture still reports the BlockNote
  CommonJS warning.
- Completed task 05. Typing `/` opens the Taiga dropdown at the caret. The
  suggestion query filters localized BlockNote items by title and alias. The
  editor schema determines which paragraph, heading, and list commands appear.
  The list and empty state use the editor dictionary.
- Verified the root frozen-lockfile install, library and production fixture
  builds, and a Node import of the library bundle with the Angular compiler.
  All six Playwright scenarios passed twice with two workers in Chrome
  158.0.8127.37 on Windows. The new scenario covers caret tracking, focus while
  typing, a localized paragraph-only schema, read-only dismissal, and editor
  replacement and remount. The fixture build still reports the BlockNote
  CommonJS warning.
- Completed task 05a. The slash menu uses BlockNote's table-content predicate
  and trigger rectangle, preserves filter order across consecutive groups,
  and dismisses unmatched queries at BlockNote's threshold while preserving
  text and focus. Taiga positions the dropdown from the clipped trigger
  rectangle and handles flipping and dialog stacking.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All nine Playwright
  scenarios passed twice with two workers in Chrome 158.0.8127.37 on Windows.
  The slash scenarios cover a literal table-cell slash, recurring group
  labels, unmatched-query dismissal, read-only transitions, anchor tracking
  and clipping on both axes, and viewport and dialog placement. The production
  fixture still reports the BlockNote `fast-deep-equal` CommonJS warning.
- Added `fast-deep-equal` to the browser fixture's Angular CommonJS allowlist.
  BlockNote 0.57.0 supplies the dependency. The production fixture builds
  without the warning and emits the same browser JavaScript by SHA-256.
- Completed task 06. Slash command selection shares the BlockNote close,
  clear, and execute sequence for keyboard and pointer input. The Taiga
  listbox exposes the active option and keeps focus in the editor.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All 12 Playwright
  scenarios passed with two workers in Chrome 158.0.8127.37 on Windows.
  The new scenarios cover keyboard navigation and caret placement after
  selection, pointer focus, Escape with no results, and browser-driven
  IME composition. The existing scenarios also verify ARIA cleanup on
  editor replacement and clipping, and Escape inside a Taiga dialog.
- Scoped the package as `@r-zubkov/ngx-blocknote-taiga-ui` and added the
  `NgxBlockNoteTaigaView` component. It composes the adapter and the Taiga
  UI host and forwards the adapter's editor events. The package root
  re-exports the adapter's editor factory and types for options, partial
  blocks, and events.
- Verified the library and production browser fixture builds and all 12
  Playwright scenarios in Chrome 158.0.8127.37. Installed the tarball in a
  separate Angular app, built the README quick start, and executed a slash
  command in Chrome. Verified the installed package's Node import and
  strict Angular template compilation with a paragraph-only schema and
  typed content, selection, and focus handlers.
- Completed task 07. The localized Taiga `+` button follows the hovered
  block and opens the existing slash menu without inserting a trigger
  character. It reuses empty inline blocks, or inserts a paragraph after
  the target when the schema supports one.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All 16 Playwright
  scenarios passed with two workers in Chrome 158.0.8127.37 on Windows.
  The new scenarios cover keyboard and pointer activation, adjacent and
  nested targets, a schema without paragraphs, command execution and Escape,
  ancestor scroll, read-only mode, and editor replacement.
- Completed task 08. The floating Taiga toolbar follows the selected text and
  exposes the schema-supported bold, italic, underline, strikethrough, and
  inline code controls. Pointer and keyboard activation apply the style to the
  selection and return focus to the editor. `Alt+F10` enters the toolbar.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All 20 Playwright
  scenarios passed with two workers in Chrome 158.0.8127.37 on Windows.
  The new scenarios cover pressed state, pointer and keyboard focus,
  selection preservation, Escape, a restricted style schema, outside blur
  and refocus, read-only mode, editor replacement, scroll tracking, and
  clipping.
- Completed task 09. The floating toolbar shows the first selected block's
  type and uses BlockNote's localized, schema-supported choices. The Taiga
  dropdown restores focus on Escape or activation. A single BlockNote
  transaction applies the chosen type to the selected blocks.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All 22 Playwright
  scenarios passed with two workers in Chrome 158.0.8127.37 on Windows.
  The block type checks cover pointer and keyboard selection, Escape, range
  preservation, a restricted schema, read-only and replacement teardown, and
  single-step undo for a multi-block conversion.
