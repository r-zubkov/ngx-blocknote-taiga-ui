import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  getDefaultBlockTypeItems,
  isTableCellSelection,
  type BlockNoteEditor,
  type DefaultBlockTypeItem,
} from '@blocknote/core';
import {
  DEFAULT_LINK_PROTOCOL,
  FormattingToolbarExtension,
  ShowSelectionExtension,
  VALID_LINK_PROTOCOLS,
} from '@blocknote/core/extensions';
import {
  LucideChevronDown,
  LucideCode,
  LucideDynamicIcon,
  LucideItalic,
  LucideLetterB,
  LucideLink,
  LucideStrikethrough,
  LucideUnderline,
} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {TuiInputDirective} from '@taiga-ui/core/components/input';
import {TuiTextfieldComponent, TuiTextfieldOptionsDirective} from '@taiga-ui/core/components/textfield';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {blockTypeIcons} from './block-type-icons';
import {clipAnchor} from './clip-anchor';
import {EditorUiScope} from './editor-ui-scope';

const styles = [
  {key: 'bold', icon: LucideLetterB.icon},
  {key: 'italic', icon: LucideItalic.icon},
  {key: 'underline', icon: LucideUnderline.icon},
  {key: 'strike', icon: LucideStrikethrough.icon},
  {key: 'code', icon: LucideCode.icon},
] as const;

type BasicStyle = (typeof styles)[number]['key'];
const linkHighlight = 'ngx-blocknote-taiga-create-link';

