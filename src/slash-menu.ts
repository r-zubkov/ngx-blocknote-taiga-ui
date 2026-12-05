import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  type Signal,
} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {
  type DefaultSuggestionItem,
  filterSuggestionItems,
  getDefaultSlashMenuItems,
  SuggestionMenu,
  type SuggestionMenuState,
} from '@blocknote/core/extensions';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {EditorUiScope} from './editor-ui-scope';

const trigger = '/';
let nextMenuId = 0;
const commandKeys = new Set<DefaultSuggestionItem['key']>([
  'paragraph', 'heading', 'heading_2', 'heading_3', 'heading_4', 'heading_5',
  'heading_6', 'numbered_list', 'bullet_list', 'check_list', 'toggle_list',
  'toggle_heading', 'toggle_heading_2', 'toggle_heading_3',
]);

@Component({
  selector: 'ngx-blocknote-taiga-slash-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      box-sizing: border-box;
      inline-size: min(18rem, calc(100vw - 1rem));
      padding: 0.375rem;
      font: var(--tui-typography-body-m);
      color: var(--tui-text-primary);
    }

    .group, .empty, li {
      padding: 0.375rem 0.625rem;
    }

    .group, .empty {
      color: var(--tui-text-secondary);
    }

    li {
      border-radius: var(--tui-radius-s);
      cursor: pointer;
    }

    li:hover, li[aria-selected="true"] {
      background: var(--tui-background-neutral-1-hover);
    }

    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
  `,
  template: `
    <div [id]="menuId()" role="listbox" aria-label="/" (mousedown)="$event.preventDefault()">
      @for (group of groups(); track group.items[0].key) {
        @if (group.label; as label) {
          <div class="group" aria-hidden="true">{{ label }}</div>
        }
        <ul role="group" [attr.aria-label]="group.label || null">
          @for (item of group.items; track item.key) {
            <li
              role="option"
              [id]="menuId() + '-' + item.key"
              [attr.aria-selected]="item === activeItem()"
              (click)="pick.emit(item)"
            >{{ item.title }}</li>
          }
        </ul>
      }
    </div>
    @if (!items().length) {
      <div class="empty" role="status">{{ editor().dictionary.suggestion_menu.no_items_title }}</div>
    }
  `,
})
class SlashMenuPanel {
  readonly editor = input.required<BlockNoteEditor>();
  readonly items = input.required<DefaultSuggestionItem[]>();
  readonly menuId = input.required<string>();
  readonly activeItem = input<DefaultSuggestionItem>();
  readonly pick = output<DefaultSuggestionItem>();
  protected readonly groups = computed(() => {
    const groups: {label: string | undefined; items: DefaultSuggestionItem[]}[] = [];
    for (const item of this.items()) {
      const previous = groups.at(-1);
      if (previous && previous.label === item.group) {
        previous.items.push(item);
      } else {
        groups.push({label: item.group, items: [item]});
      }
    }
    return groups;
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      const editor = this.editor();
      editor.registerPortalElement(element);
      onCleanup(() => editor.unregisterPortalElement(element));
    });

    afterRenderEffect((onCleanup) => {
      const root = this.editor().domElement;
      if (!root) {
        return;
      }
      const attributes = {
        role: 'combobox',
        'aria-expanded': 'true',
        'aria-controls': this.menuId(),
        'aria-autocomplete': 'list',
      };
      for (const [name, value] of Object.entries(attributes)) {
        onCleanup(setTemporaryAttribute(root, name, value));
      }
    });

    afterRenderEffect((onCleanup) => {
      const item = this.activeItem();
      const root = this.editor().domElement;
      if (!item || !root) {
        return;
      }
      const id = this.menuId() + '-' + item.key;
      onCleanup(setTemporaryAttribute(root, 'aria-activedescendant', id));
      const dropdown = element.closest('tui-dropdown');
      const option = element.querySelector<HTMLElement>('[aria-selected="true"]');
      if (dropdown && option) {
        const optionRect = option.getBoundingClientRect();
        const {top, bottom} = dropdown.getBoundingClientRect();
        dropdown.scrollTop += Math.min(0, optionRect.top - top) +
          Math.max(0, optionRect.bottom - bottom);
      }
    });
  }
}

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

      const commands = getDefaultSlashMenuItems(editor).filter(({key}) => commandKeys.has(key));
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

function setTemporaryAttribute(element: HTMLElement, name: string, value: string): () => void {
  const previous = element.getAttribute(name);
  element.setAttribute(name, value);
  return () => {
    if (element.getAttribute(name) !== value) {
      return;
    }
    if (previous === null) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, previous);
    }
  };
}

function clipAnchor(rect: DOMRect, root: HTMLElement, win: Window): DOMRectReadOnly | undefined {
  const viewport = root.ownerDocument.documentElement;
  if (!root.isConnected || !rect.height) {
    return undefined;
  }

  let top = Math.max(rect.top, 0);
  let bottom = Math.min(rect.bottom, viewport.clientHeight);
  let left = Math.max(rect.left, 0);
  let right = Math.min(rect.left + (rect.width || 1), viewport.clientWidth);
  for (let parent: HTMLElement | null = root; parent && parent !== viewport;
       parent = parent.parentElement) {
    const {overflowX, overflowY} = win.getComputedStyle(parent);
    if (overflowX === 'visible' && overflowY === 'visible') {
      continue;
    }
    const bounds = parent.getBoundingClientRect();
    if (overflowX !== 'visible') {
      const innerLeft = bounds.left + parent.clientLeft;
      left = Math.max(left, innerLeft);
      right = Math.min(right, innerLeft + parent.clientWidth);
    }
    if (overflowY !== 'visible') {
      const innerTop = bounds.top + parent.clientTop;
      top = Math.max(top, innerTop);
      bottom = Math.min(bottom, innerTop + parent.clientHeight);
    }
  }

  return bottom > top && right > left ? new DOMRectReadOnly(left, top, right - left, bottom - top) : undefined;
}
