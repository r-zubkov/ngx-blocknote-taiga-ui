# Development plan

The [UI scope](../docs/ui-scope.md) defines the surfaces. The tasks below each
have an observable completion condition. The development log records the
results as tasks land.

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

### Slash menu parity

Task 05a follows up on the renderer completed in task 05. Keep using the
BlockNote suggestion extension, default command callbacks and filter within the
prerelease command scope. Use the
[slash menu reference](UI_IMPLEMENTATION.md#slash-menu) for the expected
behavior and upstream sources.

- **Trigger registration.** Today the renderer registers only the trigger.
  Add BlockNote's `shouldOpen` predicate for `tableContent`. Verify that typing
  `/` opens the menu in an inline block and leaves it closed in a table cell
  while inserting the literal slash.
- **Popup anchor.** Today the renderer follows the live caret with a
  per-frame DOM measurement. Connect the extension's `referencePos` to the
  Taiga popup layer. Verify that the menu stays anchored to the trigger while
  filtering, tracks the trigger on scroll, and hides when the trigger is clipped.
  Check viewport edges and a Taiga dialog before removing the caret measurement.
- **Item order and grouping.** Today the renderer merges all items with the
  same group label. Preserve the order returned by the filter, with labels
  marking consecutive groups. Verify the order when a group label recurs
  after a different group.
- **Unmatched queries.** Today the localized empty state stays visible as
  the unmatched query grows. Follow BlockNote's dismissal rule when the query
  becomes more than three characters longer than the last matching query.
  Verify that the empty state first appears and that dismissal preserves the
  query text and editor focus.

Update the [slash-menu browser spec](../tests/browser/specs/slash-menu.spec.ts)
to cover these cases, including replacing its current moving-caret assertion.
Record the browser results in the [development log](DEVELOPMENT_LOG.md) and any
Taiga-specific differences in the
[architecture notes](ARCHITECTURE.md#taiga-ui-implementation-notes).

## 3. First prerelease

| Task                                      | Depends on | Done when                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 08. Format a selection                    | 03, 04     | The floating toolbar follows the selection. Supported inline controls for bold, italic, underline, strike, and code reflect existing styles and preserve the selection when used by mouse or keyboard.                                                                                                          |
| 09. Change block type                     | 08         | A Taiga dropdown shows the current type and schema-supported alternatives. Changing type updates the intended block or selection.                                                                                                                                                                               |
| 10. Create links                          | 08         | A Taiga form creates a link from selected text using BlockNote's public APIs. Confirm and cancel preserve the intended range, and URL handling follows BlockNote's supported protocols.                                                                                                                         |
| 11. Manage existing links                 | 10         | Hover and caret interactions expose open, edit, and remove. Keyboard actions reach the same controls. Dismissal and editor swaps clear stale link targets.                                                                                                                                                      |
| 12. Verify shared editor behavior         | 07, 09, 11 | Browser scenarios cover read-only transitions, custom schemas and missing extensions, two editors, instance replacement, focus handoffs, scroll and dialog placement, and light and dark themes.                                                                                                                |
| 13. Verify server rendering and hydration | 12         | A server-rendered Angular consumer imports the package and hydrates the editor shell without browser global errors or duplicate DOM. Menus open normally after hydration.                                                                                                                                       |
| 14. Document and pack the prerelease      | 13         | A runnable README example and `docs/usage.md` cover Taiga setup, the UI component, customization available in this version, and supported peers. A clean Angular app installs the tarball and runs the public quick start plus browser smoke checks. The changelog and declared peer ranges match the artifact. |

## 4. Extended editor UI

| Task                                                  | Depends on | Done when                                                                                                                                                                                                                           |
| ----------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15. Add block actions                                 | 07         | A handle button exposes a Taiga menu for the targeted block. The side menu stays anchored while open, with keyboard-accessible move and delete actions.                                                                             |
| 16. Add block dragging                                | 15         | Dragging uses the public side-menu extension callbacks and reorders the correct blocks. Drag cancellation releases the side menu and its state.                                                                                     |
| 17. Complete formatting actions                       | 09, 11     | Add colors, alignment, indentation, and other supported controls from the UI scope. Selection and schema govern availability.                                                                                                       |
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
[ngx-blocknote tests](https://github.com/r-zubkov/ngx-blocknote/tree/v0.1.6/tests)
