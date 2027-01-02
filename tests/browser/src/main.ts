import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  provideBrowserGlobalErrorListeners,
  signal,
} from '@angular/core';
import { bootstrapApplication, provideCssVarNamespacing } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { BlockNoteEditor, BlockNoteSchema, createBlockSpec, createCodeBlockSpec, defaultBlockSpecs } from '@blocknote/core';
import { ru } from '@blocknote/core/locales';
import { NgxBlockNoteComponent } from '@r-zubkov/ngx-blocknote';
import { NgxBlockNoteTaigaUi } from '@r-zubkov/ngx-blocknote-taiga-ui';
import { provideTaiga, TuiDialog, TuiRoot } from '@taiga-ui/core';
import { EditorScopeFixture } from './editor-scope-fixture';
import { PlacementFixture } from './placement-fixture';

const urlOnly = createBlockSpec(
  { type: 'attachment', propSchema: { url: { default: '' } }, content: 'none' },
  { render: block => {
    const dom = document.createElement('div');
    dom.textContent = block.props.url;
    return { dom };
  } },
);

const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    attachment: urlOnly(),
    codeBlock: createCodeBlockSpec({
      defaultLanguage: 'javascript',
      supportedLanguages: {
        javascript: { name: 'JavaScript' },
        typescript: { name: 'TypeScript' },
      },
    }),
  },
});

@Component({
  selector: 'integration-app',
  imports: [EditorScopeFixture, NgxBlockNoteComponent, NgxBlockNoteTaigaUi, PlacementFixture, TuiDialog, TuiRoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      <main>
        <h1>Editor integration</h1>
        @if (editor(); as editor) {
          <ngx-blocknote
            [editor]="editor"
            [editable]="editable"
            (contentChange)="markdown.set($event.editor.blocksToMarkdownLossy())"
          >
            <ngx-blocknote-taiga-ui />
          </ngx-blocknote>
        }
        <output aria-label="Document markdown">{{ markdown() }}</output>
        <button type="button" (click)="showPlacement.set(true)">Open placement fixture</button>
        <button type="button" (click)="dialog.set(true)">Open placement dialog</button>
        <button type="button" (click)="showScope.set(true)">Open editor scope fixture</button>
        @if (showScope()) {
          <editor-scope-fixture />
        }
        @if (showPlacement()) {
          <placement-fixture />
        }
      </main>
      <ng-template [(tuiDialog)]="dialog" [tuiDialogOptions]="{ label: 'Placement dialog' }">
        <placement-fixture />
      </ng-template>
    </tui-root>
  `,
})
class IntegrationApp {
  protected readonly showPlacement = signal(false);
  protected readonly showScope = signal(false);
  protected readonly dialog = signal(false);
  protected readonly editor = signal<BlockNoteEditor<typeof schema.blockSchema> | null>(null);
  protected readonly markdown = signal('');
  protected readonly editable = !new URLSearchParams(location.search).has('readonly');

  constructor() {
    afterNextRender(() => {
      const options = new URLSearchParams(location.search);
      let rejectOnce = options.has('fail');
      this.editor.set(
        BlockNoteEditor.create({
          dictionary: options.has('ru') ? ru : undefined,
          tables: options.has('tables') ? {
            splitCells: true, headers: true, cellTextColor: true, cellBackgroundColor: true,
          } : undefined,
          disableExtensions: [
            ...(options.has('noFilePanel') ? ['filePanel'] : []),
            ...(options.has('noTableHandles') ? ['tableHandles'] : []),
          ],
          schema,
          initialContent: options.has('draft')
            ? JSON.parse(localStorage.getItem('attachment-draft')!)
            : [{ type: 'paragraph', content: 'Editable document' }],
          resolveFileUrl: options.has('resolve') ? async url => {
            if (rejectOnce) {
              rejectOnce = false;
              throw new Error('Rejected');
            }
            return '/resolved' + url;
          } : undefined,
          uploadFile: options.has('upload')
            ? async (file, blockId) => {
                await new Promise(resolve => setTimeout(resolve, 350));
                if (file.name === 'fail.png') {
                  throw new Error('Rejected');
                }
                return file.name === 'ok.png' ? '/ok.png' : {props: {name: blockId, url: '/notes.txt'}};
              }
            : undefined,
        }),
      );
    });
  }
}

void bootstrapApplication(IntegrationApp, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter([]),
    ...(new URLSearchParams(location.search).has('namespace-css-vars')
      ? [provideCssVarNamespacing('fixture')]
      : []),
    // Keep popup geometry independent of Taiga's iframe-based OS font scaling.
    provideTaiga({ scrollbars: 'native', fontScaling: false }),
  ],
});
