# Development log

Record significant completed work with the newest entries first. Include the
outcome and key verification results for recent work. Link to a commit or CI
run when it adds context. Group older entries by release or milestone.

## Release 0.1.8 (2027-01-02)

- Fixed a console error when replacing the editor with a table menu open.
  The menu and resize controls now release the handles on the extension
  that froze them. Added error checks to the editor replacement test.
- Compared table insertion, handle placement, row and column insertion,
  cell selection and focus with BlockNote Mantine 0.58.0 in Chrome.
  Both editors inserted a two-row, three-column table and returned focus
  to the editor after adding a row and column.
- Passed the production builds, Angular no-emit compilation and all 93
  Chrome scenarios. The local tarball passed SSR and hydration in Chrome
  and the README quick start in Chromium and WebKit. Firefox crashed
  before loading the page on Windows. The same quick start passed with
  `MOZ_DISABLE_CONTENT_SANDBOX=1` for the Firefox test process.
- Both clean consumers used Angular 22.3.2, Taiga UI 5.35.0, adapter 0.3.0
  and BlockNote Core 0.58.0. The tested archives had identical SHA-256 hashes.

## Table handles, scrolling and column widths (2027-01-02)

- Centered both grips on the grid and moved the formatting toolbar clear
  of the column grip for first-row selections. Compared with Mantine
  0.58.0 in Chrome. Both opened the column menu after adding a row.
  The build and all 26 table and formatting toolbar scenarios passed.
- Limited the add-row button to the visible table width. Compared it
  with Mantine 0.58.0 in Chrome at the start, middle and end of horizontal
  scrolling. Mantine kept the full table width. Checked the centered icon,
  adding a row and editor focus.
- Preserved explicit column widths when a table grows beyond the editor.
  In Chrome, widening the middle column from 140 to 320 px kept both
  neighbors at 140 px. Mantine 0.58.0 shrank them to 111 and 108 px.
- Checked wrapping in automatic columns, dragging back after scrolling,
  access to the trailing button, focus and undo.

## Table button contrast and cursors (2027-01-01)

- Restored the alternate base fill on both borderless edge buttons.
  Compared both themes in Chrome with Mantine 0.58.0. Taiga keeps the
  same opaque fill on hover and a 1 px border on the handles.
- Matched the 4 px gap and the row and column resize cursors. The
  production build and all 10 table scenarios passed, including movement
  across the gap, hover and edge dragging.

## Table controls (2026-12-30)

- Completed task 19. Added Table to both insertion menus, row and column
  actions, edge resizing and drag reordering. The editor's table settings
  enable headers, cell colors, merging and splitting. Added
  `Alt+Shift+F10` to reach the handles from the current cell.
- Compared Taiga and BlockNote Mantine 0.58.0 in Chrome at 1200 × 900.
  Both inserted a two-row, three-column table with the caret in the first
  cell. Checked menu order, adding a row and column, undo, merging,
  splitting and row drag. The resulting cells and selection matched.
  Taiga returned focus to the editor after merging. Mantine left focus
  outside it. The column handle center sat 3 px below the table's top
  edge in Taiga and on the edge in Mantine. Checked menu colors and
  keyboard focus in both themes.
- Passed Angular no-emit compilation, the production build and all 89
  Chrome scenarios. The nine table tests cover keyboard access, Russian
  labels, schema and extension restrictions, drag cancellation, resizing,
  read-only mode and editor replacement. RTL and touch interactions
  remain unverified.

## Block type checkmark (2026-12-29)

- Reserved space for the checkmark in every row. In Chrome, Paragraph,
  Toggle Heading 2 and Check List kept the same row width and right inset
  within each menu. Taiga measured 169 px and 7 px, Mantine 0.58.0 measured
  173 px and 12 px. The build and both focused selector tests passed.
- Added a trailing checkmark to the selected block type. In Chrome, both
  Taiga and BlockNote Mantine 0.58.0 moved the checkmark from Paragraph
  to Heading 2 and preserved the selected text. Taiga returned focus to
  the editor and Mantine returned it to the selector.
- The library build and all 13 Chrome formatting toolbar tests passed.
  Keyboard navigation kept the checkmark on Heading 2 while Paragraph
  had focus.

## Release 0.1.7 (2026-12-29)

- Rebuilt the local tarball with the block type checkmark, file panel,
  attachment actions and dropdown placement changes reviewed against
  BlockNote Mantine 0.58.0. The production build and Angular no-emit
  compilation passed.
- All 80 Chrome scenarios passed with a 60-second timeout after reserving
  space for the checkmark. On an earlier run the image editing and undo
  test exceeded the 30-second timeout during reload.
- The final archive passed package checks, SSR and hydration in Chrome and
  the README quick start in Chromium, WebKit and Firefox. Firefox crashed
  before loading the page and passed with the content sandbox disabled
  for that test process. Both clean consumers used Angular 22.3.2 and
  Taiga UI 5.35.0.

