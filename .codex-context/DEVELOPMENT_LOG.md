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
- Aligned the add-block button with the first line of inline blocks and left
  a gap beside the text. Added command icons, localized descriptions, and
  BlockNote shortcut badges to the shared slash menu.
- Verified the library build, production browser fixture build, and a Node
  import of the library bundle with the Angular compiler. All 23 Playwright
  scenarios passed against the production fixture in Chrome 158.0.8127.37
  on Windows. The adjacent-block hover and insertion scenario passed five
  additional runs. Checked menu presentation in both themes at 420 px and
  verified that the menu fits and hides shortcut badges at 260 px.

## 2026-12-06

- Adopted Taiga's icon assets, Cell, Title, and Appearance for the add button
  and slash menu. Documented the consumer's icon asset setup and the project
  rule to prefer Taiga primitives and use focused libraries for missing
  capabilities.
- Tested Taiga's sided dropdown for the add button in Chrome. It aligned the
  button beside the block but removed it from the editor's tab sequence.
  Floating UI DOM now positions the button in place and preserves Shift+Tab
  access. Taiga continues to position the slash dropdown.
- Verified the library build and the production browser fixture. All 23
  Playwright scenarios passed in Chrome 158.0.8127.37 on Windows. The browser
  loaded the stock icons in light and dark themes at 420 px, and the menu fit
  with shortcuts hidden at 260 px.
- Installed the tarball in a clean Angular app using the README sample.
  Verified its production build, package-root import in Node with the Angular
  compiler, and add-button activation and command selection in Chrome.
- Added a 4 px gap between the add button and the block text. The registered
  side-menu element still reaches the block edge. The browser test checks
  alignment and pointer travel across the gap. The adjacent-block test now
  hovers visible text in its wide scroll fixture to avoid an incidental
  horizontal scroll by Playwright. Both builds and all 23 Chrome scenarios
  passed.
- Removed Floating UI DOM from the library and fixture. A local helper now
  measures the first line and a ResizeObserver updates placement. The
  production JavaScript shrank by 12,696 bytes minified, 4,900 bytes with
  gzip, and 4,032 bytes with Brotli. Production CSS matched byte for byte.
- Verified both builds and all 24 Chrome scenarios, including live line-height
  changes and the 4 px gap inside a Taiga dialog. Installed the tarball in a
  clean Angular app and verified its production build, Node import, and
  add-button-to-command flow in Chrome.
- Bundled the 13 stock SVGs used by the add button and slash menu, published
  their upstream license, and removed the asset-copy step from the quick
  start. Each rendering component registers its icons with Taiga so the
  icons resolve in a dialog as well as in an inline editor.
- Verified both builds and all 24 Chrome scenarios. Installed the tarball in
  a clean Angular app without `@taiga-ui/icons` or an asset-copy rule. Verified
  its Node import, SVG decoding, and add-button-to-command flow without
  network requests for editor icons.
- Documented the one-package npm install for the first release and moved
  tarball instructions to the source install section. The public registry
  returned 404 for the package. Verified the equivalent one-command tarball
  install in a clean Angular app with npm's peer resolution, then built the
  README sample and exercised the add button and slash menu in Chrome.
- Simplified side-menu positioning. Angular measures the first-line anchor
  and CSS supplies the size-relative offset. Removed the menu size
  measurements and observation. Both builds, the Node import, and all 24
  Chrome scenarios passed.
- Used one AbortController to release the side menu's scroll and resize
  listeners on teardown. Both builds, the Node import, and all 24 Chrome
  scenarios passed, including scroll dismissal and editor replacement.
- Switched the add button's block lookup to the exported BlockNote helpers
  `getNodeById()` and `getBlockElementForNode()`. The editor adapter already
  exposes the editor instance. Both builds, the Node import, and all 24
  Chrome scenarios passed, including nested blocks and placement in a dialog.
- Recorded the rule to import standalone BlockNote helpers through the Angular
  adapter. The published adapter lacks the block lookup exports, so the add
  button uses rendered block attributes and the side-menu store fallback.
  Recorded the missing exports for the side menu, slash menu, and block type
  selector. Both builds, the Node import, and all 24 Chrome scenarios passed.
- Updated the adapter to `0.1.7` and imported editor APIs and types from
  BlockNote Core. The quick start and browser fixture now project the Taiga
  host into the adapter component. The combined view still forwards the
  adapter's events. The side menu again resolves its block through the
  public Core helpers and still measures its first line from
  `.bn-inline-content` when available.
