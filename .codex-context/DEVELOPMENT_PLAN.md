# Development plan

The [UI scope](../docs/ui-scope.md) defines the surfaces. The tasks below each
have an observable completion condition. The development log records the
results as tasks land.

## API documentation

When adding or changing a feature, check whether a consumer could miss a
required setup step, a dependency between controls, or an application-owned
callback. Explain those cases in [the usage guide](../docs/usage.md). For
multi-step integrations, link to a focused example in `docs/` that shows how
to verify the result. Skip walkthroughs for self-explanatory controls.

For file uploads, use `docs/file-uploads.md` to demonstrate `uploadFile(file, blockId)`,
server-side validation and storage, and the persistent URL returned to the editor.
Save the updated document and verify that the attachment opens after reloading it.

## 1. Working integration

| Task                                      | Depends on | Done when                                                                                                                                                                                                                                                           |
| ----------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01. Set up the root Angular library       | —          | The pnpm-managed root package builds a partially compiled Angular library. The baseline pins, TypeScript settings, and initial checks are recorded.                                                                                                                  |
| 02. Verify the upstream editor integration | 01        | A separate zoneless Angular 22 consumer with Taiga UI 5 and `<tui-root>` imports the published adapter, loads BlockNote CSS, and edits a document.                                                                                                                    |
| 03. Prototype floating placement          | 02         | Caret, block, and text-selection rectangles place a Taiga-styled popup in a scrolling editor and inside a Taiga dialog. Verify viewport flipping, clipping, horizontal and vertical scroll, and stale anchors. Record the chosen positioning API and portal target. |
| 04. Bind UI to one editor                 | 02         | A projected UI component resolves the active editor. Store subscriptions, trigger registrations, listeners, and portals are disposed on editor swap and destroy. A browser fixture can replace an editor and render two independently.                              |

## 2. Slash and block insertion

