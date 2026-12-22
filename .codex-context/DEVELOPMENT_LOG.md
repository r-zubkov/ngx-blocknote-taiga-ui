# Development log

Record significant completed work with the newest entries first. Include the
outcome and key verification results for recent work. Link to a commit or CI
run when it adds context. Group older entries by release or milestone.

## 0.1.5 (2026-12-22)

- Prepared `@r-zubkov/ngx-blocknote-taiga-ui` `0.1.5` with inline and
  block colors, alignment, nesting controls, and restored indent guides.
  The release requires adapter `^0.2.0` and supports Taiga UI `^5.33.0`.
- Compared the production fixture with default BlockNote Mantine `0.58.0`
  in Chromium. Checked toolbar order, paragraph and table-cell alignment,
  selection and focus restoration, nesting and unnesting, inline color
  application and reset, and block color selection. All 18 named inline
  colors matched the reference in sRGB in both themes. The nested guide
  matched the reference width and placement and uses the Taiga theme color.
  Escape closes the block Colors submenu and returns focus to Colors in
  Taiga. The Mantine submenu stayed open in the reference run.
  In both editors, `/h1` at the start of a nonempty paragraph converted it
  in place and left the caret ready for typing.
- Passed the frozen workspace install, both production builds, Angular
  no-emit compilation, Actionlint, and all 49 Chromium fixture scenarios.
  Angular reported the existing CommonJS optimization warning for Core's
  `react-fast-compare` dependency.
- The release tarball passed the README Quick Start in Chromium, Firefox,
  and WebKit with Angular and CDK `22.3.2` and Taiga UI `5.35.0`. npm
  resolved adapter `0.2.0` and Core `0.58.0`. Firefox on Windows required
  `MOZ_DISABLE_CONTENT_SANDBOX=1` after the default run crashed on tab
  creation. The packed SSR consumer passed hydration and editing in Chromium
  with the same package manifest, JavaScript entry point, and types.

## Nested block indent guides

- Restored the 1px guide at the inline start of nested blocks using Core's
  guide geometry and Taiga's tertiary text color.
- Compared ordinary and colored paragraphs with the default BlockNote
  Mantine v0.58.0 editor in both themes. Guide placement and width matched.
  The guide color follows the Taiga theme.
- Both production builds passed. All 49 Chromium scenarios passed against
  the production fixture, including guide appearance after nesting and
  removal after unnesting.

## Block colors (task 17a)

- Added a Colors submenu to the block handle. It applies and resets text and
  background colors on the block that opened the menu. The shared palette
  shows the active values and omits groups the target schema does not support.
- Compared the default BlockNote Mantine v0.58.0 menu in Chromium. Checked
  group and option order in both themes, pointer opening and application, and
  keyboard opening and selection. Taiga closes the submenu on Escape and
  focuses Colors. In the reference run Escape left the submenu open.
- Built the production library and the browser fixture and passed Angular
  no-emit compilation. All 49 Chromium scenarios passed against the
  production fixture, including color reset, frozen targeting, schema
  gating, and dismissal on editor replacement or read-only changes.
  The fixture reported Core's existing CommonJS
  optimization warning for `react-fast-compare`.

## Adapter 0.2.0 (2026-12-22)