- Verified both builds, the package-root Node import, and all 24 Chrome
  scenarios. Installed the tarball in a clean Angular app with npm peer
  resolution, confirmed adapter `0.1.7`, and exercised the bundled add
  icon and heading insertion through the README composition in Chrome.
- Removed the copied SVG registry. The add button and slash menu now import
  their icons from `@lucide/angular`, which npm installs with the UI package.
  Verified both builds, the Node import, and all 24 Chrome scenarios, including
  icons in a Taiga dialog. The packed quick start rendered both icons and
  inserted a heading without requesting SVG files. Its production JavaScript
  grew by 2,975 bytes with gzip compared with the copied icons.
- Investigated the public ProseMirror mapping for the add button with
  BlockNote Core 0.57.0, ngx-blocknote 0.1.7, and prosemirror-view 1.44.1.
  In Chrome, `domAtPos(contentStart, 0)` returned the editable slot for a
  paragraph, a wrapped heading, both parent and nested paragraphs, a nested
  empty paragraph, and an Angular callout with a custom `findContentDOM`.
  `coordsAtPos(contentStart, 1)` matched the first character's vertical
  bounds in the nonempty cases. The library build and all six side-menu
  scenarios passed with a temporary replacement for the selector. A
  separate probe also verified button alignment on the callout. Recorded
  the proposed lookup in the implementation reference.
- Implemented the position-based lookup in the side menu for inline and
  plain-text blocks. Added a Chrome regression test with a custom Angular
  callout whose non-editable label carries the same CSS class as its editable
  slot. The button aligns to the slot and keeps the 4 px gap. Both builds, the
  Node import, and all 25 Chrome scenarios passed.
- Matched BlockNote 0.57.0's default toolbar order by putting the block type
  selector first in the layout and keyboard order. Replaced text glyphs hidden
  by Taiga icon buttons with Lucide icons. The controls use Taiga's grayscale
  appearances in both themes and show an active style with a neutral background.
- Verified the library and fixture builds, the package-root Node import, and
  the dark toolbar in a clean Angular app installed from the tarball. The packed
  toolbar rendered its icons without SVG requests and preserved the selection
  when applying bold. In Chrome 158.0.8127.37, one focused run lost the block
  type menu during keyboard navigation. Eight repetitions of that scenario
  passed, followed by all 26 browser scenarios.
- Replaced the deprecated Lucide bold alias with `LucideLetterB`. Confirmed
  both exports use identical icon data. The library build and two Chrome
  scenarios for rendering and applying formatting passed.
- Added a leading icon to the formatting toolbar's block type button. The
  toolbar and slash menu share the Lucide block icons. Verified the library
  and production fixture builds, the Node import, and all 26 Chrome scenarios.
  The toolbar test checks paragraph, heading, and checklist icons, as well as
  editor focus and selection after changing the block type.
- Added the same leading block icons to the type dropdown options. Both
  builds and all 26 Chrome scenarios passed. The browser test checks that
  every option has an icon and verifies pointer and keyboard selection.
  Inspected the dropdown in the dark Taiga theme.
- Increased the block type list's inline-end padding to `1rem`. Verified the
  library build and all seven formatting toolbar scenarios in Chrome. In the
  scrollable dark dropdown, the longest label ended 22 px from the popup edge.
- Completed task 10. The formatting toolbar opens a Taiga URL form from its
  link button or `Ctrl+K` / `Cmd+K`. BlockNote highlights the target while the
  field has focus and applies the link without replacing the selected text.
  Confirm and Escape restore the selection and editor focus. The form uses
  BlockNote's protocol list, defaults bare addresses to HTTPS, and rejects
  unsupported schemes. The text field omits Taiga's optional cleaner icon to
  preserve the package's asset-free setup.
- Built the library and production browser fixture. Installed the tarball in a
  clean Angular app, verified the package-root Node import, and created a link
  in the packed app in Chrome 158.0.8127.108 with focus and selection restored
  and no SVG requests.
- All 29 Playwright scenarios passed in Chrome. The link cases cover pointer
  and keyboard submission, highlight cleanup, URL normalization and rejection,
  Escape, editor replacement, and read-only transitions.
- Moved the link shortcut listener to the active editor lifecycle so it can
  use the live selection before the toolbar renders. The form now stores the
  target document and selection and saves the parsed absolute URL, including
  when the user enters shorthand such as `https:example.com`. Both builds
  and all 30 Chrome scenarios passed. The packed consumer also passed the
  Node import and shorthand URL smoke checks.
