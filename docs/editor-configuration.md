# Configure menus and code blocks

Start with the [quick start](../README.md#quick-start). Each example below
defines a different `createEditor` function. Pick one, put it above
`@Component`, and merge its imports with the existing imports in `src/main.ts`.
Use these members in the quick start's `App` class. Inferring the editor type
from the factory keeps the signal compatible with a restricted schema.

```ts
protected readonly editor = signal<ReturnType<typeof createEditor> | null>(null);

constructor() {
  afterNextRender(() => this.editor.set(createEditor()));
}
```

## Menu language and available commands

To translate the controls, pass a dictionary to the editor. To limit the
document to specific block types, supply only those types in `blockSpecs`.

```ts
import {BlockNoteEditor, BlockNoteSchema, defaultBlockSpecs} from '@blocknote/core';
import {en} from '@blocknote/core/locales';

function createEditor() {
  return BlockNoteEditor.create({
    dictionary: en,
    schema: BlockNoteSchema.create({
      blockSpecs: {
        paragraph: defaultBlockSpecs.paragraph,
        heading: defaultBlockSpecs.heading,
      },
    }),
    initialContent: [{type: 'paragraph'}],
  });
}
```

Type `/` in the empty paragraph. The menu shows English labels for paragraphs
and headings. Quote and code block commands are absent from both `/` and `+`.
For translation alone, omit `schema`. Changing the schema also changes which
blocks the editor can load. Check existing documents before removing a type.
The Taiga component has no per-command visibility input.

## Code languages

Keep the default blocks and override just `codeBlock`. The keys in
`supportedLanguages` are the stored language identifiers. The selector shows
the corresponding names.

```ts
import {
  BlockNoteEditor, BlockNoteSchema, createCodeBlockSpec, defaultBlockSpecs,
} from '@blocknote/core';

function createEditor() {
  return BlockNoteEditor.create({
    schema: BlockNoteSchema.create({
      blockSpecs: {
        ...defaultBlockSpecs,
        codeBlock: createCodeBlockSpec({
          defaultLanguage: 'javascript',
          supportedLanguages: {
            javascript: {name: 'JavaScript'},
            typescript: {name: 'TypeScript'},
          },
        }),
      },
    }),
  });
}
```

Type `/pre` and press Enter. Hover over the code block and change JavaScript
to TypeScript. The block's `props.language` becomes `'typescript'`.

## Menu dependencies

To hide the block handle and `+` while keeping the keyboard shortcut for
insertion, set `disableExtensions` when creating the editor.

```ts
function createEditor() {
  return BlockNoteEditor.create({disableExtensions: ['sideMenu']});
}
```

If a control is missing, first check [editable mode](editor-events.md).
Then check the extension keys in `disableExtensions`.

| Disabled extension | Effect |
| --- | --- |
| `sideMenu` | Hides the block handle and `+`. Typing `/` still opens the menu. |
| `suggestionMenu` | Disables both insertion menus. The block handle can still appear. |
| `filePanel` | Hides media commands and Replace. Existing attachments still render. |
| `formattingToolbar` | Selecting text no longer opens the formatting toolbar. |
| `linkToolbar` | Hovering a link or placing the caret in it no longer opens link actions. |

With both insertion extensions enabled, `+` still needs an empty block it can
reuse or a schema that allows creating a paragraph after the current block.
See [available commands](ui-scope.md#slash-commands) for the block types
offered by this release.
