import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
  defaultStyleSpecs,
  type DefaultBlockSchema,
  type DefaultInlineContentSchema,
  type DefaultStyleSchema,
} from '@blocknote/core';
import { SuggestionMenu } from '@blocknote/core/extensions';
import { ru } from '@blocknote/core/locales';
import {
  type AngularBlockContext,
  createAngularBlockSpec,
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
  toBlockNoteSignal,
} from '@r-zubkov/ngx-blocknote';
import { TuiPopupService } from '@taiga-ui/core/portals/popup';
import { EditorUiScope } from '../../../src/editor-ui-scope';
import { NgxBlockNoteTaigaUi } from '../../../src/public-api';

const trigger = '@';

const calloutConfig = { type: 'callout', propSchema: {}, content: 'inline' } as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside>
      <!-- Deliberately give the label the same class Core puts on the editable slot. -->
      <div class="bn-inline-content" contenteditable="false">Callout label</div>
      <div data-callout-content style="margin-top: 12px; line-height: 36px"></div>
    </aside>
  `,
})
class CalloutBlock {
  readonly context = input.required<AngularBlockContext<typeof calloutConfig>>();
}

@Component({
  selector: 'scope-probe',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<output aria-label="Suggestion query">{{ query() }}</output>',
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
      destroyRef.onDestroy(() => {
        extension.removeSuggestionMenu(trigger);
        const state = extension.store.state;
        if (state?.show && state.triggerCharacter === trigger) {
          extension.closeMenu();
        }
      });
      readQuery.set(toBlockNoteSignal(extension.store, {
        injector,
        selector: (state) => state?.show && state.triggerCharacter === trigger ? state.query : '',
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
        <ngx-blocknote [editor]="editor" [editable]="firstEditable()">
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
    @if (headingOnly(); as editor) {
      <section aria-label="Heading-only editor">
        <ngx-blocknote [editor]="editor"><ngx-blocknote-taiga-ui /></ngx-blocknote>
      </section>
    }
    @if (callout(); as editor) {
      <section aria-label="Custom block editor">
        <ngx-blocknote [editor]="editor"><ngx-blocknote-taiga-ui /></ngx-blocknote>
      </section>
    }
    @if (withoutUiExtensions(); as editor) {
      <section aria-label="Editor without UI extensions">
        <ngx-blocknote [editor]="editor"><ngx-blocknote-taiga-ui /></ngx-blocknote>
      </section>
    }
    <button type="button" (mousedown)="$event.preventDefault()" (click)="replaceFirst()">
      Replace first editor
    </button>
    <button type="button" (mousedown)="$event.preventDefault()" (click)="firstEditable.set(!firstEditable())">
      {{ firstEditable() ? 'Make first editor read-only' : 'Make first editor editable' }}
    </button>
    <button type="button" (click)="showUi.set(false)">Remove first UI</button>
    <button type="button" (click)="showRetired()">Mount retired editor</button>
    @if (uploadEnabled) {
      <button type="button" (click)="removeAttachment()">Remove attachment</button>
      <button type="button" (click)="finishUpload?.('/notes.txt')">Finish upload</button>
    }
    <button type="button" (click)="showHeadingOnly()">Mount heading-only editor</button>
    <button type="button" (click)="showCallout()">Mount custom block editor</button>
    <button type="button" (click)="showWithoutUiExtensions()">Mount editor without UI extensions</button>
    <button type="button" (click)="selectAndOpenLink()">Select first document and press Ctrl+K</button>
    <button type="button" (mousedown)="$event.preventDefault()" (click)="readTriggerState()">
      Read trigger state
    </button>
    <output aria-label="Trigger state">{{ triggerState() }}</output>
  `,
})
export class EditorScopeFixture {
  protected readonly uploadEnabled = new URLSearchParams(location.search).has('upload');
  protected finishUpload?: (url: string) => void;
  private readonly environmentInjector = inject(EnvironmentInjector);
  protected readonly first = signal<BlockNoteEditor | undefined>(undefined);
  protected readonly second =
    signal<BlockNoteEditor<
      Pick<DefaultBlockSchema, 'paragraph'>,
      DefaultInlineContentSchema,
      Pick<DefaultStyleSchema, 'bold'>
    > | undefined>(undefined);
  protected readonly retired = signal<BlockNoteEditor | undefined>(undefined);
  protected readonly headingOnly =
    signal<BlockNoteEditor<Pick<DefaultBlockSchema, 'heading'>> | undefined>(undefined);
  protected readonly callout = signal<
    BlockNoteEditor<
      Pick<DefaultBlockSchema, 'paragraph'> & { callout: typeof calloutConfig },
      DefaultInlineContentSchema,
      Pick<DefaultStyleSchema, 'textColor'>
    > | undefined
  >(undefined);
  protected readonly showUi = signal(true);
  protected readonly withoutUiExtensions = signal<BlockNoteEditor | undefined>(undefined);
  protected readonly firstEditable = signal(true);
  protected readonly triggerState = signal('');
  private previous: BlockNoteEditor | undefined;