- Moved the URL field into its own Taiga dropdown below the link button, so
  the formatting toolbar stays visible. Enter submits, Escape discards, and
  an outside press dismisses the dropdown without taking focus away from
  the clicked control. The browser test checks the placement and confirms
  the form has no visible buttons.
- Both builds and all 31 Playwright scenarios passed in Chrome. Verified
  the dark popover, Enter submission, and the Node import in the packed
  Angular consumer.
- Added the leading Lucide link icon and used Taiga's neutral focus color
  for the URL field. Clarified task 11 to check the anchored hover toolbar
  for existing links, including pointer travel into its actions. The library
  and packed consumer builds passed. All 12 link and formatting scenarios
  passed in Chrome. Verified the focus color and form submission in the packed
  app and inspected the field in both themes.
- Removed the inner outline from the URL field. The popup retains its outer
  border and the focused field shows its caret. All five link scenarios passed
  in Chrome. Verified the transparent outline in both themes and submitted
  a URL in the packed consumer.
- Shifted the URL text up by 2 px to align its visible center with the icon.
  In the Chrome screenshot, the popover still measured 40 px high with 4 px
  padding on either side of the field. The library build and packed consumer
  smoke test passed.
- Completed task 11. The Taiga link toolbar opens at the hovered link or
  the link at the caret. It supports opening in a new tab, editing the URL
  and text, and removing the link through BlockNote. The pointer can cross
  into the toolbar, and `Alt+F10` gives keyboard access to the same actions.
  Escape restores editor focus. Editor replacement and read-only transitions
  discard a pending edit.
- The library and production browser fixture built successfully. All 34
  Playwright scenarios passed in Chrome 158.0.8127.108 on Windows. A clean
  Angular app installed the tarball from a locked dependency set and passed
  its production build, package-root Node import, and Chrome smoke test for
  editing and keyboard removal without external SVG requests.
- Aligned the link editor with the BlockNote form. The edit action shows
  its localized label before the pencil. A popover under the action has
  address and title fields with leading icons and a visually hidden native
  submit control. Both link forms share transparent fields and compact
  placeholder text. The link toolbar takes priority over the formatting
  toolbar when their anchors overlap.
- Inspected both forms in Chrome in the light and dark Taiga themes.
  Verified the library and production fixture builds, the clean tarball
  consumer build, package-root import in Node, and link editing and removal
  in Chrome.
- In the production fixture, 33 of 34 browser scenarios passed, including
  all link scenarios. The block type dropdown scenario reproduced the
  previously observed keyboard focus failure. All 34 scenarios passed in
  the final development-fixture run.