## Dropdown placement (2026-12-29)

- Raised the shared slash and add menu cap to 600 px. At 1200 × 900
  Chrome showed 11 full Taiga commands instead of seven. BlockNote Mantine
  0.58.0 also reached 600 px. Filtering to Bullet List reduced both menus
  to one row and preserved focus. All 31 slash and side menu tests passed,
  including keyboard scrolling at 390 × 520.
- Enabled automatic placement for formatting menus, toolbar forms and the
  file panel. Raised the block selector height limit to 480 px.
- Compared Chrome at 900 × 720 with BlockNote Mantine 0.58.0. Both showed
  all block types below the toolbar and the complete Embed tab above audio
  near the bottom. Taiga's visible heights increased from 132 to 428 px
  and from 83 to 141 px respectively. Checked scrolling, keyboard focus
  and Escape at 600 × 340 for the selector. Physical mobile keyboards and
  edge placement of other toolbar forms were not compared.
- The library build and all 79 Chrome scenarios passed.

## Attachment actions (2026-12-29)

- Completed task 18c. The [attachment toolbar](../docs/file-uploads.md#manage-an-attachment)
  edits captions and names, replaces and deletes blocks, and opens stored
  or resolved URLs in a new tab. Download works in read-only mode.
- Compared BlockNote Mantine 0.58.0 and Taiga UI in Chrome. Checked action
  order for files, images, audio and video, live edits, image alt text,
  focus, deletion and undo. Verified direct and resolved downloads after
  reload in both editing modes. Taiga hides Download for a blank URL,
  opens tabs with `noopener` and shows a localized error on rejection.
  Retrying opened the resolved file.
- Passed Angular no-emit compilation, production builds and all 77 Chrome
  scenarios. Checked keyboard navigation, Russian labels, a URL-only block,
  a disabled file panel, multiple selection and a return to editable mode.
  The packed package passed SSR and hydration in a clean Chrome consumer.
  Angular reported the existing CommonJS warning for Core's
  `react-fast-compare` dependency.

## Attachment toolbar review (2026-12-29)

- Compared BlockNote Mantine 0.58.0 and the packed Taiga UI integration
  in Chromium. Checked files, images, video, audio, a URL-only file schema,
  empty URLs and multiple selection. Taiga offers Replace for attachments
  in editable documents. [Task 18c](DEVELOPMENT_PLAN.md#4-extended-editor-ui)
  covered the remaining actions.
- After reload, Mantine Download opened direct and resolved text files in
  both editing modes. A rejected resolver raised an unhandled error and
  opened no tab. In Taiga, the test application opened the same files using
  the stored URL or the resolver. Selecting the filename alone did not open
  it or invoke the resolver.
- Verified live caption and name changes, image alt text, focus after Enter,
  deletion and undo in Mantine.

## File panel and media insertion (2026-12-28)

- Added Image, Video, Audio and File to both insertion menus. The panel
  supports URL embeds, uploads, retry and replacement of a selected file.
  Pending results are discarded after deletion or editor replacement.
- Compared image insertion with BlockNote Mantine 0.58.0 in Chromium in
  both themes. Checked tab order, initial focus, the 10 px gap, URL
  submission, failed upload and retry, replacement and Escape. Taiga
  anchors Replace to the block and uses its own theme tokens.
- Passed Angular compilation, production builds and 65 Chromium scenarios.
  The packed quick start passed in Chromium, Firefox and WebKit. SSR and
  hydration passed in Chromium. The [upload guide](../docs/file-uploads.md)
  ran in a clean consumer. Verified rejection of an oversized file, retry,
  draft restoration and opening the saved attachment after reload.

## Editor integration guides (2026-12-28)

- Added examples for menu configuration, editor events, and browser drafts.
  Separated available controls from planned features in the UI scope.
- Built four examples from the Markdown snippets with the README quick start.
  Verified localized commands, schema restrictions, code languages, side menu
  configuration, selection, focus, read-only mode, and draft restoration in
  Chrome. The library build and npm pack dry run included all four guides.

## 0.1.6 (2026-12-28)

- Prepared `@r-zubkov/ngx-blocknote-taiga-ui` `0.1.6` for adapter `^0.3.0`.
  The release adds Quote, Code Block, and Divider to both insertion menus
  and updates side menu positioning and toggle colors.
- Compared the candidate with BlockNote Mantine `0.58.0` in Chromium.
  Keyboard and pointer insertion produced the same blocks, language choices
  and caret placement. Both side menu buttons were centered 15 px below the
  top of a multiline code block. Adding a child to an empty toggle restored
  editor focus in both editors. Taiga supplies the toggle and hover colors.
- Passed production builds, Angular no-emit compilation, Actionlint and
  all 57 Chromium scenarios. The packed README Quick Start passed in Chromium,
  Firefox and WebKit. Firefox on Windows used `MOZ_DISABLE_CONTENT_SANDBOX=1`.
  The identical tarball passed SSR, hydration and editing in Chromium.
  Both clean consumers resolved Angular and CDK `22.3.2`, Taiga UI `5.35.0`,
  adapter `0.3.0` and Core `0.58.0`. Angular reported the existing CommonJS
  warning for Core's `react-fast-compare` dependency.

## Toggle control colors (2026-12-28)

- Mapped the four Core toggle properties to Taiga tokens. Compared toggle
  lists and headings in both themes against the BlockNote 0.58.0 theme in
  Chrome. Verified hover, keyboard expansion and caret placement after
  adding a child. All 11 slash menu scenarios passed.

## Side menu positioning (2026-12-28)

- Shared the hovered block across positioning, add and color controls.
  Corrected the menu position for code, headings 4–6, dividers, tables,
  files and media. Both button centers matched Mantine 0.58.0 within half
  a pixel across 24 block variants in Chrome.
- Verified URL and heading changes under the pointer. All 56 browser
  scenarios and Angular no-emit compilation passed.

## Quote, code block, and divider (2026-12-28)
- Added the three schema-aware commands to `/` and `+`. The menus reuse
  Core's localized items, aliases, and insertion callbacks.
- Compared both themes in Chromium with default BlockNote Mantine `0.58.0`.
  Checked Russian labels, keyboard and pointer insertion, quote conversion
  with selected text, multiline code, and the JavaScript and TypeScript
  selector. Typing after a divider continued at the end of the next editable
  block or in a new paragraph at the end of the document.
  The quote rule, divider thickness, and code block styling matched.
  Taiga supplies the muted quote text and rule colors.
- Passed both production builds, Angular no-emit compilation, and all 54
  Chromium scenarios, including the paragraph-only schema.
- The packed README Quick Start passed in Chromium, Firefox, and WebKit
  with adapter `0.3.0` and Core `0.58.0`. The Windows Firefox run used
  `MOZ_DISABLE_CONTENT_SANDBOX=1`. Chromium also verified all three commands
  in the packed app in both themes with the default code block configuration.

## Adapter 0.3.0 (2026-12-28)

- Updated the adapter peer range to `^0.3.0`. The workspace and both clean
  npm consumers resolved adapter `0.3.0` and BlockNote Core `0.58.0`.
  The new reactive getter overloads of `toBlockNoteSignal()` preserve the
  fixed-store overload used by the editor-scoped subscriptions.
  [Adapter changelog](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/CHANGELOG.md)
- Passed both production builds, Angular no-emit compilation, and all 49
  Chromium scenarios, including editor replacement and portal cleanup.
  The packed README Quick Start passed in Chromium, WebKit, and Firefox.
  Firefox crashed opening a tab on Windows and passed on retry with
  `MOZ_DISABLE_CONTENT_SANDBOX=1`. The packed SSR consumer passed hydration
  and editing in Chromium.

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

## Dependency and workspace checks (2026-12-20 to 2026-12-22)

- Moved the browser fixture into the pnpm workspace. The root adapter peer
  range and shared lockfile now govern both projects. Verified that the
  library, adapter, and clean consumer resolve the same Core module.
- Updated the adapter from `0.1.11` through `0.1.12` to `0.2.0` with Core
  `0.58.0`. The latter two releases declare Angular `^22.0.0` and share
  the same public types. The packed Quick Start passed in Chromium, Firefox,
  and WebKit on Angular `22.0.0` and `22.3.2`, plus `22.3.4` with adapter
  `0.1.12`. Packed SSR and hydration passed on Angular `22.3.2`.
  [Adapter release](https://github.com/r-zubkov/ngx-blocknote/releases/tag/v0.2.0)
- Set the Taiga UI minimum to `5.33.0` for the precompiled theme CSS used
  in the README. The same tarball passed the Quick Start in all three
  browsers with Angular `22.0.0` and Taiga UI `5.33.0`, then with Angular
  `22.3.2` and Taiga UI `5.37.0`. npm resolved CDK `22.3.4` in both cases.
  Routine checks use Angular and CDK `22.3.2` with Taiga UI `5.35.0`.
  [Taiga UI 5.33.0](https://github.com/taiga-family/taiga-ui/releases/tag/v5.33.0)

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

## 0.1.3 (2026-12-16)

- Prepared `r-zubkov-ngx-blocknote-taiga-ui-0.1.3.tgz` locally with
  `@r-zubkov/ngx-blocknote` `^0.1.10` as the supported adapter range.
- Passed both frozen-lockfile installs, both production builds, the Angular
  no-emit check, Actionlint, all 35 Chromium scenarios, and the packed SSR and
  hydration check. The packed README quick start passed in Chromium, Firefox,
  and WebKit on Angular `22.0.0` and `22.3.2`. The Windows Firefox runs used
  `MOZ_DISABLE_CONTENT_SANDBOX=1`. The fixture dev server required manual
  shutdown after the Chromium scenarios finished.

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
