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
import {getDefaultBlockTypeItems, type DefaultBlockTypeItem} from '@blocknote/core';
import {FormattingToolbarExtension} from '@blocknote/core/extensions';
import {
  LucideChevronDown,
  LucideCode,
  LucideDynamicIcon,
  LucideItalic,
  LucideLetterB,
  LucideStrikethrough,
  LucideUnderline,
} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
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

@Component({
  selector: 'ngx-blocknote-taiga-formatting-toolbar',
  imports: [LucideChevronDown, LucideDynamicIcon, TuiButton, TuiDataList, TuiDropdown],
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
      onCleanup(() => {
        observer.disconnect();
        this.readVisibility.set(undefined);
        this.blockTypesOpen.set(false);
      });
    });

    afterRenderEffect((onCleanup) => {
      const hasControls = this.controls().length || this.blockType();
      const editor = this.activeEditor();
      const root = editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!root || !win || !hasControls) {
        this.anchor.set(undefined);
        return;
      }

      const updateAnchor = () => {
        const rect = editor.getSelectionBoundingBox();
        const anchor = rect && clipAnchor(rect, root, win);
        this.anchor.set(anchor);
        if (!anchor) {
          this.blockTypesOpen.set(false);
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
      const focusToolbar = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && this.blockTypesOpen() && !event.isComposing) {
          this.closeBlockTypes(event);
          return;
        }

        if (event.altKey && event.key === 'F10' && !event.isComposing && this.anchor()) {
          event.preventDefault();
          event.stopPropagation();
          toolbar.querySelector('button')?.focus();
        }
      };
      root.addEventListener('keydown', focusToolbar, true);
      onCleanup(() => {
        root.removeEventListener('keydown', focusToolbar, true);
        editor.unregisterPortalElement(toolbar);
      });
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