| Task                             | Depends on | Done when                                                                                                                                                                                                                                                                                                     |
| -------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 05. Render the slash menu        | 03, 04     | Typed `/` opens the menu at the caret. The extension query filters schema-supported commands by title and aliases. Groups and the empty state render in the current locale.                                                                                                                                   |
| [05a. Align the slash menu with BlockNote](#slash-menu-parity) | 05 | The trigger predicate, popup anchor, item order, and unmatched-query dismissal follow the BlockNote reference. Browser tests cover the corrected behavior. |
| 06. Execute and dismiss commands | 05a        | Arrows change the active option. Enter or pointer picks exactly one command, clears the trigger and query, and restores typing. Escape closes while preserving the text and editor focus. IME input continues to work, and the active option is exposed to assistive technology while the editor keeps focus. |
| 07. Open the menu with `+`       | 06         | The side menu follows the hovered block. Its button opens the same command menu in an empty block or in a paragraph inserted after a non-empty block. Test both branches, cross-block hover, and dismissal.                                                                                                   |
| [07a. Offer quote, code block, and divider](#quote-code-block-and-divider) | 06, 07 | Both `/` and `+` offer the three localized commands when the active schema supports them. Browser checks cover insertion, caret placement, and block appearance against the default BlockNote UI. |

### Slash menu parity

Task 05a follows up on task 05. The
[slash menu reference](UI_IMPLEMENTATION.md#slash-menu) records the reused APIs
and upstream behavior. The browser checks cover the following cases.

- **Trigger registration.** Typing `/` in an inline block opens the menu.
  In a table cell it inserts the literal slash.
- **Popup anchor.** The menu stays at the trigger while filtering, follows
  scrolling and hides when clipped. The Taiga dropdown fits within the
  viewport and appears above the dialog overlay.
- **Item order and grouping.** A group label that recurs after another label
  starts a new group at that position in the filtered list.
- **Unmatched queries.** The localized empty state appears before dismissal.
  Once the query is more than three characters longer than the last matching
  query, the menu closes and preserves the query text and editor focus.

See the [slash-menu browser spec](../tests/browser/specs/slash-menu.spec.ts),
[development log](DEVELOPMENT_LOG.md), and
[architecture notes](ARCHITECTURE.md#taiga-ui-implementation-notes).

### Quote, code block, and divider

Task 07a uses the [default BlockNote 0.58.0 commands](UI_IMPLEMENTATION.md#slash-menu)
and the existing `/` and `+` menu. Check keyboard and pointer insertion,
localized labels and alias filtering, and omission of unsupported commands
with a restricted schema.

- **Quote.** Compare the inline-start rule and muted text in light and dark
  themes. Verify that typing continues inside the quote and that conversion
  from the formatting toolbar preserves selected text.
- **Code block.** Check that the caret enters the block and that multiline code
  can be edited. Compare the rendered block and language selection when the
  editor configures supported languages.
- **Divider.** Compare the horizontal rule in both themes and verify that the
  caret moves to editable content after the divider, including at the end of
  the document.

## 3. First stable release

| Task                                      | Depends on | Done when                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 08. Format a selection                    | 03, 04     | The floating toolbar follows the selection. Supported inline controls for bold, italic, underline, strike, and code reflect existing styles and preserve the selection when used by mouse or keyboard.                                                                                                          |
| 09. Change block type                     | 08         | A Taiga dropdown shows the current type and schema-supported alternatives. Changing type updates the intended block or selection.                                                                                                                                                                               |
| 10. Create links                          | 08         | A Taiga form creates a link from selected text using BlockNote's public APIs. Confirm and cancel preserve the intended range, and URL handling follows BlockNote's supported protocols.                                                                                                                         |
| 11. Manage existing links                 | 10         | Hovering an existing link or moving the caret into it opens a toolbar anchored to that link with edit, open, and remove actions. The pointer can move from the link into the toolbar. Keyboard users can reach the same controls. Dismissal and editor swaps clear stale link targets. |
| 12. Verify shared editor behavior         | 07, 09, 11 | Browser scenarios cover read-only transitions, custom schemas and missing extensions, two editors, instance replacement, focus handoffs, scroll and dialog placement, and light and dark themes.                                                                                                                |
| 13. Verify server rendering and hydration | 12         | A server-rendered Angular consumer imports the package and hydrates the editor shell without browser global errors or duplicate DOM. Menus open normally after hydration.                                                                                                                                       |
| 14. Document and pack the stable release  | 13         | A runnable README example and `docs/usage.md` cover Taiga setup, the UI component, customization available in this version, and supported peers. A clean Angular app installs the tarball and runs the public quick start plus browser smoke checks. The changelog and declared peer ranges match the artifact. |

## 4. Extended editor UI

| Task                                                  | Depends on | Done when                                                                                                                                                                                                                           |
| ----------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15. Add block actions                                 | 07         | A handle button exposes a Taiga menu for the targeted block. The side menu stays anchored while open, with keyboard-accessible move and delete actions.                                                                             |
| 16. Add block dragging                                | 15         | Dragging uses the public side-menu extension callbacks and reorders the correct blocks. Drag cancellation releases the side menu and its state.                                                                                     |
| 17. Complete formatting actions                       | 09, 11     | Add inline colors, alignment, indentation, and other supported controls from the UI scope. Selection and schema govern availability.                                                                                                |
| 17a. Add block colors to the handle menu               | 15, BlockNote 0.58 migration | The Colors submenu applies or resets the text and background colors on the block that opened the menu. It shows the current values and offers only groups supported by the block schema. Verify pointer and keyboard interaction and compare both themes with the default BlockNote menu. |
| 18. Add the file panel                                | 03, 06     | An editable media block supports embed and configured uploads. Errors can be retried, results apply to the intended block, and stale completions after deletion or editor swap are ignored. Media slash items open a working panel. |
| 19. Add table handles                                 | 03, 06     | A table can be inserted and its row and column actions can be exercised by pointer and keyboard. Cover drag, add and remove, and supported cell merge and split operations.                                                         |
| 20. Add emoji                                         | 06         | The `:` trigger and emoji slash command open a localized picker. A pointer and keyboard can pick an emoji and resume editing.                                                                                                       |
| 21. Add touch formatting                              | 08         | Formatting remains reachable while the software keyboard is open. Verify viewport and selection behavior on iOS Safari and Android Chrome.                                                                                          |
| 22. Review extension options and stable release scope | 14–21      | Confirm public configuration for consumers, the supported matrix, and release criteria. Decide whether comments, attribution, and custom mention providers warrant separate milestones.                                             |

## Verification

- **Per feature.** Test command filtering and state transitions where they can
  fail independently of the DOM. Use browser tests for caret and selection,
  focus, event ordering, portals, drag behavior, and editor lifecycle.
- **Before a release candidate.** Run formatting, lint, type-check, tests, and
  production Angular library build. Exercise the main flows in Chromium and
  smoke-test the packed consumer in Chromium, Firefox, and WebKit. Validate
  package-root imports, peer installation, SSR and hydration, and the published
  README sample against the tarball.
- **Before claiming a support range.** Run consumer checks at the advertised
  boundaries. Record the versions and results in the development log. Verify the
  registry install when publication is complete.

The test layout and package checks follow the reference project's separation of
library logic, real-browser fixtures, and a clean packed consumer.
[ngx-blocknote tests](https://github.com/r-zubkov/ngx-blocknote/tree/v0.1.9/tests)
