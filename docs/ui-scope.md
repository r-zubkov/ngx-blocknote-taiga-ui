# Editor UI scope

## Available in the current branch

See the [usage guide](usage.md) for setup and keyboard shortcuts.

| Surface | Behavior |
| --- | --- |
| Slash menu | Type `/` in an inline block to search localized commands by title or alias. Escape preserves the query. A slash in a table cell stays literal. |
| Block side menu | The `+` button opens the same commands in an empty block or in a new paragraph after a non-empty block. |
| Block actions | Drag the handle to reorder blocks. Open its menu to move, delete, or change the text or background color of the targeted block. |
| Formatting toolbar | Change the block type, inline styles, colors, alignment, nesting, or create a link. The available controls depend on the schema and selection. |
| [Attachment actions](file-uploads.md#manage-an-attachment) | Edit the caption, replace, rename, delete, or download a selected attachment. For images, edit alternative text. Download also works in read-only mode. |
| Link toolbar | Hover a link or place the caret in it to edit, open, or remove it. |
| [File panel](file-uploads.md) | Embed a URL, upload with the application's callback, retry after an error, or replace a selected attachment. |

## Slash commands

The `/` and `+` menus offer paragraphs, headings, quotes, lists, checklists,
code blocks, dividers, images, videos, audio, and files when the
[schema](editor-configuration.md) supports them. The default BlockNote schema
also supports existing tables and cell alignment. Table insertion is planned.

## Planned controls

See the [development plan](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/blob/main/.codex-context/DEVELOPMENT_PLAN.md)
for acceptance criteria.

| Surface | Planned behavior |
| --- | --- |
| Table controls | Insert a table, add, remove, or reorder rows and columns, and merge or split supported cells. |
| Emoji picker | Open with `:` or a slash command, search, then insert an emoji by pointer or keyboard. |
| Touch formatting | Keep controls reachable with the software keyboard open and preserve the selection. |

Comments and attribution are under consideration for a separate milestone.
