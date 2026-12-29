import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type Signal,
} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {
  type DefaultSuggestionItem,
  FilePanelExtension,
  filterSuggestionItems,
  getDefaultSlashMenuItems,
  SuggestionMenu,
  type SuggestionMenuState,
} from '@blocknote/core/extensions';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {slashMenuIcons} from './block-type-icons';
import {clipAnchor} from './clip-anchor';
import {EditorUiScope} from './editor-ui-scope';
import {SlashMenuPanel} from './slash-menu-panel';

const trigger = '/';
let nextMenuId = 0;

@Component({
  selector: 'ngx-blocknote-taiga-slash-menu',
  imports: [SlashMenuPanel, TuiDropdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: `
    .anchor {
      position: fixed;
      pointer-events: none;
    }
  `,
  template: `
    @if (menu(); as menu) {
      @if (anchor(); as rect) {
        <span
          class="anchor"
          aria-hidden="true"
          [style.left.px]="rect.left"
          [style.top.px]="rect.top"
          [style.width.px]="rect.width || 1"
          [style.height.px]="rect.height"
          [tuiDropdown]="panel"
          [tuiDropdownMaxHeight]="600"
          [tuiDropdownManual]="true"
          tuiDropdownRole="presentation"
        ></span>
        <ng-template #panel>
          <ngx-blocknote-taiga-slash-panel
            [editor]="menu.editor"
            [items]="items()"
            [menuId]="menuId"
            [activeItem]="activeItem()"
            (pick)="execute($event)"
          />
        </ng-template>
      }
    }
  `,
})
export class SlashMenu {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  protected readonly menuId = `ngx-blocknote-slash-${++nextMenuId}`;
  private readonly activeIndex = signal(0);
  private readonly binding = signal<{
    editor: BlockNoteEditor;
    commands: DefaultSuggestionItem[];
    state: Signal<SuggestionMenuState | undefined>;
  } | undefined>(undefined);

  protected readonly menu = computed(() => {
    const binding = this.binding();
    return binding?.editor === this.activeEditor() && binding.state()
      ? binding
      : undefined;
  });
  private readonly query = computed(() => this.menu()?.state()?.query);
  protected readonly items = computed(() => {
    const menu = this.menu();
    return menu ? filterSuggestionItems(menu.commands, this.query() ?? '') : [];
  });
  protected readonly activeItem = computed(() => this.items()[this.activeIndex()]);
  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined, {
    equal: (a, b) => a === b ||
      (!!a && !!b && a.left === b.left && a.top === b.top &&
        a.width === b.width && a.height === b.height),
  });

  constructor() {
    afterRenderEffect(() => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = editor.getExtension(SuggestionMenu);
      if (!injector || !extension) {
        return;
      }

      extension.addSuggestionMenu({
        triggerCharacter: trigger,
        shouldOpen: ({selection}) => !selection.$from.parent.type.isInGroup('tableContent'),
      });
      const close = () => {
        const state = extension.store.state;
        if (state?.show && state.triggerCharacter === trigger) {
          extension.closeMenu();
        }
      };
      const destroyRef = injector.get(DestroyRef);
      destroyRef.onDestroy(() => {
        this.activeIndex.set(0);
        this.binding.set(undefined);
        extension.removeSuggestionMenu(trigger);
        close();
      });

      const filePanel = editor.getExtension(FilePanelExtension);
      const commands = getDefaultSlashMenuItems(editor).filter(({key}) =>
        key in slashMenuIcons && (filePanel || !['image', 'video', 'audio', 'file'].includes(key)));
      const state = toBlockNoteSignal(extension.store, {
        injector,
        selector: (value) => value?.show && value.triggerCharacter === trigger ? value : undefined,
      });
      this.binding.set({editor, commands, state});

      let lastMatchingQueryLength = 0;
      // Process each query before Angular coalesces updates into a render.
      destroyRef.onDestroy(extension.store.subscribe(({currentVal, prevVal}) => {
        if (!prevVal?.show || !currentVal?.show || currentVal.query !== prevVal.query ||
            currentVal.triggerCharacter !== prevVal.triggerCharacter) {
          this.activeIndex.set(0);
        }
        if (!currentVal?.show || currentVal.triggerCharacter !== trigger) {
          lastMatchingQueryLength = 0;
          // BlockNote hides the popup in read-only mode but keeps its query active.
          if (!prevVal?.show || prevVal.triggerCharacter !== trigger || editor.isEditable) {
            return;
          }
        } else if (filterSuggestionItems(commands, currentVal.query).length) {
          lastMatchingQueryLength = currentVal.query.length;
          return;
        } else if (currentVal.query.length - lastMatchingQueryLength <= 3) {
          return;
        }
        // Close after the editor finishes dispatching the current update.
        queueMicrotask(() => {
          if (!destroyRef.destroyed && extension.store.state === currentVal) {
            extension.closeMenu();
          }
        });
      }));
    });

    afterRenderEffect((onCleanup) => {
      const root = this.menu()?.editor.domElement;
      if (root) {
        root.addEventListener('keydown', this.handleKeyDown, true);
        onCleanup(() => root.removeEventListener('keydown', this.handleKeyDown, true));
      }
    });

    afterRenderEffect((onCleanup) => {
      const menu = this.menu();
      const root = menu?.editor.domElement;
      const rect = menu?.state()?.referencePos;
      const win = root?.ownerDocument.defaultView;
      if (!menu || !root || !rect || !win) {
        this.anchor.set(undefined);
        return;
      }

      const updateAnchor = () => this.anchor.set(clipAnchor(rect, root, win));
      updateAnchor();
      win.addEventListener('resize', updateAnchor);
      onCleanup(() => win.removeEventListener('resize', updateAnchor));
    });
  }

  protected execute(item: DefaultSuggestionItem): void {
    const extension = this.menu()?.editor.getExtension(SuggestionMenu);
    if (!extension || !this.anchor() || !this.items().includes(item)) {
      return;
    }
    extension.closeMenu();
    extension.clearQuery();
    item.onItemClick();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const menu = this.menu();
    // IMEs can report the legacy process key code while confirming composition.
    if (!menu || event.isComposing || event.keyCode === 229 ||
        (!this.anchor() && event.key !== 'Escape')) {
      return;
    }
    const items = this.items();
    const count = items.length;
    switch (event.key) {
      case 'ArrowUp':
        this.activeIndex.update((index) => (index + count - 1) % (count || 1));
        break;
      case 'ArrowDown':
        this.activeIndex.update((index) => (index + 1) % (count || 1));
        break;
      case 'PageUp':
        this.activeIndex.set(0);
        break;
      case 'PageDown':
        this.activeIndex.set(Math.max(0, count - 1));
        break;
      case 'Enter':
        if (count) {
          this.execute(items[this.activeIndex()]);
        }
        break;
      case 'Escape':
        menu.editor.getExtension(SuggestionMenu)?.closeMenu();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
}