function normalizeLinkUrl(value: string): string | undefined {
  const address = value.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(address);
  const hasBarePort = /^(?:localhost|[\w.-]+\.[\w-]+):\d+(?:[/?#]|$)/i.test(address);
  try {
    const url = new URL(hasScheme && !hasBarePort ? address : `${DEFAULT_LINK_PROTOCOL}://${address}`);
    // Saving the parsed URL keeps shorthand like https:example.com independent of the page URL.
    return VALID_LINK_PROTOCOLS.some((protocol) => url.protocol === `${protocol}:`) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

@Component({
  selector: 'ngx-blocknote-taiga-formatting-toolbar',
  imports: [LucideChevronDown, LucideDynamicIcon, LucideLink, TuiButton, TuiDataList,
    TuiDropdown, TuiInputDirective, TuiTextfieldComponent, TuiTextfieldOptionsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: `
    .anchor {
      position: fixed;
      pointer-events: none;
    }

    [role="toolbar"] {
      display: flex;
      gap: 0.125rem;
      padding: 0.25rem;
    }

    .block-types {
      padding-inline-end: 1rem;
    }

    form {
      display: grid;
      padding: 0.25rem;
      inline-size: min(18rem, calc(100vw - 1rem));
      box-sizing: border-box;
    }

    .url-field {
      grid-area: 1 / 1;
      --tui-border-normal: transparent;
      --tui-background-accent-1: transparent;
    }

    .url-field input {
      padding-block: 0 0.25rem;
      padding-inline-start: 2rem;
    }

    .url-icon {
      grid-area: 1 / 1;
      align-self: center;
      justify-self: start;
      margin-inline-start: 0.5rem;
      z-index: 1;
      color: var(--tui-text-secondary);
      pointer-events: none;
    }
  `,
  template: `
    @if (anchor(); as rect) {
      <span
        class="anchor"
        aria-hidden="true"
        [style.left.px]="rect.left"
        [style.top.px]="rect.top"
        [style.width.px]="rect.width"
        [style.height.px]="rect.height"
        [tuiDropdown]="panel"
        [tuiDropdownManual]="true"
        tuiDropdownDirection="top"
        tuiDropdownRole="presentation"
      ></span>
      <ng-template #panel>
        <div
          #toolbar
          role="toolbar"
          aria-label="Text formatting"
          aria-keyshortcuts="Alt+F10"
          (mousedown)="keepEditorFocus($event)"
          (keydown)="navigate($event, toolbar)"
        >
          @if (blockType(); as current) {
            <button
              #blockTypeButton
              tuiButton
              type="button"
              size="xs"
              appearance="flat-grayscale"
              tabindex="0"
              [tuiDropdown]="choices"
              [(tuiDropdownOpen)]="blockTypesOpen"
            >
              <svg [lucideIcon]="current.icon" size="16" aria-hidden="true"></svg>
              {{ current.label }}
              <svg lucideChevronDown size="12" aria-hidden="true"></svg>
            </button>
            <ng-template #choices>
              <tui-data-list
                #blockTypeList
                class="block-types"
                size="s"
                (keydown.escape)="closeBlockTypes($event, blockTypeButton)"
              >
                @for (item of blockTypes(); track item.key) {
                  <button
                    tuiOption
                    type="button"
                    [attr.aria-selected]="item.key === current.key"
                    (click)="changeBlockType(item)"
                  >
                    <svg [lucideIcon]="item.icon" size="16" aria-hidden="true"></svg>
                    {{ item.label }}
                  </button>
                }
              </tui-data-list>
            </ng-template>
          }
          @for (control of controls(); track control.key; let first = $first) {
            <button
              tuiIconButton
              type="button"
              size="xs"
              [attr.tabindex]="first && !blockType() ? 0 : -1"
              [appearance]="control.active ? 'secondary-grayscale' : 'flat-grayscale'"
              [attr.aria-label]="control.label"
              [attr.aria-pressed]="control.active"
              [title]="control.label"
              (click)="toggle(control.key)"
            >
              <svg [lucideIcon]="control.icon" size="16" aria-hidden="true"></svg>
            </button>
          }
          @if (canCreateLink()) {
            <button #linkButton tuiIconButton type="button" size="xs"
              [appearance]="linkTarget() ? 'secondary-grayscale' : 'flat-grayscale'"
              [attr.tabindex]="blockType() || controls().length ? -1 : 0"
              [attr.aria-label]="dictionary().formatting_toolbar.link.tooltip"
              [attr.aria-expanded]="!!linkTarget()"
              [title]="dictionary().formatting_toolbar.link.tooltip"
              [tuiDropdown]="linkForm"
              [tuiDropdownManual]="!!linkTarget()"
              tuiDropdownDirection="bottom"
              tuiDropdownAlign="center"
              [tuiDropdownOffset]="8"
              tuiDropdownRole="presentation"
              aria-keyshortcuts="Control+k Meta+k" (click)="linkTarget() ? closeLinkForm() : openLink()">
              <svg lucideLink size="16" aria-hidden="true"></svg>
            </button>
            <ng-template #linkForm>
              @if (linkTarget(); as target) {
                <form [attr.aria-label]="dictionary().formatting_toolbar.link.tooltip"
                  (submit)="submitLink($event, url)" (keydown)="onLinkKeydown($event)">
                  <tui-textfield class="url-field" tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
                    <input #url tuiInput type="text" inputmode="url" name="url" required
                      enterkeyhint="go"
                      [attr.aria-label]="dictionary().link_toolbar.form.url_placeholder"
                      [placeholder]="dictionary().link_toolbar.form.url_placeholder"
                      [value]="target.url" (input)="url.setCustomValidity('')" />
                  </tui-textfield>
                  <svg class="url-icon" lucideLink size="16" aria-hidden="true"></svg>
                </form>
              }
            </ng-template>
          }
        </div>
      </ng-template>
    }
  `,
})
export class FormattingToolbar {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly toolbar = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly blockTypeList = viewChild('blockTypeList', {read: ElementRef<HTMLElement>});
  private readonly readVisibility = signal<(() => boolean) | undefined>(undefined);
  private readonly revision = signal(0);
  private readonly linkButton = viewChild<ElementRef<HTMLButtonElement>>('linkButton');
  private readonly urlInput = viewChild<ElementRef<HTMLInputElement>>('url');
  protected readonly dictionary = computed(() => this.activeEditor().dictionary);
  protected readonly linkTarget = signal<{
    editor: BlockNoteEditor;
    doc: BlockNoteEditor['prosemirrorState']['doc'];
    selection: BlockNoteEditor['prosemirrorState']['selection'];
    url: string;
  } | undefined>(undefined);

  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined, {
    equal: (a, b) => a === b ||
      (!!a && !!b && a.left === b.left && a.top === b.top &&
        a.width === b.width && a.height === b.height),
  });
  private readonly selectedBlocks = computed(() => {
    this.revision();
    const editor = this.activeEditor();
    return this.scope.injectorFor(editor) && this.readVisibility()?.() && editor.isEditable
      ? editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block]
      : [];
  });
  protected readonly blockTypesOpen = signal(false);
  protected readonly blockTypes = computed(() => {
    const editor = this.activeEditor();
    return getDefaultBlockTypeItems(editor).map((item) => ({
      ...item,
      label: editor.dictionary.slash_menu[item.key].title,
      icon: blockTypeIcons[item.key],
    }));
  });
  protected readonly blockType = computed(() => {
    const [first] = this.selectedBlocks();
    if (!first) {
      return;
    }

    const props: Record<string, unknown> = first.props;
    return this.blockTypes().find((item) =>
      item.type === first.type &&
      Object.entries(item.props ?? {}).every(([name, value]) => props[name] === value));
  });
  protected readonly controls = computed(() => {
    if (!this.selectedBlocks().some((block) => block.content !== undefined)) {
      return [];
    }

    const editor = this.activeEditor();
    const activeStyles = editor.getActiveStyles();
    return styles.filter(({key}) => {
      const spec = editor.schema.styleSchema[key];
      return spec?.type === key && spec.propSchema === 'boolean';
    }).map((style) => ({
      ...style,
      label: editor.dictionary.formatting_toolbar[style.key].tooltip,
      active: Object.hasOwn(activeStyles, style.key),
    }));
  });
  protected readonly canCreateLink = computed(() => {
    const editor = this.activeEditor();
    return this.selectedBlocks().some((block) => block.content !== undefined) &&
      editor.schema.inlineContentSchema.link === 'link' &&
      !isTableCellSelection(editor.prosemirrorState.selection) && !!editor.getSelectedText();
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = editor.getExtension(FormattingToolbarExtension);
      const root = editor.domElement;
      if (!injector || !extension || !root) {
        return;
      }

      this.readVisibility.set(toBlockNoteSignal(extension.store, {injector, selector: (show) => show}));
      const refresh = () => this.revision.update((value) => value + 1);
      onCleanup(editor.onChange(refresh));
      onCleanup(editor.onSelectionChange(refresh));
      const observer = new MutationObserver(refresh);
      observer.observe(root, {attributes: true, attributeFilter: ['contenteditable']});

      const onKeydown = (event: KeyboardEvent) => this.onEditorKeydown(event);
      root.addEventListener('keydown', onKeydown, true);
      onCleanup(() => {
        root.removeEventListener('keydown', onKeydown, true);
        observer.disconnect();
        this.readVisibility.set(undefined);
        this.blockTypesOpen.set(false);
        this.linkTarget.set(undefined);
      });
    });

    afterRenderEffect((onCleanup) => {
      const hasControls = this.controls().length || this.blockType() || this.canCreateLink();
      const editor = this.activeEditor();
      const root = editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!root || !win || !hasControls) {
        this.anchor.set(undefined);
        return;
      }

      const updateAnchor = () => {
        const anchor = this.measureSelectionAnchor(editor);
        this.anchor.set(anchor);
        if (!anchor) {
          this.blockTypesOpen.set(false);
          this.linkTarget.set(undefined);
        }
      };
      updateAnchor();
      const tree = root.getRootNode();
      tree.addEventListener('scroll', updateAnchor, true);
      win.addEventListener('resize', updateAnchor);
      onCleanup(() => {
        tree.removeEventListener('scroll', updateAnchor, true);
        win.removeEventListener('resize', updateAnchor);
      });
    });

    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const root = editor.domElement;
      const toolbar = this.toolbar()?.nativeElement;
      if (!root || !toolbar || !this.scope.injectorFor(editor)) {
        return;
      }

      editor.registerPortalElement(toolbar);
      onCleanup(() => editor.unregisterPortalElement(toolbar));
    });

    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const list = this.blockTypeList()?.nativeElement;
      if (list && this.scope.injectorFor(editor)) {
        editor.registerPortalElement(list);
        onCleanup(() => editor.unregisterPortalElement(list));
      }
    });

    afterRenderEffect(() => {
      if (!this.blockType()) {
        this.blockTypesOpen.set(false);
      }
    });

    afterRenderEffect(() => {
      if (this.linkTarget() && !this.currentLinkTarget()) {
        this.linkTarget.set(undefined);
      }
    });

    afterRenderEffect((onCleanup) => {
      const target = this.linkTarget();
      const input = this.urlInput()?.nativeElement;
      const form = input?.form;
      const button = this.linkButton()?.nativeElement;
      if (!target || !input || !form || !button) {
        return;
      }

      const {editor} = target;
      editor.registerPortalElement(form);
      const highlight = editor.getExtension(ShowSelectionExtension);
      highlight?.showSelection(true, linkHighlight);
      const dismissOnOutsidePointer = (event: PointerEvent) => {
        const path = event.composedPath();
        if (!path.includes(form) && !path.includes(button)) {
          this.linkTarget.set(undefined);
        }
      };
      const document = form.ownerDocument;
      document.addEventListener('pointerdown', dismissOnOutsidePointer, true);
      onCleanup(() => {
        document.removeEventListener('pointerdown', dismissOnOutsidePointer, true);
        editor.unregisterPortalElement(form);
        highlight?.showSelection(false, linkHighlight);
      });
      input.focus({preventScroll: true});
    });
  }

  private onEditorKeydown(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && this.openLink()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.key === 'Escape' && this.blockTypesOpen()) {
      this.closeBlockTypes(event);
      return;
    }

    if (event.altKey && event.key === 'F10' && this.anchor()) {
      const button = this.toolbar()?.nativeElement.querySelector('button');
      if (button) {
        event.preventDefault();
        event.stopPropagation();
        button.focus();
      }
    }
  }

  private measureSelectionAnchor(editor: BlockNoteEditor): DOMRectReadOnly | undefined {
    const root = editor.domElement;
    const win = root?.ownerDocument.defaultView;
    const rect = win && editor.getSelectionBoundingBox();
    return root && win && rect ? clipAnchor(rect, root, win) : undefined;
  }

  protected openLink(): boolean {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.canCreateLink()) {
      return false;
    }

    const anchor = this.measureSelectionAnchor(editor);
    if (!anchor) {
      return false;
    }

    const {doc, selection} = editor.prosemirrorState;
    this.anchor.set(anchor);
    this.blockTypesOpen.set(false);
    this.linkTarget.set({editor, doc, selection, url: editor.getSelectedLinkUrl() ?? ''});
    return true;
  }

  protected onLinkKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      this.closeLinkForm();
    }
  }

  protected closeLinkForm(): void {
    const target = this.linkTarget();
    this.linkTarget.set(undefined);
    if (target?.editor === this.activeEditor()) {
      target.editor.focus();
    }
  }

  protected submitLink(event: SubmitEvent, input: HTMLInputElement): void {
    event.preventDefault();
    const target = this.currentLinkTarget();
    if (!target) {
      this.linkTarget.set(undefined);
      return;
    }

    const url = normalizeLinkUrl(input.value);
    if (!url) {
      input.setCustomValidity('Enter a valid URL with a supported protocol.');
      input.reportValidity();
      return;
    }

    target.editor.createLink(url);
    this.closeLinkForm();
  }

  private currentLinkTarget() {
    const target = this.linkTarget();
    const editor = this.activeEditor();
    if (target?.editor !== editor || !editor.isEditable || !this.anchor() || !this.canCreateLink()) {
      return undefined;
    }

    this.revision();
    const {doc, selection} = editor.prosemirrorState;
    return target.doc === doc && target.selection.eq(selection) ? target : undefined;
  }

  protected keepEditorFocus(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  protected toggle(style: BasicStyle): void {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.anchor() || !this.controls().some(({key}) => key === style)) {
      return;
    }

    editor.focus();
    editor.toggleStyles({[style]: true});
  }

  protected changeBlockType(item: DefaultBlockTypeItem): void {
    if (!this.blockTypesOpen() || !this.anchor() || !this.blockType()) {
      return;
    }

    const editor = this.activeEditor();
    const blocks = this.selectedBlocks();
    // BlockNote validates these types against the active schema in getDefaultBlockTypeItems.
    const type = item.type as Parameters<typeof editor.updateBlock>[1]['type'];
    this.blockTypesOpen.set(false);
    editor.focus();
    editor.transact(() => {
      for (const block of blocks) {
        editor.updateBlock(block, {type, props: item.props});
      }
    });
  }

  protected closeBlockTypes(event: Event, button?: HTMLElement): void {
    event.preventDefault();
    event.stopPropagation();
    button?.focus({preventScroll: true});
    this.blockTypesOpen.set(false);
  }

  protected navigate(event: KeyboardEvent, toolbar: HTMLElement): void {
    if (event.key === 'Escape') {
      if (this.blockTypesOpen()) {
        this.closeBlockTypes(event);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const editor = this.activeEditor();
      editor.focus();
      editor.getExtension(FormattingToolbarExtension)?.store.setState(false);
      return;
    }

    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }

    const buttons = Array.from(toolbar.querySelectorAll('button'));
    const index = buttons.findIndex((button) => button === event.target);
    if (index < 0) {
      return;
    }

    const direction = toolbar.ownerDocument.defaultView?.getComputedStyle(toolbar).direction;
    const step = (event.key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + step + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next].focus();
  }
}
