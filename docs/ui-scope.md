# Editor UI scope

Version `0.1.6` covers typing `/` or clicking the block's `+` to open a
command menu, moving, deleting, and coloring blocks from the block menu, and
dragging blocks to reorder them. The formatting toolbar supports inline
styles and colors, block type changes, alignment, nesting, and link creation.
The link toolbar supports editing existing links. Additional surfaces follow
in the order recorded in the
[development plan](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/blob/main/.codex-context/DEVELOPMENT_PLAN.md).

| Surface                       | User behavior                                                                                                                                                                     | BlockNote 0.58.0 contract and Taiga UI candidates                                                                                                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slash menu                    | Type `/`, filter by the following text, and choose a command with the keyboard or pointer. Show groups, a visible active option, and an empty state. Escape preserves typed text. | `SuggestionMenu`, `getDefaultSlashMenuItems()`, and `filterSuggestionItems()`. Use a themed Taiga list surface with editor-owned focus and verify the behavior before adopting `TuiDataList` for it. |
| Block side menu               | Show `+` alongside the hovered block. Reuse an empty inline block or insert a paragraph after a non-empty block, place the caret there, and open the same slash menu.             | `SideMenuExtension` supplies the hovered block ID and anchor. Register the real side menu element via `setMenuElement()`. Use a Taiga icon button.                                                      |
| Formatting toolbar            | Show the toolbar near a text selection. Start with block type, common inline styles, and creating a link. Show the applicable active and disabled states.                         | `FormattingToolbarExtension.store` provides visibility. Use the editor selection and style APIs, Taiga buttons, hints, and a dropdown for block type.                                                |
| Link toolbar                  | Open, change, or remove an existing link using a hover or caret interaction with a keyboard path.                                                                                 | `LinkToolbarExtension` resolves the link and exposes edit and delete commands. Use Taiga buttons and text fields.                                                                                    |
| Block actions and drag handle | Open a block-specific menu for actions such as moving or deleting a block. Drag to reorder and offer keyboard-accessible move actions. The Colors submenu applies or resets text and background colors on the target block. | Use the public editor commands and `SideMenuExtension` freeze, unfreeze, and drag methods. A Taiga dropdown can attach to the drag-handle button. Use `updateBlock()` with the color properties supported by the block schema. |
| Formatting extensions         | Add text and background colors, alignment, nesting and unnesting, and relevant controls for file blocks.                                                                          | Gate each action using the active editor's schema and selection. Use Taiga dropdowns and buttons.                                                                                                    |
| File panel                    | Upload when configured or embed a URL. Edit an existing attachment and show progress, failure, and retry states.                                                                  | `FilePanelExtension` identifies the block. The app supplies `editor.uploadFile`. Use Taiga text fields and file input components.                                                                    |
| Table handles                 | Add, remove, or reorder rows and columns. Support applicable cell actions such as merge and split.                                                                                | `TableHandlesExtension` provides anchors, cell state, and commands. Taiga buttons and menus render available actions.                                                                                |
| Emoji picker                  | Open the picker with `:` or the slash command, search, then insert an emoji with a pointer or keyboard.                                                                           | Register the trigger with `SuggestionMenu`. Choose data and grid rendering separately. Expose a customization point for other suggestion triggers if needed.                                         |
| Touch formatting              | Make formatting controls reachable with a software keyboard and preserve the selection during interaction.                                                                        | Test the visual viewport and selection behavior on supported touch devices before offering a mobile toolbar.                                                                                         |
| Comments and attribution      | Provide review UI for apps that use the corresponding extensions.                                                                                                                 | Consider as a separate milestone once collaboration requirements are defined.                                                                                                                        |

[Public extension exports](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/index.ts) ·
[Default BlockNote UI](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/BlockNoteDefaultUI.tsx) ·
[BlockNote's `+` behavior](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/AddBlockButton.tsx) ·
[Taiga UI DataList](https://taiga-ui.dev/components/data-list/)

Taiga DataList can move DOM focus among its items. The slash menu needs the
editor to retain focus for query typing, so test the focus model early. Taiga
button and list styling can also be used with an editor-controlled active option.
[Taiga UI 5.35.0 DataList source](https://github.com/taiga-family/taiga-ui/blob/v5.35.0/projects/core/components/data-list/data-list.component.ts)

## Slash commands

Use the core's localized, schema-aware commands and choose the initially offered
items by their stable keys. Offer paragraphs, headings, quotes, lists, checklists,
code blocks, and dividers when the schema supports them. Enable media and emoji commands when their
companion UI works end to end. Table insertion can be verified independently
from table handles and added when its supported editing behavior is documented.
[Default slash commands](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/SuggestionMenu/getDefaultSlashMenuItems.ts)

For `/` and `+`, use one command path for keyboard and pointer selection.
Keep query input in the editor and announce the active option with
`aria-activedescendant` where supported by the editor's popup semantics. Respect
IME composition and restore typing after execution
or dismissal. Clicking toolbar buttons should preserve the editor selection.
For a form such as the link editor, move focus deliberately and restore it
when the form closes.
[WAI-ARIA Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) ·
[WAI-ARIA Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)