- Updated the workspace to adapter `0.2.0` and raised the library's adapter
  peer range to `^0.2.0`. The release builds with Angular `22.3.2` and
  declares Angular `^22.0.0` and Core `>=0.58.0 <0.59.0`. Its public type
  declarations match `0.1.12`. The library and fixture resolve the same
  adapter and Core `0.58.0` modules.
  [Adapter release](https://github.com/r-zubkov/ngx-blocknote/releases/tag/v0.2.0)
- Passed the frozen workspace install, both production builds, and the
  Angular no-emit check. All 47 Chromium scenarios passed against the
  production fixture, covering slash commands, the side menu, formatting,
  and portal cleanup.
- The packed README Quick Start passed in Chromium, WebKit, and Firefox on
  Angular and CDK `22.0.0` and `22.3.2`, with Taiga UI `5.35.0`. In both
  consumers npm resolved adapter `0.2.0` and Core `0.58.0`. The local Firefox
  run required `MOZ_DISABLE_CONTENT_SANDBOX=1` after the browser failed to
  open a blank tab with its default settings. Packed SSR and hydration
  passed in Chromium on Angular `22.3.2`.

## Taiga UI compatibility checks (2026-12-21)

- The initial compatibility checks used the `^5.35.0` peer range. They
  covered Taiga UI `5.35.0` with Angular and CDK `22.0.0` and automatic Taiga
  peer resolution with Angular and CDK `22.3.4`. The latter resolved Taiga
  UI `5.37.0` and used CLI and build tooling `22.3.2`.
- The same tarball passed the README quick start in Chromium, Firefox, and
  WebKit for both configurations above and for Angular and CDK `22.0.0`
  with Taiga UI `5.37.0`. The clean installs resolved matching Taiga Core,
  CDK, i18n, and styles versions. Packed SSR and hydration passed in
  Chromium on Angular `22.3.2` and Taiga UI `5.35.0`. Actionlint passed.
- Documented how to select the Taiga UI minimum. Taiga UI `5.9.0` was current
  when Angular `22.0.0` shipped. The editor uses `TUI_ANCHOR_SUPPORT`, added
  in `5.24.0`. The README imports the precompiled theme CSS first shipped in
  `5.33.0`, which sets the minimum for the current setup. An isolated package
  build with the `^5.33.0` peer passed the packed README quick start on Angular
  and CDK `22.0.0` and Taiga UI `5.33.0` in Chromium, Firefox, and WebKit.
  [Angular 22.0.0](https://github.com/angular/angular/releases/tag/v22.0.0) ·
  [Taiga UI 5.24.0](https://github.com/taiga-family/taiga-ui/releases/tag/v5.24.0) ·
  [Taiga UI 5.33.0](https://github.com/taiga-family/taiga-ui/releases/tag/v5.33.0)
- Set the Taiga UI peer range to `^5.33.0`. The development build and browser
  fixture use Taiga UI `5.35.0` from the workspace lockfile. The frozen install
  and both production builds
  passed. The compatibility Quick Start passed in Chromium, Firefox, and WebKit
  using the same tarball with Angular `22.0.0` plus Taiga UI `5.33.0` and
  with the fixture's Angular `22.3.2` plus npm-resolved Taiga UI `5.37.0`.
  npm selected CDK `22.3.4` in both consumers. Packed SSR and hydration
  passed in Chromium with Angular `22.3.2` and Taiga UI `5.33.0`. Actionlint
  passed.
- Configured routine packed checks to use the fixture's Angular and CDK
  `22.3.2` and Taiga UI `5.35.0`. Removed the minimum-version run from the
  release workflow and documented endpoint checks for requested dependency
  updates. The routine packed Quick Start passed on the pinned versions in
  Chromium, Firefox, and WebKit.
- Aligned the workspace CLI and builder with Angular `22.3.2`. The frozen
  install, library and fixture builds, packed Quick Start in three browsers,
  and packed SSR and hydration passed with Angular `22.3.2` and Taiga UI
  `5.35.0`.

## Shared adapter resolution (2026-12-20)

- Moved the browser fixture into the library's pnpm workspace. The root
  adapter peer range is the only version declaration. One lockfile pins the
  adapter and Core for both projects, and the fixture links the local library
  through the workspace.
- Rehearsed the adapter update from `0.1.11` to `0.1.12` by changing only the
  root peer declaration and running `pnpm install`. The library and fixture
  resolved the same adapter and Core modules before and after the update.
- Passed the frozen workspace install, both production builds, the Angular
  no-emit check, and all 47 Chromium scenarios. The packed package passed
  the README quick start in Chromium, Firefox, and WebKit and the SSR and
  hydration check on Angular `22.3.2`. Both workflows passed Actionlint.

## Adapter 0.1.12 (2026-12-20)

- Updated the library and browser fixture pins to adapter `0.1.12`. The
  release narrows its Angular peer range to `^22.0.0` and uses Angular
  `22.0.0` for partial compilation. The adapter's public type declarations
  match `0.1.11`, and both versions require Core `>=0.58.0 <0.59.0`. The
  library manifest and README declare `^0.1.12` as the supported adapter range.
  [Adapter release](https://github.com/r-zubkov/ngx-blocknote/releases/tag/v0.1.12)
- Passed both frozen installs, both production builds, the Angular no-emit
  check, and all 47 Chromium scenarios covering editing, focus, selection,
  and portal cleanup. Both projects resolved Core `0.58.0` and shared its
  module with the adapter.
- The packed README quick start passed in Chromium, Firefox, and WebKit on
  Angular `22.0.0`, `22.3.2`, and `22.3.4`. npm resolved adapter `0.1.12`,
  Core `0.58.0`, Taiga UI `5.37.0`, and CDK `22.3.4` in all three installs.
  The Angular `22.3.4` check used CLI and build tooling `22.3.2`. The packed
  consumer also passed SSR and hydration on Angular `22.3.2`. Angular
  continued to warn about Core's CommonJS `react-fast-compare` dependency.
  After raising the peer minimum, the packed quick start passed again on
  Angular `22.0.0` and `22.3.2` in all three browsers.

## Adapter 0.1.11 and BlockNote 0.58.0 (2026-12-20)

- Updated the library and browser fixture to adapter `0.1.11` and Core
  `0.58.0`. The library declares adapter `^0.1.11`, and adapter `0.1.11`
  declares Core `>=0.58.0 <0.59.0`.
  The side menu reads the current block by ID and releases its freeze without
  restoring focus when the UI is disposed.
  [Adapter changelog](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.11/CHANGELOG.md) ·
  [BlockNote release](https://github.com/TypeCellOS/BlockNote/releases/tag/v0.58.0)
- Removed the separate Core version pins from the library development setup
  and browser fixture. pnpm exposes the adapter's Core peer to direct imports
  in both projects. Frozen installs resolved one Core module per project,
  shared with the adapter. The packed consumer checks also verify that the
  app, the adapter, and the library resolve the same Core module.
- The package uses the adapter's Angular peer requirement and pins Angular
  `22.3.2` for local builds.
- Compared the default BlockNote Mantine v0.58.0 UI in Chromium. Checked side
  menu order, frozen target, Escape dismissal, pointer deletion, native drag
  preview and reorder, undo, and hover after cancellation. Both integrations
  aligned table cells with the logical `end` value and restored editor focus.
  The document marks and palette swatches matched across all nine foreground
  and nine background colors in both themes when measured in sRGB. In-place
  slash conversion of a nonempty paragraph was not verified in the browser.
- Passed both frozen-lockfile installs, both production builds, Angular
  no-emit compilation, and all 47 Chromium scenarios. The packed README
  quick start passed in Chromium, Firefox, and WebKit on Angular `22.0.0`
  and `22.3.2`. The packed consumer also passed SSR and hydration on Angular
  `22.3.2`. Angular reported a
  CommonJS optimization warning for Core's `react-fast-compare` dependency.

## Inline colors (task 17)

- Added a localized text and background color palette after the alignment
  controls. The active schema determines the available groups. Each group
  marks the active choice and offers Auto to clear the style.
- Compared the palette with default BlockNote Mantine v0.57.0 in Chromium.
  Both showed the color button between alignment and nesting and the same
  twenty choices in the same order. Both applied text and background colors
  by pointer and cleared the text color by keyboard, returning focus with
  the selection intact.
  Taiga keeps editor focus on pointer opening and uses its scrollable data
  list for arrow navigation.
- Fixed named inline marks that kept Core's light colors under a dark Taiga
  theme. Compared all nine text colors and all nine background colors with
  Mantine v0.57.0 in Chromium. The computed values matched in both the
  document and the palette in each theme. The browser regression also
  switches themes with the marks already applied.
- Moved the palette binding into the existing editor UI scope. A browser
  scenario checks the computed color after swapping editors, remounting
  the retired editor without Taiga UI, and removing the active editor's UI
  with Angular CSS variable namespacing enabled. The stylesheet keeps the
  palette property names assigned on the editor DOM, with a fallback for
  older Angular linkers.
- Passed all 47 Chromium scenarios, including light and dark swatches,
  Escape and focus restoration, and schemas with one or neither color style.
  The production library build, Angular no-emit compilation, and the packed
  consumer's SSR and hydration checks passed on Angular 22.3.2 and 22.0.0.
  The Angular 22.0.0 consumer also applied a dark inline color after hydration.

## Alignment and nesting (task 17)

- Added left, center, and right alignment and block nesting to the formatting
  toolbar. Alignment follows schema support and applies to selected blocks or
  table cells. Nesting buttons reflect the editor's command availability.
- Compared the default BlockNote Mantine v0.57.0 toolbar with Taiga in
  Chromium. Both showed the controls in the same relative order, applied
  paragraph alignment while preserving the selection, and nested and
  unnested the targeted block while returning focus to the editor. Both
  aligned a table cell and returned the cursor to the table. Taiga reads the
  pressed alignment state from the first selected table cell.
- Passed all 45 Chromium scenarios on rerun after an initial side-menu test
  timed out. The suite exercised keyboard activation, disabled controls,
  localized labels, and schema restrictions. The production library build,
  TypeScript no-emit check, and packed consumer SSR and hydration check passed.

## 0.1.4 (2026-12-18)

- Prepared `r-zubkov-ngx-blocknote-taiga-ui-0.1.4.tgz` with block move and
  delete actions and native drag reordering.
- Compared both menus in Chromium with the default BlockNote Mantine v0.57.0
  surface. Checked `+` and handle order, the frozen menu target, Escape
  dismissal, pointer deletion, drag preview, drop order, undo, and hover
  tracking after drag cancellation. The Taiga suite also checked keyboard
  moves, selection-based deletion, focus restoration, and editor replacement.
  The Taiga menu adds English Move up and Move down actions. Dragging was
  verified in Chromium.
- Passed both frozen-lockfile installs, both production builds, the Angular
  no-emit check, Actionlint, all 42 Chromium scenarios, and the packed
  consumer's SSR and hydration check. The same tarball passed the README
  quick start in Chromium, Firefox, and WebKit on Angular `22.0.0` and
  `22.3.2`. Both quick-start installs resolved BlockNote `0.57.1`, the
  adapter `0.1.10`, and Taiga UI `5.37.0`. The Windows Firefox runs used
  `MOZ_DISABLE_CONTENT_SANDBOX=1`.

## Block dragging (task 16)

- Added native drag reordering to the block handle using the BlockNote side
  menu extension. The handle can start a drag while the Taiga dropdown is
  closed. Read-only changes and editor disposal end the originating drag.
- Compared the default BlockNote Mantine v0.57.0 surface with Taiga in
  Chromium. Both showed the hovered block in the native preview, moved it
  before its neighbor, restored its position on undo, and released the handle
  on Escape so it could follow the next hovered block.
- Passed all 42 Chromium scenarios, including editor replacement during a
  drag, the production library build, the Angular no-emit check, and the
  packed consumer's SSR and hydration check. Drag behavior was verified in
  Chromium.

## Block actions (task 15)

- Matched the BlockNote side-menu order by placing `+` before the handle
  in the DOM. Checked the visual order, first-line alignment, and keyboard
  traversal in Chromium.
- Added a Taiga menu for moving and deleting the hovered block. The menu
  keeps its target while open, applies BlockNote's selection rules for
  deletion, and returns focus to the editor after a command.
- Passed all 39 Chromium scenarios, the production library build, the Angular
  no-emit check, and the packed consumer's SSR and hydration check. The
  Windows fixture dev server required manual shutdown after the tests.

## 0.1.3 (2026-12-16)

- Prepared `r-zubkov-ngx-blocknote-taiga-ui-0.1.3.tgz` locally with
  `@r-zubkov/ngx-blocknote` `^0.1.10` as the supported adapter range.
- Passed both frozen-lockfile installs, both production builds, the Angular
  no-emit check, Actionlint, all 35 Chromium scenarios, and the packed SSR and
  hydration check. The packed README quick start passed in Chromium, Firefox,
  and WebKit on Angular `22.0.0` and `22.3.2`. The Windows Firefox runs used
  `MOZ_DISABLE_CONTENT_SANDBOX=1`. The fixture dev server required manual
  shutdown after the Chromium scenarios finished.

## Adapter 0.1.10 (2026-12-16)

- Updated `@r-zubkov/ngx-blocknote` to `0.1.10` for the library build and
  browser fixture and raised the consumer peer range to `^0.1.10`.
  [Adapter changelog](https://github.com/r-zubkov/ngx-blocknote/blob/v0.1.10/CHANGELOG.md)
- Passed both frozen-lockfile installs, both production builds, the Angular
  no-emit check, all 35 Chromium scenarios, and the packed SSR and hydration
  check with adapter `0.1.10`. The Windows fixture dev server required manual
  shutdown after the Chromium scenarios finished.
- Confirmed that npm automatically installs adapter `0.1.10` from the
  packed library's peer range. The README quick start passed in Chromium,
  Firefox, and WebKit on Angular `22.0.0` and `22.3.2`. The Windows Firefox
  runs used `MOZ_DISABLE_CONTENT_SANDBOX=1`.

## 0.1.2 candidate (2026-12-16)

- Prepared `r-zubkov-ngx-blocknote-taiga-ui-0.1.2.tgz` for npm `latest` and
  the `v0.1.2` tag. The release follows the rename of the first-publish
  GitHub Actions secret to `NPM_TOKEN`.
- Passed both production builds, the Angular no-emit check, both lockfile
  checks, Actionlint, all 35 Chromium scenarios, and the packed SSR and
  hydration check. The packed README quick start passed in Chromium, Firefox,
  and WebKit on Angular 22.3.2 and 22.0.0. Local Windows runs disabled the
  Firefox content sandbox and stopped the fixture dev server after the
  Chromium scenarios finished.
- `npm publish --dry-run` passed. Publication through npm Trusted Publishing
  and the clean registry install are pending.

## 0.1.1 candidate (2026-12-15)

- Simplified the README install to one package and verified automatic peer
  installation in the packed consumer. Stabilized slash-menu read-only and
  replacement checks in a narrow viewport and retained traces on CI failures.
  [Changes](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/commit/5712076d3a40253a3ed8ba4e1bf4db8bf7b022b6)
- Verified both production builds, the Angular no-emit check, both lockfiles,
  Actionlint, and all 35 Chromium scenarios. The packed consumer passed SSR
  and hydration in Chromium and the README quick start in Chromium, Firefox,
  and WebKit on Angular 22.3.2 and 22.0.0. Restricted Windows runs used
  `MOZ_DISABLE_CONTENT_SANDBOX=1` for Firefox and manual fixture dev-server
  shutdown after the Chromium suite.
- Prepared `r-zubkov-ngx-blocknote-taiga-ui-0.1.1.tgz` for npm `latest` and
  the `v0.1.1` tag. Added the `block-based` keyword and verified it was the
  only changed tarball content after repacking. `npm publish --dry-run`
  passed. Publication and the clean registry install are pending.

## 0.1.0 release preparation

- Added the packaged SSR and hydration fixture and the README quick-start
  check. Prepared the tarball, consumer docs, CI, and publish workflow.
  [Release preparation](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/commit/b9f9151663602430778b66a629f22490b4d8323a)
- Verified 35 Chromium scenarios, the packed Node import and hydration check,
  and the quick start in Chromium, Firefox, and WebKit on Angular 22.3.2 and
  22.0.0. The first release run timed out because the slash popup covered the
  read-only fixture control. The updated scenario passed the full suite and
  12 additional runs.

## Initial editor UI

- Scaffolded the zoneless Angular 22 library and Taiga browser fixture.
  Scoped each editor's listeners and portals to its lifecycle. The public
  integration projects the Taiga UI into the adapter component.
- Added schema-aware slash commands and the block insertion button, with
  keyboard and pointer support. Verified independent editors, replacement,
  read-only transitions, scrolling, clipping, and dialog placement.
- Added inline formatting, block type changes with single-step undo, and link
  creation and editing. Verified selection and focus restoration, custom
  schemas, disabled extensions, and both Taiga themes.
- Updated the adapter to `0.1.9`. Verified strict peer installation, the
  package-root import, and link and formatting smoke tests in a clean packed
  consumer.
