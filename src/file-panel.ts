import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import {
  blockHasType,
  type BlockNoteEditor,
  filenameFromURL,
  getBlockElementForNode,
  getNodeById,
} from '@blocknote/core';
import {FilePanelExtension} from '@blocknote/core/extensions';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiInputDirective} from '@taiga-ui/core/components/input';
import {TuiLoader} from '@taiga-ui/core/components/loader';
import {TuiTextfieldComponent, TuiTextfieldOptionsDirective} from '@taiga-ui/core/components/textfield';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {clipAnchor} from './clip-anchor';
import {EditorPortal} from './editor-portal';
import {EditorUiScope} from './editor-ui-scope';

type Tab = 'upload' | 'embed';

function fileTarget(editor: BlockNoteEditor, id: string) {
  const block = editor.getBlock(id);
  if (!block || !blockHasType(block, editor, block.type, {url: 'string'})) {
    return undefined;
  }
  const {type, props} = block;
  const {upload, embed} = editor.dictionary.file_panel;
  const accept = editor.schema.blockSpecs[type].implementation.meta.fileBlockAccept;
  return {
    editor, id, type, url: props.url,
    accept: accept?.join(',') || '*/*',
    uploadLabel: upload.file_placeholder[type] ?? upload.file_placeholder['file'],
    embedLabel: embed.embed_button[type] ?? embed.embed_button['file'],
  };
}

type FileTarget = NonNullable<ReturnType<typeof fileTarget>>;