- Consolidated the UI review rules in the
  [implementation reference](UI_IMPLEMENTATION.md#before-implementing-or-releasing-a-surface)
  and the Taiga appearance rules in the
  [architecture notes](ARCHITECTURE.md#taiga-ui-implementation-notes).
- Generalized the shared styles for compact toolbar forms. Both link forms
  use them, including the hidden submit style in the edit form. Verified
  the library and fixture builds and all eight link scenarios in Chrome.
- Updated the README title and development status and added a feature checklist
  based on the development plan and completed milestones. Verified the checklist
  links and checked the install and import names against the package manifest.
- Removed `NgxBlockNoteTaigaView` and documented the projected Taiga UI as the
  public integration. The library and production browser fixture built, and all
  34 Playwright scenarios passed in Chrome. Stopped the fixture server manually
  after the tests so the runner could exit. A clean Angular app installed the
  tarball, built successfully, and passed the package-root export check in Node
  and the link actions smoke test in Chrome.

## 2026-12-07

- Updated `@r-zubkov/ngx-blocknote` to `0.1.9` in the library and browser
  fixture and raised the library's peer range to `^0.1.9`. The adapter's
  Angular and BlockNote peer ranges are unchanged.
- Verified both frozen-lockfile installs and production builds. All 34
  Playwright scenarios passed in Chrome 158.0.8127.108 on Windows. The
  Playwright runner exited successfully after stopping its dev server
  manually. pnpm reported the existing optional Angular WASI peer warning.
- Installed the fresh library tarball with adapter `0.1.9` in a clean Angular
  consumer using strict npm peer resolution. The production build, package-root
  import in Node, and link editing and removal smoke test in Chrome passed.
- Completed task 12. Verified read-only transitions, custom schemas and
  disabled extensions, editor isolation and replacement, focus handoffs,
  scroll and dialog placement, and both Taiga themes. With the suggestion,
  formatting, link toolbar, and selection highlight extensions disabled,
  the editor accepts plain text and a neighboring editor still opens the
  slash menu.
- Fixed the block type dropdown's intermittent Escape and focus failures.
  The toolbar and list now register with the editor when their views bind,
  and Escape closes the list through Taiga's dropdown API. The library and
  production browser fixture built successfully. All 35 Playwright scenarios
  and 30 additional runs of the block type selection scenario passed in
  Chrome 158.0.8127.108 on Windows.
- Installed the new tarball in a clean Angular consumer with strict npm peer
  resolution and checked that its installed bundle matched the build. The
  production build, package-root import in Node, and Chrome smoke tests for
  dropdown focus and link actions passed.
- Gave the formatting portal directive and the slash menu panel their own
  source files and recorded the file layout convention in `AGENTS.md`.
  The library and production browser fixture built successfully. The public
  bundle imported in Node with its expected export, and all 35 Playwright
  scenarios passed in Chrome.

## 2026-12-15

- Completed task 13. Added `npm run test:ssr` to build and pack the library,
  install the tarball into a clean Angular consumer with strict npm peer
  resolution, build the production SSR bundle, and test it in Playwright.
  The fixture uses Taiga's recommended `provideUniversal()` on the server
  for browser APIs required during Taiga initialization. Its npm override
  resolves the optional WASI parser's peer conflict within the test consumer.
- The library and both production fixture builds passed. The SSR check passed
  in Chrome 158.0.8127.108 on Windows with Node 24.20.0. The HTML contained the
  editor shell, Angular reused its heading during hydration, and exactly one
  editor and projected UI mounted. Typing `/h1` opened the slash menu, Enter
  applied the heading, and typing continued in the editor without browser
  errors.
- Prepared task 14 for the first stable release, `0.1.0` on npm `latest`.
  The tarball includes the executable README quick start, usage guide, UI
  scope, changelog, and package metadata. Added the stable GitHub Actions
  workflow and the maintenance recipes for dependency updates and releases.
- Verified the production library and browser fixture builds, Angular
  compilation without emit, frozen installs, and all 35 browser fixture
  scenarios in Chrome. The clean tarball consumer passed the package-root
  Node import with the Angular JIT compiler loaded, the SSR hydration check
  in Chromium, and the quick start in Chromium, Firefox, and WebKit with
  Angular `22.3.2` and `22.0.0`. Firefox needed
  `MOZ_DISABLE_CONTENT_SANDBOX=1` for the local Playwright process on restricted
  Windows, where it could not open a blank tab with the default launch.
- Actionlint and the npm publication dry run passed. Publication, the
  registry consumer check, and GitHub metadata changes are pending an
  authenticated maintainer session and the release commit on `main`.
- Added a standalone CI workflow for pull requests, pushes to `main`, and
  manual runs. It installs both lockfiles, builds the browser fixture,
  runs the Chromium suite, checks SSR and hydration, and exercises the
  packed quick start in Chromium, Firefox, and WebKit.
- Actionlint and both frozen installs passed. On Windows with Node
  `24.20.0`, the production fixture build, all 35 bundled Chromium
  scenarios, SSR hydration, and all three packed-browser checks passed.
  Stopped the fixture dev server manually after the browser suite to let
  Playwright exit. Used the previously recorded Firefox workaround only
  for the local run.
- The first stable-release run timed out in the slash menu scenario after CI
  passed on the same commit. Reproduced a 30-second timeout locally at
  560 × 520, where the open popup intercepted the read-only fixture button.
  The test now uses that viewport and activates the read-only and replacement
  controls programmatically while checking menu teardown and focus. Both
  workflows retain Playwright traces and upload browser results on failure.
  The production fixture build, strict TypeScript check of the scenario, and
  Actionlint passed. On Windows, all 35 bundled Chromium scenarios and 12
  additional runs of the updated scenario passed with two Playwright workers.
- Shortened the README Quick Start to a single npm package. The packed Quick
  Start check now lets npm install the editor and Taiga UI peer dependencies,
  then validates the installed dependency tree before building the example.
  npm selected adapter `0.1.9`, BlockNote `0.57.1`, and Taiga UI Core and Styles
  `5.37.0`. The packaged example passed in Chromium, Firefox, and WebKit with
  Angular `22.3.2` and `22.0.0` on Windows. The separate strict-peer SSR and
  hydration check also passed.