  constructor() {
    afterNextRender(() => {
      this.first.set(this.createEditor('First document'));
      this.second.set(BlockNoteEditor.create({
        schema: BlockNoteSchema.create({
          blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
          styleSpecs: { bold: defaultStyleSpecs.bold },
        }),
        dictionary: ru,
        initialContent: [{ type: 'paragraph', content: 'Second document' }],
      }));
    });
  }

  protected replaceFirst(): void {
    this.previous = this.first();
    this.firstEditable.set(true);
    this.first.set(this.createEditor('Replacement document'));
  }

  protected selectAndOpenLink(): void {
    const editor = this.first();
    const root = editor?.domElement;
    if (editor && root) {
      editor.focus();
      const [first] = editor.document;
      const [end] = editor.insertBlocks([{ type: 'paragraph' }], first, 'after');
      editor.setSelection(first, end);
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    }
  }

  protected showRetired(): void {
    this.retired.set(this.previous);
  }

  protected showHeadingOnly(): void {
    this.headingOnly.set(BlockNoteEditor.create({
      schema: BlockNoteSchema.create({ blockSpecs: { heading: defaultBlockSpecs.heading } }),
      initialContent: [{
        type: 'heading',
        content: 'Parent heading',
        children: [{ type: 'heading', id: 'empty-child' }],
      }],
    }));
  }

  protected showCallout(): void {
    this.callout.set(BlockNoteEditor.create({
      schema: BlockNoteSchema.create({
        styleSpecs: { textColor: defaultStyleSpecs.textColor },
        blockSpecs: {
          paragraph: defaultBlockSpecs.paragraph,
          callout: createAngularBlockSpec(calloutConfig, {
            component: CalloutBlock,
            environmentInjector: this.environmentInjector,
            findContentDOM: host => host.querySelector('[data-callout-content]'),
          }),
        },
      }),
      initialContent: [{ id: 'callout', type: 'callout', content: 'Editable callout' }],
    }));
  }

  protected showWithoutUiExtensions(): void {
    this.withoutUiExtensions.set(BlockNoteEditor.create({
      disableExtensions: ['sideMenu', 'suggestionMenu', 'formattingToolbar', 'linkToolbar', 'showSelection'],
      initialContent: [{
        type: 'paragraph',
        content: ['Read the ', { type: 'link', href: 'https://example.com', content: 'guide' }],
      }],
    }));
  }

  protected readTriggerState(): void {
    const shown = (editor: BlockNoteEditor | undefined) =>
      String(editor?.getExtension(SuggestionMenu)?.shown());
    this.triggerState.set(`First: ${shown(this.first())}, retired: ${shown(this.retired())}`);
  }

  protected removeAttachment(): void {
    const editor = this.first();
    const block = editor?.document.find(block => block.type === 'file');
    if (block) {
      editor?.removeBlocks([block]);
    }
  }

  private createEditor(content: string): BlockNoteEditor {
    return BlockNoteEditor.create({
      initialContent: [{ type: 'paragraph', content }],
      uploadFile: this.uploadEnabled
        ? () => new Promise<string>(resolve => { this.finishUpload = resolve; })
        : undefined,
    });
  }
}
