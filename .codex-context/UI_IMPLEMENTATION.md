# BlockNote UI behavior and implementation reference

Use this reference when building BlockNote controls in Angular with any UI
library. For each supported surface, preserve the editor operations,
interaction sequence, focus, selection, and dismissal. Use Angular's state
and lifecycle APIs and the chosen UI library's controls and overlays to
achieve those outcomes. The source baseline is
[BlockNote v0.58.0](https://github.com/TypeCellOS/BlockNote/releases/tag/v0.58.0).

## Before implementing or releasing a surface

1. Start at `BlockNoteDefaultUI` and follow the feature through its controller,
   the component that assembles the default controls, the renderer, and the
   editor extension. When changing a single control, read its parent surface
   to see when and where the control appears. Review the upstream tests for
   the affected entry points, focus and selection, dismissal, and document
   changes. Compare UI variants or a vanilla example when the shared behavior
   is unclear.
   [Default UI](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/BlockNoteDefaultUI.tsx) ·
   [Upstream browser tests](https://github.com/TypeCellOS/BlockNote/tree/v0.58.0/tests/src/end-to-end)
2. Before editing, establish the expected visible elements and interaction
   sequence. Use the supported tag as the default. Apply explicit user
   requirements and documented project differences where they specify a
   different outcome. Check control availability, labels,
   grouping, visible and keyboard order, and popup placement for the
   affected state. Keep localized labels visible wherever BlockNote shows
   text. Preserve the order of editor operations, focus, selection, and
   dismissal. Add visible controls only when the reference has them or the
   user requests them.
3. Update this guide when the review reveals missing or incorrect shared
   behavior, public BlockNote API guidance, or reusable verification scenarios.
   Cite the relevant upstream source at the supported version.
   Import public functions, commands, stores, and data from `@blocknote/core`
   and its exported entry points where available. Confirm each API in the
   installed declarations.
   [Core extension exports](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/index.ts)
4. Keep project-specific feature availability, component choices, event
   wiring, and deviations in the implementing project's documentation.
   Record the expected behavior, reason, and a browser case for each
   deviation. Disclose new user-visible differences when reporting the work.
   Raise missing public editor contracts upstream.
5. Before calling a change complete, compare the affected rendered state
   with the reference in a browser. Use the same trigger, editor state, and
   viewport constraints where relevant. Check an upstream example or
   screenshot when available. Run applicable browser scenarios with the
   supported BlockNote version and schema. Check the resulting document,
   caret or selection, focus target, and dismissal for the changed
   interactions. Use expectations grounded in the reference or a documented
   requirement. For regressions, add or update a focused assertion that
   would catch the reported difference. For example, assert the positions
   of `+` and the handle separately from their Tab order. Record the
   results, reference used, and any unverified behavior in the project's
   development log. Revisit affected entries after a BlockNote update.

## Choosing the upstream source

Mantine, shadcn, and Ariakit provide component maps to the shared
`BlockNoteViewRaw`. Trace editor behavior through the shared controllers
and their tests. Compare renderers to see how they achieve the same focus
and selection behavior through different components. For example, the
shadcn suggestion item shows how a row preserves editor focus on pointer
interaction and scrolls the active option into view. For `+`, trace the
editor calls in the vanilla example and menu-element registration and
scrolling in the shared controller.
[Mantine view](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/mantine/src/BlockNoteView.tsx) ·
[shadcn view](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/shadcn/src/BlockNoteView.tsx) ·
[Ariakit view](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/ariakit/src/BlockNoteView.tsx) ·
[shadcn suggestion item](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/shadcn/src/suggestionMenu/SuggestionMenuItem.tsx)

## Shared editor integration

- Read editor and extension state for visibility, anchors, targets, and command
  availability. Keep presentation state such as the active option or form draft
  in the UI. Honor the editor's schema, extensions, dictionary, and editability.
- For a fixed formatting control, start with a native button. Update its
  `aria-pressed` state from `getActiveStyles()` on `(selectionChange)` and
  `(contentChange)`. Cancel the button's `mousedown` to preserve editor
  focus during mouse interaction. Run `editor.focus()` and the style command
  from the button's `click` handler so Enter and Space use the same path.
  Verify that Tab reaches the button and activation applies the style to the
  original selection. A floating toolbar also reads the extension's
  visibility and follows the selection rectangle.
- Scope subscriptions, triggers, listeners, and overlays to one editor. Dispose
  them when the UI is removed or the editor changes. For an overlay mounted
  outside the editor subtree, pair `registerPortalElement()` with
  `unregisterPortalElement()` on that editor.
- For SSR, render the same shell on the server and on the first browser
  render. Create and mount the editor in a browser render hook. In a consumer
  of the built package, verify that hydration reuses a server-rendered node,
  mounts one editable surface, and preserves command execution and focus.
  [Angular hydration guide](https://angular.dev/guide/hydration)
- Keep focus in the editor for suggestion menus. Move focus into forms when
  they require text input, preserve the command's target selection, and restore
  focus on close. Apply the same editor operation sequence for keyboard and
  pointer selection.
  [BlockNote editor API](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/editor/BlockNoteEditor.ts) ·
  [Portal and submenu tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/portals/floatingComponentMenus.test.tsx)
- To test an application-driven change such as setting read-only mode or
  replacing the editor, apply the change through the fixture while the popup
  is open. Invoke the fixture action programmatically to bypass pointer hit
  testing and keep focus in place until the application responds. Assert the
  resulting editor state, popup visibility, and focus. Use actual pointer and
  keyboard input to verify user interaction with the popup.

## Slash menu

**Behavior.** Typed `/` opens the menu at the trigger and subsequent text
filters the items while focus stays in the editor. In a table cell, typed
`/` stays text. The menu presents items in source order and labels consecutive
groups. The first result is active when the menu opens or the query changes.
Repositioning an open popup preserves the active option. Up and Down wrap,
and Page Up and Page Down go to the ends. Outside IME composition, Enter
executes the active item or leaves the query intact when there is no match.
A pointer click executes the same command. Escape dismisses the menu and
preserves the typed text. With no matches, the menu shows a localized empty
state and has no active option. The stock wrapper also closes once an
unmatched query exceeds the last matching query's length by more than three
characters.
[Default registration](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/BlockNoteDefaultUI.tsx) ·
[Menu renderer](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/SuggestionMenu.tsx) ·
[Keyboard navigation](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/hooks/useSuggestionMenuKeyboardNavigation.ts) ·
[Keyboard handler](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/hooks/useSuggestionMenuKeyboardHandler.ts) ·
[Unmatched queries](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/hooks/useCloseSuggestionMenuNoItems.ts)

**Implementation.** Get `SuggestionMenu` through `editor.getExtension()`.
Register `/` with the stock `shouldOpen` predicate for `tableContent`. Read
`show`, `query`, `triggerCharacter`, and `referencePos` from the extension
store. The plugin recognizes text input, tracks the query range, and computes
the anchor. Use `getDefaultSlashMenuItems()` and `filterSuggestionItems()`.
If the UI ships a subset of commands, select by stable item key and preserve
the returned order.
Run `closeMenu()`, `clearQuery()`, then the item's `onItemClick()` for an
accepted command. On Escape, call `closeMenu()` alone. Core callbacks own
block insertion or replacement, including cursor placement. Core's default
command can convert an existing inline block when clearing the query leaves a
collapsed caret at the start and the command supplies no replacement content.
[Suggestion extension](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/SuggestionMenu.ts) ·
[Default commands and filtering](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/getDefaultSlashMenuItems.ts) ·
[Selection wrapper](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/SuggestionMenuWrapper.tsx)

**Toggle lists and headings.** Core renders the disclosure button and shows
the localized add button only in an open, empty, editable toggle. The default
theme supplies primary and secondary text colors, a shared hover background
and a small radius through the four `--bn-toggle-*` properties. Switch themes
with the toggle open and hover each control. Check that clicking the empty
toggle prompt creates a child, focuses the editor and places the caret there.
[Toggle frame](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/blocks/ToggleWrapper/createToggleFrame.ts) ·
[Default theme](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/theme.css)

**Quote, code block, and divider.** In 0.58.0, Core exposes these slash commands
as `quote`, `code_block`, and `divider`. The default block type selector also
offers `quote`. Reuse the slash callbacks for insertion and caret placement.
Check that typing continues inside a new quote or code block. After inserting
a divider, check that the caret moves to the next editable block, including
when Core appends a paragraph at the end of the document.
With `createCodeBlockSpec()`, Core renders a native language selector when
the editor supplies more than one supported language. Check that the selector
appears on hover or focus and that changing it updates the block's `language`
property while preserving the code.
[Code block renderer](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/blocks/Code/helpers/render/createCodeBlock.ts) ·
[Default slash commands](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/getDefaultSlashMenuItems.ts) ·
[Default block type selector](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultSelects/BlockTypeSelect.tsx)

**Popup and input.** Handle menu navigation before the editor handles the same
keystroke. The upstream controller listens in the capture phase. Keep focus
in the editor from pointer press through option selection. Expose the active
option with `aria-activedescendant` and an editor-specific ID. Anchor the
popup to `referencePos`. Keep the chosen side stable while filtering, scroll
long result lists to reveal the active item, and hide the popup when its
anchor is clipped out of view. Use the upstream positioning rules to check
behavior at viewport edges. BlockNote caps the list at 600 px and prefers
the space below the trigger when at least 300 px is available. Verify the
height cap with both `/` and `+`, then filter down to a single result.
[Suggestion popover](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/SuggestionMenuPopover.tsx) ·
[Placement rules](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/suggestionMenuMiddleware.ts)

**Command presentation.** Default core items expose an optional localized
`subtext` and a platform-formatted shortcut in `badge`. Use the item key to
associate an icon from the UI library. Keep the title as the option's
accessible name and expose the description separately when present.
[Core item type](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/DefaultSuggestionItem.ts) ·
[Default commands](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/getDefaultSlashMenuItems.ts) ·
[Mantine suggestion item](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/mantine/src/suggestionMenu/SuggestionMenuItem.tsx)

**Verification.** In an inline block, type `/` and part of a command. Check
that the menu stays anchored to the trigger and the editor keeps focus. Select
a command by keyboard and pointer and compare the resulting document and
caret. Press Escape and check that the text survives. In a table cell, verify
that typing `/` leaves the menu closed. Also cover IME, empty results,
selection announcement, scrolling, dialog placement, read-only, and editor
replacement.
[Upstream slash tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/slashmenu/slashmenu.test.tsx) ·
[Upstream placement tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/slashmenu/suggestionMenuPlacement.test.tsx)

## Block side menu and add button

**Behavior.** The side menu follows the hovered block and stays attached as the
pointer moves from that block to the controls. The default order puts `+`
first and the handle next to the block. Use the same order for Tab navigation.
Clicking `+` in an empty inline block reuses the block. For other blocks, it
inserts a paragraph immediately after the target. Both paths move the caret
to the destination and open the same slash menu without inserting a literal
slash.
[SideMenu](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/SideMenu.tsx) ·
[AddBlockButton](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/AddBlockButton.tsx) ·
[Vanilla JS example](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/examples/vanilla-js/vanilla-custom-side-menu/src/App.tsx)

**Implementation.** Read `SideMenuExtension.store` for `blockId` and
visibility. The vanilla example positions the menu from the store rectangle.
The shared controller anchors by block ID through `BlockPopover` and calls
`hideMenuIfNotFrozen()` on ancestor scroll. Register the rendered menu element
with `setMenuElement()` and clear it on teardown to reuse the extension's
pointer tracking. Use `editor.getBlock(blockId)` to read live block content
and recheck the target before dispatch. Gate the
paragraph insertion branch against the editor schema, and use
`insertBlocks()`, `setTextCursorPosition()`, and
`SuggestionMenu.openSuggestionMenu('/')`. For this programmatic open, the
suggestion extension normally uses the destination block as its reference.
If the schema has no inline paragraph, keep the button available for an
empty inline target and omit it where adding a paragraph is unavailable.
The shared controller uses `getNodeById()` and `getBlockElementForNode()`
to find the current block element. The side-menu store provides the fallback
rectangle while the element is unavailable.
Position the trailing edge of the menu next to the block. When a document
change occurs under the pointer, BlockNote probes just past that edge to
resolve the target again. The default controller positions a 30 px menu from
the top of the block container. The vertical offsets for headings 1, 2 and 3
are 39, 27 and 18.5 px. Tables and audio with a URL use 15 px. File blocks
with a URL use 4 px. A block with `implementation.meta.fileBlockAccept` and
no URL uses 12 px. Other blocks use zero, including headings 4–6, dividers
and code blocks with a padded `pre` element.
Compare button centers when the UI library uses a different button size.
Check the position again when the hovered block changes type or gains a URL.
[Side-menu extension](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SideMenu/SideMenu.ts) ·
[Side-menu controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/SideMenuController.tsx) ·
[Block anchor](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/Popovers/BlockPopover.tsx)

To resolve the hovered block's own inline content, use
`getBlockInfoFromNode(node, posBeforeNode)` and check its `hasContent` and
`contentKind` fields. On the mounted view, `domAtPos(info.contentStart, 0)`
maps the start of `block.content` to a DOM position. In the supported versions,
the returned element is the editable slot for built-in text blocks and custom
node views with `contentDOM`. Check that the element belongs to the target block
and that `posAtDOM(node, offset)` maps back to `contentStart`. Keep the block
rectangle as a fallback when an editable position is unavailable.
`nodeDOM(info.content.beforePos)` can return a wrapper around the slot.
`coordsAtPos(info.contentStart, 1)` gives a viewport caret rectangle. Use the
editable element's rendered line geometry when aligning to the CSS line box.
[Block information](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/api/getBlockInfoFromPos.ts) ·
[ProseMirror EditorView](https://prosemirror.net/docs/ref/#view.EditorView)

**Verification.** Exercise both insertion branches, pointer travel onto the
button, adjacent and nested blocks, a schema without paragraph support, scroll,
read-only, and replacement. Check the target block, caret, and document text
before and after executing or dismissing the shared slash menu.
Check the button position on a wrapped heading and pointer travel from its
first line into the gutter. When verifying the content lookup, include a nested
empty paragraph and a custom node view with an editable slot below a
non-editable label.
[Upstream side-menu tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/sidemenu/sideMenuHover.test.tsx)

### Block colors

The default drag handle menu puts Colors after Delete. Freeze the side menu
while the handle menu is open. The Colors submenu opens toward the inline end
when space permits. Show the localized Text and Background groups supported by
the target block, each starting with Auto and marking the current value.

Read the current block by the frozen ID. Use `blockHasType()` to check for
string `textColor` and `backgroundColor` props independently. Recheck the
block and the relevant prop before calling `updateBlock(id, {props})`. Auto
writes `default`. The update applies to the target block even when the editor
selection is elsewhere. Closing or disposing the handle menu releases its
freeze. Verify pointer travel into the submenu, keyboard opening and dismissal,
current value and reset, schema gating, and applied colors in both themes.

[DragHandleButton](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/DragHandleButton.tsx) ·
[DragHandleMenu](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DragHandleMenu/DragHandleMenu.tsx) ·
[BlockColorsItem](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DragHandleMenu/DefaultItems/BlockColorsItem.tsx)

## Block actions

Freeze the hovered target with `SideMenuExtension.freezeMenu()` while the
menu is open. Release it with `unfreezeMenu()` when dismissing the menu or
with `unfreezeMenu({restoreFocus: false})` when disposing the editor binding.
Use `moveBlocksUp(id)` and
`moveBlocksDown(id)` for block-specific moves. For deletion, pass the
selected blocks to `removeBlocks()` when the hovered block belongs to the
selection. Otherwise pass only the hovered block.

Verify that moving the pointer across blocks with the menu open preserves
the target. Cover deletion within and outside a multi-block selection,
nested blocks, and restoration of editor focus after using the menu.

The default grip starts a native drag with
`SideMenuExtension.blockDragStart(event, blockId)` and ends it with
`blockDragEnd()`. BlockNote chooses whether to drag the hovered block or
the selection, builds the preview, and handles the drop. The extension
keeps its hover target during the drag. End the drag on the originating
editor if the UI is disposed before the browser delivers `dragend`.
Verify the preview, block order and identity after a drop, undo, and that
Escape preserves block order and restores hover tracking.
[Drag handle](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/DragHandleButton.tsx)
[Delete item](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DragHandleMenu/DefaultItems/RemoveBlockItem.tsx)
[Browser scenarios](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/draghandle/draghandle.test.tsx)
[Move command tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/api/blockManipulation/commands/moveBlocks/moveBlocks.test.ts)

## Other surfaces

Check desktop popups with room for just a few rows above the formatting
toolbar and ample space below. The block selector should open below.
Reverse the constraint for an empty audio block near the bottom and check
that the URL field and submit button appear together above it. When neither
side fits a list, verify scrolling, keyboard navigation and Escape.
[Mantine toolbar select](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/mantine/src/toolbar/ToolbarSelect.tsx) ·
[File panel positioning](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/FilePanelController.tsx)

In the block type menu, Mantine reserves space for a checkmark at the
trailing edge of every option. Compare Paragraph and Toggle Heading 2
to verify that the menu width and the checkmark's distance from the edge
stay constant. Reopen the menu after converting a paragraph to
Heading 2 and verify that only Heading 2 has a checkmark. Moving keyboard
focus to another option should leave the checkmark on Heading 2.

Use these source paths to review the shared behavior and editor operations
for additional surfaces.

| Surface | Behavior to preserve | Upstream logic and source |
| --- | --- | --- |
| Formatting toolbar | Follow the selection. Show valid controls and reflect the active styles. Preserve the selection when applying a style. | Subscribe to `FormattingToolbarExtension.store` and use `getSelectionBoundingBox()`, `getActiveStyles()`, and `toggleStyles()`. Match the schema and inline-content checks for each control. [Desktop controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DesktopFormattingToolbarController.tsx) · [Style button](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/BasicTextStyleButton.tsx) |
| Block type selector | Place the selector first when visible, in both the layout and keyboard order. Give each option a leading type icon and label. Show the icon and label of the option matching the first selected block's type and props. Hide the selector when that block has no matching option. Apply the chosen type to all blocks in the selection. | Use `getDefaultBlockTypeItems()` for schema-supported choices in selector order and `dictionary.slash_menu` for their labels. The helper accounts for configured heading levels and toggle heading support. Register the list with the editor before focus can enter its options. Focus the editor and group the `updateBlock()` calls in one `editor.transact()`. Verify icon and label updates, single- and multi-block conversions, and single-step undo. Test Escape from both the editor after a pointer open and a focused option after a keyboard open. [Default toolbar order](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/FormattingToolbar.tsx) · [BlockTypeSelect](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultSelects/BlockTypeSelect.tsx) · [Shared choice tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/blocks/defaultBlockTypeItems.test.ts) |
| Create, edit, open, and remove links | Preserve the target selection when opening a form. Resolve a link at the caret or under the pointer. Restore focus after dismissal. | Use `ShowSelectionExtension` for the selection highlight and `LinkToolbarExtension` for target lookup and edit/delete commands. Review the shared editor link operations and URL handling used by the form. [CreateLinkButton](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/CreateLinkButton.tsx) · [Link toolbar controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/LinkToolbar/LinkToolbarController.tsx) · [Link form](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/LinkToolbar/EditLinkMenuItems.tsx) |
| Block actions and drag | Keep the handle attached to its block while the action menu is open or a drag is active. Preserve the correct target on move, delete, drop, or cancellation. | Use the public editor commands for actions and `SideMenuExtension.freezeMenu()`, `unfreezeMenu()`, `blockDragStart()`, and `blockDragEnd()`. [DragHandleButton](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/DragHandleButton.tsx) |
| Additional formatting | Gate color, alignment, nesting, and media actions on schema and selection. | Follow the editor calls and visibility checks in the upstream toolbar buttons. [Default buttons](https://github.com/TypeCellOS/BlockNote/tree/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons) |
| File panel | Open for the targeted media block, offer upload when configured, and support embedding a URL. | Use the block ID in `FilePanelExtension.store`, the editor's upload function, and block updates. The default media slash items open this same extension. [File panel controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/FilePanelController.tsx) · [File panel and tabs](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/FilePanel.tsx) |
| Table handles | Follow the row or column under interaction. Offer supported insert, remove, drag, merge, and split actions. | Reuse `TableHandlesExtension` state, anchors, and commands. Check handle and submenu placement under scroll. [Table extension](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/TableHandles/TableHandles.ts) · [Table controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/TableHandlesController.tsx) |
| Emoji picker | Open with `:` or the slash command. Filter by the typed query and insert the selected emoji while the editor keeps focus. | Reuse `SuggestionMenu`, `@blocknote/core/emoji-data`, and `insertInlineContent()`. Follow the picker for grid navigation and selection. [Picker controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/EmojiPicker/EmojiPickerController.tsx) · [Inline picker](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/EmojiPicker/InlineEmojiPicker.tsx) |
| Touch formatting | Keep controls reachable above the software keyboard and preserve the editing selection. | Use the same editor commands as the desktop toolbar. Review the mobile controller's visual viewport, portal, and focus handling on touch devices. [Mobile formatting controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/MobileFormattingToolbarController.tsx) |

### Tables

Use the default `table` suggestion in both insertion menus. Check that the
editor creates two rows of three cells and typing starts in the first cell.
The slash trigger stays inactive inside table cells.

Read `TableHandlesExtension.store` for the hovered table, cell coordinates,
and edge buttons. Freeze handles while a menu is open and unfreeze on
dismissal. Use `removeRowOrColumn()` and `addRowOrColumn()` in the order
Delete, Add above or left, Add below or right. Use the hovered index and
let Core resolve left and right in RTL. Check the resulting cell selection,
editor focus, and undo after moving the pointer over a different cell with
the menu open.

After adding a row below the first row, check that the formatting toolbar
leaves the center of the column handle clickable while the cell is selected.

The trailing edge buttons append one row or column on click. Check that
the pointer can cross the gap from the last cell to each button. The
bottom button uses `row-resize` and the inline-end button uses `col-resize`.
The [default controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/TableHandlesController.tsx)
sizes the bottom button to the full table width. In a narrow editor,
check both ends and the middle of horizontal scrolling, including the
button's clickable area and icon position while the pointer stays still.
[Mantine table styles](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/mantine/src/blocknoteStyles.css)

Core's [table extension](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/blocks/Table/TableExtension.ts)
handles column widths when the user drags a cell border. Check a narrow
editor with both automatic and explicit column widths. Once every column
has a width, drag a middle border past the available space. Compare the
rendered cell widths during the drag, after release and after undo. Check
horizontal scrolling and access to the trailing button.

When dragging an edge button, use `cropEmptyRowsOrColumns()` to limit removal to empty trailing
cells and `addRowsOrColumns()` to calculate the new rows. Preserve table
metadata. For reordering, use `rowDragStart()` or `colDragStart()` and
finish with `dragEnd()` even after a drop clears the drag state. Check
the drop indicator, cancellation, and a second drag. A handle crossing
a merged cell in its own direction cannot be dragged.

Use `editor.settings.tables` for header, color and merge controls. The
header toggles belong to the first row and column. The formatting toolbar
merges selected cells with `mergeCells()`. The cell menu calls
`splitCell({row, col})` for a cell spanning multiple rows or columns.
Verify both commands with the same content and selection, then test
read-only mode and editor replacement with an open menu.
[Handle menu](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/TableHandleMenu/TableHandleMenu.tsx) ·
[Edge buttons](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/ExtendButton/ExtendButton.tsx) ·
[Merge](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/TableCellMergeButton.tsx) ·
[Split](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/TableCellMenu/DefaultButtons/SplitButton.tsx) ·
[Browser tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/TableHandles/TableHandles.browser.test.ts)

### File panel

The default image, video, audio and file commands insert the block and open
`FilePanelExtension` for its ID. Clicking the empty block's add button opens
the same extension. The controller places the panel 10 px below the block,
flips it when needed and restores editor focus on Escape. Replace is available
for one editable block with a string URL prop. It opens the panel for that ID.
[Controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/FilePanelController.tsx) ·
[Replace](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/FileReplaceButton.tsx)

Use the editor dictionary for tab names, type-specific actions and errors.
With `uploadFile`, show Upload first and focus the file chooser. Otherwise
show Embed and focus the URL input. Submit by Enter or button and use
`filenameFromURL()` for the name. The upload chooser uses the block spec's
`implementation.meta.fileBlockAccept`. Pass the file and block ID to
`editor.uploadFile()`. A string result sets the file name and URL. The
default tab passes an object result to `updateBlock()` as a block update.
Recheck the target after awaiting the callback. Test failed uploads, retry,
deletion and editor replacement while the request is pending.
[Embed](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/DefaultTabs/EmbedTab.tsx) ·
[Upload](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/DefaultTabs/UploadTab.tsx) ·
[Image tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/images/images.test.tsx)

### Attachment toolbar

Select one block with a string `url` prop. The default toolbar puts Edit
caption, Replace, Rename, Delete and Download before alignment. Each button
checks the selected block with `blockHasType()`. Caption also requires a
string `caption` prop and Rename requires a string `name` prop. For images,
the dictionary labels Rename as Alternative text. The image renderer uses
`name` as the image's `alt` attribute. The default buttons check the schema
even when the URL is empty. Download alone remains available in read-only
mode. [Toolbar](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/FormattingToolbar.tsx) ·
[Buttons](https://github.com/TypeCellOS/BlockNote/tree/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons)

Caption and Rename focus the current value and call `updateBlock()` on each
input change. Enter closes the field and returns focus to the editor. Delete
focuses the editor and calls `removeBlocks([block.id])`. Check undo with a
renamed file and an image with a caption.

Download focuses the editor and opens a new tab. If configured, await
`editor.resolveFileUrl(block.props.url)` first. The reference normalizes the
result against the page URL and rejects JavaScript URLs. After reloading a
saved document, test direct and resolved URLs in both editing modes. Check
that a rejected resolver opens no tab. The reference leaves the rejection
unhandled. [Download](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/FileDownloadButton.tsx) ·
[URL handling](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/util/sanitizeUrl.ts)

### Alignment and nesting

The default toolbar orders alignment left, center, and right before color,
nesting, unnesting, and link creation. The first selected block determines
alignment availability and the active button. Use `blockHasType()` with the
default `textAlignment` prop contract. Apply alignment to the supported blocks
in the selection through `updateBlock()`.

For a single table, use `TableHandlesExtension.getCellSelection()` to resolve
the target cells. Normalize the cells with `mapTableCell()` and retain the
table metadata and untargeted cell props. After replacing the table content,
return the cursor to the table as the reference does.

Show nesting controls when a selected block has content. Use
`canNestBlock()` and `canUnnestBlock()` for disabled states. Focus the editor
and run `nestBlock()` or `unnestBlock()`. Verify the order and active states,
pointer and keyboard activation, disabled controls, and the resulting block
structure. Check that paragraph alignment preserves the selected text and
that a schema without alignment omits those buttons.
[Toolbar order](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/FormattingToolbar.tsx) ·
[Alignment](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/TextAlignButton.tsx) ·
[Nesting](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/NestBlockButtons.tsx)

Core positions the nested block's `::before` guide but leaves its border to
the UI stylesheet. The default UI draws a 1px border at the inline start and
excludes toggle wrappers as well as blocks transitioning between depths.
Verify that the guide appears after nesting, clears after unnesting, and
remains visible against colored blocks in both themes.
[Default editor styles](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/styles.css)

### Inline colors

The toolbar places the color button after alignment and before nesting. Show
it when an editable selection includes a block with content and the active
schema has a string-valued `textColor` or `backgroundColor` style. Show only
the palette groups supported by the schema.

Use the localized `formatting_toolbar.colors` and `color_picker` labels.
Show the text group before the background group. Each starts with the reset
option, then gray, brown, red, orange, yellow, green, blue, purple, and pink.
Use `getActiveStyles()` for the swatch and selected options. Read the swatch
colors from Core's `COLORS_DEFAULT` and `COLORS_DARK_MODE_DEFAULT`.
These exports are the sRGB equivalents of the default React UI's OKLCH
theme variables. Core's base stylesheet uses fallback colors for named inline
marks. The default Mantine view supplies theme-aware highlight variables. Apply the
active palette both to swatches and to rendered marks, including marks loaded
from an existing document. In a browser, compare their computed foreground
and background colors after switching themes with the document still mounted.

Apply the selected style with `addStyles()` or reset with `removeStyles()`.
Close the palette and return focus to the editor without changing the
selection. Verify both groups, pointer and keyboard activation, current and
reset states, and a schema that omits one or both color styles.
[Color button](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultButtons/ColorStyleButton.tsx) ·
[Palette](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/ColorPicker/ColorPicker.tsx) ·
[Themed marks](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/styles.css)

### Link creation

For creation, open a URL-only popover from the link button and keep the
formatting toolbar visible. Submit with Enter and dismiss with Escape or a
click outside. Show the control for a text selection when the schema
supports the built-in link mark. Exclude table cell range selections. Offer
`Ctrl+K` or `Cmd+K` alongside the toolbar button. Prefill an existing URL with
`getSelectedLinkUrl()`. Use `createLink(url)` without a text argument to add
the mark to the current selection and preserve inline formatting. Check that
the selection and document still match the form's target before submitting.
Read `DEFAULT_LINK_PROTOCOL` and `VALID_LINK_PROTOCOLS` from Core extensions.
Match supported schemes at the colon, default bare addresses to HTTPS, and
save the parsed absolute URL so browser navigation is independent of the host
page. Verify that the shortcut works as soon as the editor has a selection,
including before the toolbar renders. Also verify native form submission,
selection highlighting and focus restoration, and dismissal on editor
replacement.
[Upstream form submission tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/mobile/linkSubmit.test.tsx)

### Existing links

Use `LinkToolbarExtension.getLinkAtSelection()` for a collapsed selection and
`getLinkAtElement()` for a hovered link. The caret target takes priority.
Anchor to the element returned by `getLinkElementAtPos(range.from)`. With a
pointer, allow travel across the gap between the link and toolbar. The
reference delays pointer opening and closing by 250 ms and uses a safe
polygon to keep the popup open during that travel.

The toolbar shows the localized `link_toolbar.edit.text` label, followed by
the open and remove actions. The edit action opens a separate popover while
the toolbar stays visible. The form preloads the URL and link text, uses
leading link and text icons, takes focus in the URL field, and freezes the
target. Enter submits through the form's visually hidden submit control.
Call the extension's
`editLink(url, text, range.from)` and `deleteLink(range.from)` so pointer
actions apply to the designated link even when the editor caret is elsewhere.
Resolve existing relative addresses against the document base when opening
them and check the protocol before navigation. Give keyboard users access
from the caret to the same actions. Revalidate the editor, document, and
editability before saving. Close on editor replacement and read-only
transitions. Verify immediate typing after clicking Edit, pointer travel,
keyboard dismissal and removal, and read-only hover.
[Controller](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/LinkToolbar/LinkToolbarController.tsx)
· [Edit form](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/LinkToolbar/EditLinkMenuItems.tsx)
· [Read-only tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/LinkToolbar/LinkToolbarController.browser.test.tsx)
· [Form focus tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/tests/src/end-to-end/linktoolbar/linkToolbar.test.tsx)

### Selection formatting

The formatting extension exposes a boolean store. It suppresses the toolbar
during pointer selection and block dragging and for empty selections, whole
block selections, and selections spanning plain-text blocks. Refresh the
rectangle and active styles on editor selection and content changes even when
the store stays `true`. Intersect the live selection rectangle with the
visible editor area on scroll and resize.

For a basic style, check that its schema entry has the same type and a boolean
property schema, and that at least one selected block has content. Read the
pressed state from `getActiveStyles()`. Keep pointer activation from moving
focus, register external toolbar elements with BlockNote, and focus the editor
before calling `toggleStyles()` for pointer and keyboard activation.
Verify that an outside blur hides the toolbar, desktop refocus can restore it,
and entering the toolbar keeps the same target range.
[Extension](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/FormattingToolbar/FormattingToolbar.ts)
· [Browser tests](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/FormattingToolbar/FormattingToolbar.browser.test.ts)
| Comments and attribution | Availability and review actions depend on collaboration scope and registered extensions. | If these surfaces are scheduled, start with the extension gates and controllers in the [default UI](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/BlockNoteDefaultUI.tsx). |
