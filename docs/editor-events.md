# Read-only mode, editor events, and drafts

Use the [quick start](../README.md#quick-start) with the default schema.
Replace the `<ngx-blocknote>…</ngx-blocknote>` element inside the existing
`@if (editor(); as instance)` with this fragment.

```html
<button type="button" (click)="editable.set(!editable())">
  {{ editable() ? 'Make read-only' : 'Enable editing' }}
</button>
<ngx-blocknote
  [editor]="instance"
  [editable]="editable()"
  (contentChange)="save($event.editor)"
  (selectionChange)="selection.set($event.editor.getSelectedText())"
  (focusChange)="focused.set($event.focused)"
>
  <ngx-blocknote-taiga-ui />
</ngx-blocknote>
<p>Editor focused: {{ focused() }}</p>
<p>Selected text: {{ selection() }}</p>
```

Replace the quick start's `App` class with the following class. Keep its
`@Component` decorator and the bootstrap call. This example stores one draft
in the current browser using the same schema for saving and loading.

```ts
export class App {
  protected readonly editor = signal<BlockNoteEditor | null>(null);
  protected readonly editable = signal(true);
  protected readonly focused = signal(false);
  protected readonly selection = signal('');
  private readonly draftKey = 'blocknote-draft';

  constructor() {
    afterNextRender(() => {
      const saved = localStorage.getItem(this.draftKey);
      this.editor.set(BlockNoteEditor.create({
        initialContent: saved === null
          ? [{type: 'paragraph', content: 'Edit me and reload.'}]
          : JSON.parse(saved),
      }));
    });
  }

  protected save(editor: BlockNoteEditor): void {
    localStorage.setItem(this.draftKey, JSON.stringify(editor.document));
  }
}
```

1. Select a few words. The selection output updates. Opening the link form
   moves focus to its input, so `focused` can become false while the user is
   still editing a link. Use `contentChange` to detect document edits.
2. Format the selection and reload the page. The saved blocks include the
   formatting. `$event.getChanges()` describes just the current transaction.
   Use `$event.editor.document` for the full snapshot.
3. Click **Make read-only**. The editor keeps the document and dismisses
   editing controls. **Enable editing** lets you continue with the same instance.

For multiple documents, use a separate storage key for each. Read the saved
blocks before creating the editor. To load another document with the same
schema into an existing instance, call
`editor.replaceBlocks(editor.document, blocks)`. This can trigger
`contentChange`, so switch the save destination before replacing the blocks.

See the [adapter event types and examples](https://github.com/r-zubkov/ngx-blocknote/blob/v0.3.0/docs/usage.md#editor-api)
for typed handlers and editor signals.
