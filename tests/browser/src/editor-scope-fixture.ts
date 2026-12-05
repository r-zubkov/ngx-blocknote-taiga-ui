import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  input,
  signal,
} from '@angular/core';
import { SuggestionMenu } from '@blocknote/core/extensions';
import {
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
  NgxBlockNoteEditor,
  toBlockNoteSignal,
} from '@r-zubkov/ngx-blocknote';
import { TuiPopupService } from '@taiga-ui/core/portals/popup';
import { EditorUiScope } from '../../../src/editor-ui-scope';
import { NgxBlockNoteTaigaUi } from '../../../src/public-api';

const trigger = '/';

@Component({
  selector: 'scope-probe',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<output>{{ query() }}</output>',
})
class ScopeProbe {
  readonly label = input.required<string>();
  protected readonly query = signal('');

  constructor() {
    const activeEditor = injectBlockNoteEditor();
    const scope = inject(EditorUiScope);
    const popups = inject(TuiPopupService);
    const document = inject(DOCUMENT);
    const readQuery = signal<(() => string) | undefined>(undefined);

    afterRenderEffect(() => {
      const editor = activeEditor();
      const injector = scope.injectorFor(editor);
      const label = this.label();
      const extension = editor.getExtension(SuggestionMenu);
      if (!injector || !extension) {
        return;
      }

      const destroyRef = injector.get(DestroyRef);
      extension.addSuggestionMenu({ triggerCharacter: trigger });
      destroyRef.onDestroy(() => extension.removeSuggestionMenu(trigger));
      readQuery.set(toBlockNoteSignal(extension.store, {
        injector,
        selector: (state) => state?.query ?? '',
      }));

      const panel = document.createElement('button');
      panel.type = 'button';
      panel.textContent = `${label} portal`;
      popups.add(panel);
      editor.registerPortalElement(panel);
      const recordKey = (event: KeyboardEvent) => panel.setAttribute('data-key-pressed', event.key);
      panel.addEventListener('keydown', recordKey);
      destroyRef.onDestroy(() => {
        panel.removeEventListener('keydown', recordKey);
        editor.unregisterPortalElement(panel);
        panel.remove();
        panel.setAttribute('data-editor-owns-portal', String(editor.isWithinEditor(panel)));
        readQuery.set(undefined);
      });
      panel.setAttribute('data-editor-owns-portal', String(editor.isWithinEditor(panel)));
    });

    afterRenderEffect(() => this.query.set(readQuery()?.() ?? ''));
  }
}

@Component({
  selector: 'editor-scope-fixture',
  imports: [NgxBlockNoteComponent, NgxBlockNoteTaigaUi, ScopeProbe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (first(); as editor) {
      <section aria-label="First editor">
        <ngx-blocknote [editor]="editor">
          @if (showUi()) {
            <ngx-blocknote-taiga-ui><scope-probe label="First" /></ngx-blocknote-taiga-ui>
          }
        </ngx-blocknote>
      </section>
    }
    @if (second(); as editor) {
      <section aria-label="Second editor">
        <ngx-blocknote [editor]="editor">
          <ngx-blocknote-taiga-ui><scope-probe label="Second" /></ngx-blocknote-taiga-ui>
        </ngx-blocknote>
      </section>
    }
    @if (retired(); as editor) {
      <section aria-label="Retired editor"><ngx-blocknote [editor]="editor" /></section>
    }
    <button type="button" (click)="replaceFirst()">Replace first editor</button>
    <button type="button" (click)="showUi.set(false)">Remove first UI</button>
    <button type="button" (click)="showRetired()">Mount retired editor</button>
    <button type="button" (mousedown)="$event.preventDefault()" (click)="readTriggerState()">
      Read trigger state
    </button>
    <output aria-label="Trigger state">{{ triggerState() }}</output>
  `,
})
export class EditorScopeFixture {
  protected readonly first = signal<NgxBlockNoteEditor | undefined>(undefined);
  protected readonly second = signal<NgxBlockNoteEditor | undefined>(undefined);
  protected readonly retired = signal<NgxBlockNoteEditor | undefined>(undefined);
  protected readonly showUi = signal(true);
  protected readonly triggerState = signal('');
  private previous: NgxBlockNoteEditor | undefined;

  constructor() {
    afterNextRender(() => {
      this.first.set(this.createEditor('First document'));
      this.second.set(this.createEditor('Second document'));
    });
  }

  protected replaceFirst(): void {
    this.previous = this.first();
    this.first.set(this.createEditor('Replacement document'));
  }

  protected showRetired(): void {
    this.retired.set(this.previous);
  }

  protected readTriggerState(): void {
    const shown = (editor: NgxBlockNoteEditor | undefined) =>
      String(editor?.getExtension(SuggestionMenu)?.shown());
    this.triggerState.set(`First: ${shown(this.first())}, retired: ${shown(this.retired())}`);
  }

  private createEditor(content: string): NgxBlockNoteEditor {
    return NgxBlockNoteEditor.create({ initialContent: [{ type: 'paragraph', content }] });
  }
}
