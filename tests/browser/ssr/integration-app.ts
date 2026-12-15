import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  provideBrowserGlobalErrorListeners,
  signal,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { BlockNoteEditor } from '@blocknote/core';
import { NgxBlockNoteComponent } from '@r-zubkov/ngx-blocknote';
import { NgxBlockNoteTaigaUi } from '@r-zubkov/ngx-blocknote-taiga-ui';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';

@Component({
  selector: 'integration-app',
  imports: [NgxBlockNoteComponent, NgxBlockNoteTaigaUi, TuiRoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      <main>
        <h1>Editor integration</h1>
        @if (editor(); as editor) {
          <ngx-blocknote [editor]="editor">
            <ngx-blocknote-taiga-ui />
          </ngx-blocknote>
        }
      </main>
    </tui-root>
  `,
})
export class IntegrationApp {
  protected readonly editor = signal<BlockNoteEditor | null>(null);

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

export const appProviders = [
  provideBrowserGlobalErrorListeners(),
  provideClientHydration(),
  provideRouter([]),
  provideTaiga({ scrollbars: 'native', fontScaling: false }),
];
