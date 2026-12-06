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
import {
  LucideDynamicIcon,
  LucideHeading1,
  LucideHeading2,
  LucideHeading3,
  LucideHeading4,
  LucideHeading5,
  LucideHeading6,
  LucideList,
  LucideListChecks,
  LucideListCollapse,
  LucideListOrdered,
  LucideListTree,
  LucidePilcrow,
  type LucideIconData,
} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiCell} from '@taiga-ui/core/components/cell';
import {TuiTitle} from '@taiga-ui/core/components/title';
import {TuiAppearance} from '@taiga-ui/core/directives/appearance';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {clipAnchor} from './clip-anchor';
import {EditorUiScope} from './editor-ui-scope';

const trigger = '/';
let nextMenuId = 0;
const commandIcons: Partial<Record<DefaultSuggestionItem['key'], LucideIconData>> = {
  paragraph: LucidePilcrow.icon,
  heading: LucideHeading1.icon,
  heading_2: LucideHeading2.icon,
  heading_3: LucideHeading3.icon,
  heading_4: LucideHeading4.icon,
  heading_5: LucideHeading5.icon,
  heading_6: LucideHeading6.icon,
  numbered_list: LucideListOrdered.icon,
  bullet_list: LucideList.icon,
  check_list: LucideListChecks.icon,
  toggle_list: LucideListTree.icon,
  toggle_heading: LucideListCollapse.icon,
  toggle_heading_2: LucideListCollapse.icon,
  toggle_heading_3: LucideListCollapse.icon,
};

@Component({
  selector: 'ngx-blocknote-taiga-slash-panel',
  imports: [LucideDynamicIcon, TuiAppearance, TuiCell, TuiTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      box-sizing: border-box;
      inline-size: min(22rem, calc(100vw - 1rem));
      padding: 0.375rem;
      font: var(--tui-typography-body-m);
      color: var(--tui-text-primary);
      container-type: inline-size;
    }

    .group, .empty {
      padding: 0.375rem 0.75rem;
      color: var(--tui-text-secondary);
    }

    .group {
      font: var(--tui-typography-ui-s);
    }

    li {
      cursor: pointer;
    }

    .command-icon {
      flex-shrink: 0;
    }

    [tuiTitle] {
      overflow-wrap: anywhere;
    }

    kbd {
      color: var(--tui-text-secondary);
      background: var(--tui-background-neutral-1);
      border-radius: var(--tui-radius-xs);
      padding: 0.125rem 0.375rem;
      font: var(--tui-typography-ui-xs);
      white-space: nowrap;
    }

    @container (width < 17rem) {
      span[tuiAccessories] {
        display: none;
      }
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
            @let id = menuId() + '-' + item.key;
            <li
              class="tui-interactive"
              tuiCell="m"
              tuiAppearance="flat-grayscale"
              role="option"
              [id]="id"
              [tuiAppearanceState]="item === activeItem() ? 'hover' : null"
              [attr.aria-labelledby]="id + '-title'"
              [attr.aria-describedby]="item.subtext ? id + '-description' : null"
              [attr.aria-selected]="item === activeItem()"
              (click)="pick.emit(item)"
            >
              <svg class="command-icon" [lucideIcon]="icons[item.key] ?? null" aria-hidden="true"></svg>
              <span tuiTitle>
                <span class="title" [id]="id + '-title'">{{ item.title }}</span>
                @if (item.subtext) {
                  <span tuiSubtitle [id]="id + '-description'">{{ item.subtext }}</span>
                }
              </span>
              @if (item.badge) {
                <span tuiAccessories><kbd>{{ item.badge }}</kbd></span>
              }
            </li>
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
  protected readonly icons = commandIcons;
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

      const commands = getDefaultSlashMenuItems(editor).filter(({key}) => key in commandIcons);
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
