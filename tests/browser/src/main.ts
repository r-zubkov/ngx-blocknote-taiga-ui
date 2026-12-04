import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  provideBrowserGlobalErrorListeners,
  signal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { BlockNoteEditor } from '@blocknote/core';
import { NgxBlockNoteComponent } from '@r-zubkov/ngx-blocknote';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';

@Component({
  selector: 'integration-app',
  imports: [NgxBlockNoteComponent, TuiRoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      <main>
        <h1>Editor integration</h1>
        @if (editor(); as editor) {
          <ngx-blocknote
            [editor]="editor"
            (contentChange)="markdown.set(editor.blocksToMarkdownLossy())"
          />
        }
        <output aria-label="Document markdown">{{ markdown() }}</output>
      </main>
    </tui-root>
  `,
})
class IntegrationApp {
  protected readonly editor = signal<BlockNoteEditor | null>(null);
  protected readonly markdown = signal('');

  constructor() {
    afterNextRender(() => {
      this.editor.set(
        BlockNoteEditor.create({
          initialContent: [{ type: 'paragraph', content: 'Editable document' }],
        }),
      );
    });
  }
}

void bootstrapApplication(IntegrationApp, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter([]),
    provideTaiga({ scrollbars: 'native' }),
  ],
});