@Component({
  selector: 'ngx-blocknote-taiga-file-panel',
  imports: [EditorPortal, TuiButton, TuiDropdown, TuiInputDirective, TuiLoader,
    TuiTextfieldComponent, TuiTextfieldOptionsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: `
    .anchor {
      position: fixed;
      pointer-events: none;
    }

    .panel {
      box-sizing: border-box;
      inline-size: min(22rem, calc(100vw - 1rem));
      padding: 0.75rem;
      color: var(--tui-text-primary);
      font: var(--tui-typography-body-m);
    }

    [role="tablist"] {
      display: flex;
      gap: 0.25rem;
      margin-block-end: 0.75rem;
      border-block-end: 1px solid var(--tui-border-normal);
    }

    [role="tab"] {
      border-radius: var(--tui-radius-s) var(--tui-radius-s) 0 0;
    }

    [role="tab"][aria-selected="true"] {
      box-shadow: inset 0 -2px var(--tui-background-accent-1);
    }

    form, [role="tabpanel"] {
      display: grid;
      gap: 0.5rem;
    }

    [hidden] {
      display: none;
    }

    [role="alert"] {
      color: var(--tui-text-negative);
    }
  `,
  template: `
    @if (target(); as target) {
      @if (anchor(); as rect) {
        <span class="anchor" aria-hidden="true"
          [style.left.px]="rect.left" [style.top.px]="rect.top"
          [style.width.px]="rect.width" [style.height.px]="rect.height"
          [tuiDropdown]="panel" [tuiDropdownManual]="true"
          [tuiDropdownDirection]="null" tuiDropdownAlign="center"
          [tuiDropdownOffset]="10" tuiDropdownRole="presentation"></span>
        <ng-template #panel>
          @let labels = target.editor.dictionary.file_panel;
          <div #surface class="panel" [editorPortal]="target.editor"
            (keydown)="onKeydown($event)" [attr.aria-busy]="loading()">
            <div role="tablist" (keydown)="navigateTabs($event)">
              @if (target.editor.uploadFile) {
                <button tuiButton type="button" size="s" role="tab"
                  appearance="flat-grayscale" [attr.aria-selected]="tab() === 'upload'"
                  [attr.tabindex]="tab() === 'upload' ? 0 : -1" [disabled]="loading()"
                  (click)="tab.set('upload')">{{ labels.upload.title }}</button>
              }
              <button tuiButton type="button" size="s" role="tab"
                appearance="flat-grayscale" [attr.aria-selected]="tab() === 'embed'"
                [attr.tabindex]="tab() === 'embed' ? 0 : -1" [disabled]="loading()"
                (click)="tab.set('embed')">{{ labels.embed.title }}</button>
            </div>
            @if (target.editor.uploadFile) {
              <div role="tabpanel" [hidden]="tab() !== 'upload'" [attr.aria-label]="labels.upload.title">
                <input #file type="file" hidden [accept]="target.accept" [disabled]="loading()"
                  (change)="upload(file)" />
                <tui-loader [loading]="loading()" size="s">
                  <button #choose tuiButton type="button" size="s" appearance="secondary"
                    [disabled]="loading()" (click)="file.click()">{{ target.uploadLabel }}</button>
                </tui-loader>
                @if (failed()) {
                  <div role="alert">{{ labels.upload.upload_error }}</div>
                }
              </div>
            }
            <form role="tabpanel" [hidden]="tab() !== 'embed'" [attr.aria-label]="labels.embed.title"
              (submit)="embed($event)">
              <tui-textfield tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
                <input #url tuiInput type="text" inputmode="url" required
                  [value]="address()" (input)="address.set(url.value)"
                  [attr.aria-label]="labels.embed.url_placeholder" [placeholder]="labels.embed.url_placeholder" />
              </tui-textfield>
              <button tuiButton type="submit" size="s">{{ target.embedLabel }}</button>
            </form>
          </div>
        </ng-template>
      }
    }
  `,
})
export class FilePanel {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly url = viewChild<ElementRef<HTMLInputElement>>('url');
  private readonly choose = viewChild<ElementRef<HTMLButtonElement>>('choose');
  private readonly readId = signal<(() => string | undefined) | undefined>(undefined);
  private readonly pending = new Map<string, FileTarget>();
  protected readonly target = computed(() => {
    const editor = this.activeEditor();
    const id = this.readId()?.();
    return id && this.scope.injectorFor(editor) ? fileTarget(editor, id) : undefined;
  });
  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined);
  protected readonly tab = linkedSignal<Tab>(() => this.target()?.editor.uploadFile ? 'upload' : 'embed');
  protected readonly address = linkedSignal({source: this.target, computation: () => ''});
  protected readonly failed = linkedSignal({source: this.target, computation: () => false});
  protected readonly loading = linkedSignal(() => {
    const target = this.target();
    return !!target && this.pending.has(target.id);
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = editor.getExtension(FilePanelExtension);
      const root = editor.domElement;
      if (!injector || !extension || !root) {
        return;
      }

      this.readId.set(toBlockNoteSignal(extension.store, {injector, selector: (id) => id}));
      const observer = new MutationObserver(() => {
        if (!editor.isEditable) {
          extension.closeMenu();
          this.pending.clear();
        }
      });
      observer.observe(root, {attributes: true, attributeFilter: ['contenteditable']});
      const unsubscribe = editor.onChange(() => {
        for (const [id, request] of this.pending) {
          if (!this.isCurrent(request)) {
            this.pending.delete(id);
          }
        }
      });
      onCleanup(() => {
        observer.disconnect();
        unsubscribe();
        this.readId.set(undefined);
        this.pending.clear();
        extension.closeMenu();
      });
    });

    afterRenderEffect((onCleanup) => {
      const target = this.target();
      const root = target?.editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!target || !root || !win) {
        return;
      }
      const {editor, id} = target;
      const view = editor.prosemirrorView;
      const node = getNodeById(id, view.state.doc);
      const block = node && getBlockElementForNode(view, node.posBeforeNode, id);
      if (!editor.isEditable || !block) {
        editor.getExtension(FilePanelExtension)?.closeMenu();
        return;
      }

      const measure = () => this.anchor.set(clipAnchor(block.getBoundingClientRect(), root, win));
      const tree = root.getRootNode();
      const observer = new ResizeObserver(measure);
      observer.observe(block);
      tree.addEventListener('scroll', measure, true);
      win.addEventListener('resize', measure);
      measure();
      onCleanup(() => {
        observer.disconnect();
        tree.removeEventListener('scroll', measure, true);
        win.removeEventListener('resize', measure);
        this.anchor.set(undefined);
      });
    });

    afterRenderEffect((onCleanup) => {
      const surface = this.surface()?.nativeElement;
      const target = this.target();
      if (!surface || !target) {
        return;
      }
      const dismiss = (event: PointerEvent) => {
        if (!event.composedPath().includes(surface)) {
          target.editor.getExtension(FilePanelExtension)?.closeMenu();
        }
      };
      const document = surface.ownerDocument;
      document.addEventListener('pointerdown', dismiss, true);
      onCleanup(() => document.removeEventListener('pointerdown', dismiss, true));
    });

    afterRenderEffect(() => {
      const control = this.tab() === 'upload' ? this.choose() : this.url();
      if (!this.loading()) {
        control?.nativeElement.focus({preventScroll: true});
      }
    });
  }

  protected navigateTabs(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || this.loading()) {
      return;
    }
    const tabs = Array.from((event.currentTarget as HTMLElement).querySelectorAll('button'));
    const index = tabs.findIndex((tab) => tab === event.target);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
      : (index + 1) % tabs.length;
    event.preventDefault();
    tabs[next].click();
    tabs[next].focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      const editor = this.target()?.editor;
      editor?.getExtension(FilePanelExtension)?.closeMenu();
      editor?.focus();
    }
  }

  protected embed(event: Event): void {
    event.preventDefault();
    const target = this.target();
    const url = this.address();
    if (target && this.isCurrent(target) && url.trim() && !this.loading()) {
      target.editor.updateBlock(target.id, {props: {name: filenameFromURL(url), url}});
    }
  }

  protected async upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    const target = this.target();
    if (!file || !target?.editor.uploadFile || this.loading() || !this.isCurrent(target)) {
      return;
    }

    const {editor, id} = target;
    this.pending.set(id, target);
    this.loading.set(true);
    this.failed.set(false);
    try {
      const result = await target.editor.uploadFile(file, id);
      if (this.pending.get(id) === target && this.isCurrent(target)) {
        const update = typeof result === 'string' ? {props: {name: file.name, url: result}}
          : 'props' in result ? result : {props: result};
        editor.updateBlock(id, update);
      }
    } catch {
      if (this.target()?.id === id && this.pending.get(id) === target) {
        this.failed.set(true);
      }
    } finally {
      if (this.pending.get(id) === target) {
        this.pending.delete(id);
      }
      if (this.target()?.id === id && !this.pending.has(id)) {
        this.loading.set(false);
      }
    }
  }

  private isCurrent(target: FileTarget): boolean {
    const {editor, id, type, url} = target;
    if (editor !== this.activeEditor() || !this.scope.injectorFor(editor) || !editor.isEditable) {
      return false;
    }
    const block = editor.getBlock(id);
    return !!block && block.type === type && 'url' in block.props && block.props.url === url;
  }
}
