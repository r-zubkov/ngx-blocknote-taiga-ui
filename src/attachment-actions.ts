import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import {blockHasType, type BlockNoteEditor} from '@blocknote/core';
import {FilePanelExtension, FormattingToolbarExtension} from '@blocknote/core/extensions';
import {
  LucideCaptions,
  LucideDownload,
  LucideDynamicIcon,
  LucideFilePen,
  LucidePencil,
  LucideTrash2,
} from '@lucide/angular';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiInputDirective} from '@taiga-ui/core/components/input';
import {TuiTextfieldComponent, TuiTextfieldOptionsDirective} from '@taiga-ui/core/components/textfield';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {EditorPortal} from './editor-portal';
import {toolbarFormStyles} from './toolbar-form-styles';

type Attachment = {
  editor: BlockNoteEditor;
  id: string;
  type: string;
  url: string;
  editable: boolean;
  replace: boolean;
  caption?: string;
  name?: string;
};

type Field = 'caption' | 'name';
type Action = {
  key: Field | 'replace' | 'delete' | 'download';
  label: string;
  icon: typeof LucideCaptions.icon;
  placeholder?: string;
};

@Component({
  selector: 'ngx-blocknote-taiga-attachment-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EditorPortal, LucideDynamicIcon, TuiButton, TuiDropdown, TuiInputDirective,
    TuiTextfieldComponent, TuiTextfieldOptionsDirective],
  styles: [toolbarFormStyles, `
    :host {
      display: contents;
    }

    [role="alert"] {
      flex-basis: 100%;
      padding: 0.25rem;
      color: var(--tui-text-negative);
    }
  `],
  template: `
    @for (action of actions(); track action.key; let firstAction = $first) {
      <button tuiIconButton type="button" size="xs" appearance="flat-grayscale"
        [attr.tabindex]="firstAction && first() ? 0 : -1"
        [attr.aria-label]="action.label" [title]="action.label"
        [attr.aria-expanded]="action.placeholder !== undefined ? field() === action.key : null"
        [attr.aria-busy]="action.key === 'download' && downloadState() === 'pending' ? true : null"
        [tuiDropdown]="form"
        [tuiDropdownManual]="field() === action.key"
        tuiDropdownDirection="bottom" tuiDropdownAlign="center" [tuiDropdownOffset]="8"
        tuiDropdownRole="presentation"
        (click)="activate(action.key)">
        <svg [lucideIcon]="action.icon" size="16" aria-hidden="true"></svg>
      </button>
      <ng-template #form>
        @if (field(); as key) {
          <form class="toolbar-form" [editorPortal]="target().editor"
            (submit)="close($event)" (keydown.escape)="close($event)">
            <div class="toolbar-form-field">
              <tui-textfield tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
                <input #value tuiInput type="text" autocomplete="off"
                  [attr.aria-label]="action.placeholder" [placeholder]="action.placeholder"
                  [value]="target()[key] ?? ''" (input)="update(key, value.value)" />
              </tui-textfield>
              <svg [lucideIcon]="action.icon" size="16" aria-hidden="true"></svg>
            </div>
          </form>
        }
      </ng-template>
    }
    @if (downloadState() === 'failed') {
      <div role="alert">{{ target().editor.dictionary.versioning.action_failed }}</div>
    }
  `,
})
export class AttachmentActions {
  readonly target = input.required<Attachment>();
  readonly first = input.required<boolean>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly value = viewChild<ElementRef<HTMLInputElement>>('value');
  private readonly identity = computed(() => {
    const {editor, id, type, url, editable} = this.target();
    return {editor, id, type, url, editable};
  }, {equal: (a, b) => a.editor === b.editor && a.id === b.id && a.type === b.type &&
    a.url === b.url && a.editable === b.editable});
  protected readonly field = linkedSignal<ReturnType<typeof this.identity>, Field | undefined>({
    source: this.identity,
    computation: () => undefined,
  });
  protected readonly downloadState = linkedSignal<ReturnType<typeof this.identity>, 'idle' | 'pending' | 'failed'>({
    source: this.identity,
    computation: () => 'idle',
  });
  protected readonly actions = computed(() => {
    const {editor, type, editable, replace, caption, name, url} = this.target();
    const labels = editor.dictionary.formatting_toolbar;
    const label = (values: Record<string, string>) => values[type] ?? values['file'];
    const actions: Action[] = [];
    if (caption !== undefined) {
      actions.push({key: 'caption', icon: LucideCaptions.icon, label: labels.file_caption.tooltip,
        placeholder: labels.file_caption.input_placeholder});
    }
    if (replace) {
      actions.push({key: 'replace', icon: LucideFilePen.icon, label: label(labels.file_replace.tooltip)});
    }
    if (name !== undefined) {
      actions.push({key: 'name', icon: LucidePencil.icon, label: label(labels.file_rename.tooltip),
        placeholder: label(labels.file_rename.input_placeholder)});
    }
    if (editable) {
      actions.push({key: 'delete', icon: LucideTrash2.icon, label: label(labels.file_delete.tooltip)});
    }
    if (url.trim()) {
      actions.push({key: 'download', icon: LucideDownload.icon, label: label(labels.file_download.tooltip)});
    }
    return actions;
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const input = this.value()?.nativeElement;
      if (!input) {
        return;
      }

      input.focus({preventScroll: true});
      const document = input.ownerDocument;
      const form = input.form;
      const trigger = this.host.querySelector('[aria-expanded="true"]');
      const dismiss = (event: Event) => {
        const path = event.composedPath();
        if (!(form && path.includes(form)) && !(trigger && path.includes(trigger))) {
          this.field.set(undefined);
        }
      };
      document.addEventListener('pointerdown', dismiss, true);
      document.addEventListener('focusin', dismiss, true);
      onCleanup(() => {
        document.removeEventListener('pointerdown', dismiss, true);
        document.removeEventListener('focusin', dismiss, true);
      });
    });
  }

  protected activate(action: Action['key']): void {
    const {editor, id} = this.target();
    if (action === 'download') {
      void this.download();
      return;
    }
    if (!editor.isEditable) {
      return;
    }
    if (action === 'caption' || action === 'name') {
      if (this.field() === action) {
        this.field.set(undefined);
        editor.focus();
      } else {
        this.field.set(action);
      }
    } else if (action === 'replace') {
      editor.getExtension(FormattingToolbarExtension)?.store.setState(false);
      editor.getExtension(FilePanelExtension)?.showMenu(id);
    } else {
      editor.focus();
      editor.removeBlocks([id]);
    }
  }

  protected update(key: Field, value: string): void {
    const {editor, id} = this.target();
    if (editor.isEditable && this.field() === key) {
      editor.updateBlock(id, {props: {[key]: value}});
    }
  }

  protected close(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.field.set(undefined);
    this.target().editor.focus();
  }

  private async download(): Promise<void> {
    const target = this.identity();
    const {editor, id, url} = target;
    const win = editor.domElement?.ownerDocument.defaultView;
    if (!win || this.downloadState() === 'pending') {
      return;
    }

    editor.focus();
    this.downloadState.set('pending');
    try {
      const resolved = editor.resolveFileUrl ? await editor.resolveFileUrl(url) : url;
      if (this.destroyRef.destroyed || this.identity() !== target) {
        return;
      }
      const block = editor.getBlock(id);
      if (!block || !blockHasType(block, editor, block.type, {url: 'string'}) || block.props.url !== url) {
        this.downloadState.set('idle');
        return;
      }
      const address = new URL(resolved, win.location.href);
      if (!resolved.trim() || address.protocol === 'javascript:') {
        this.downloadState.set('failed');
        return;
      }
      win.open(address.href, '_blank', 'noopener');
      this.downloadState.set('idle');
    } catch {
      if (!this.destroyRef.destroyed && this.identity() === target) {
        this.downloadState.set('failed');
      }
    }
  }
}
