import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  type Signal,
} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {
  type DefaultSuggestionItem,
  filterSuggestionItems,
  getDefaultSlashMenuItems,
  SuggestionMenu,
} from '@blocknote/core/extensions';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {EditorUiScope} from './editor-ui-scope';

const trigger = '/';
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

    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
  `,
  template: `
    @for (group of groups(); track group[0]) {
      @if (group[0]; as label) {
        <div class="group" aria-hidden="true">{{ label }}</div>
      }
      <ul [attr.aria-label]="group[0] || null">
        @for (item of group[1]; track item.key) {
          <li>{{ item.title }}</li>
        }
      </ul>
    } @empty {
      <div class="empty" role="status">{{ editor().dictionary.suggestion_menu.no_items_title }}</div>
    }
  `,
})
class SlashMenuPanel {
  readonly editor = input.required<BlockNoteEditor>();
  readonly items = input.required<DefaultSuggestionItem[]>();
  protected readonly groups = computed(() => {
    const groups = new Map<string | undefined, DefaultSuggestionItem[]>();
    for (const item of this.items()) {
      const group = groups.get(item.group) ?? [];
      group.push(item);
      groups.set(item.group, group);
    }
    return [...groups];
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      const editor = this.editor();
      editor.registerPortalElement(element);
      onCleanup(() => editor.unregisterPortalElement(element));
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
      width: 1px;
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
          [style.height.px]="rect.height"
          [tuiDropdown]="panel"
          [tuiDropdownManual]="true"
          tuiDropdownRole="presentation"
        ></span>
        <ng-template #panel>
          <ngx-blocknote-taiga-slash-panel [editor]="menu.editor" [items]="items()" />
        </ng-template>
      }
    }
  `,
})
export class SlashMenu {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly binding = signal<{
    editor: BlockNoteEditor;
    commands: DefaultSuggestionItem[];
    query: Signal<string | undefined>;
    close: () => void;
  } | undefined>(undefined);

  protected readonly menu = computed(() => {
    const binding = this.binding();
    return binding?.editor === this.activeEditor() && binding.query() !== undefined
      ? binding
      : undefined;
  });
  protected readonly items = computed(() => {
    const menu = this.menu();
    return menu ? filterSuggestionItems(menu.commands, menu.query() ?? '') : [];
  });
  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined, {
    equal: (a, b) => a === b ||
      (!!a && !!b && a.left === b.left && a.top === b.top && a.height === b.height),
  });

  constructor() {
    afterRenderEffect(() => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = editor.getExtension(SuggestionMenu);
      if (!injector || !extension) {
        return;
      }

      extension.addSuggestionMenu({triggerCharacter: trigger});
      const close = () => {
        const state = extension.store.state;
        if (state?.show && state.triggerCharacter === trigger) {
          extension.closeMenu();
        }
      };
      injector.get(DestroyRef).onDestroy(() => {
        this.binding.set(undefined);
        extension.removeSuggestionMenu(trigger);
        close();
      });

      this.binding.set({
        editor,
        commands: getDefaultSlashMenuItems(editor).filter(({key}) => commandKeys.has(key)),
        query: toBlockNoteSignal(extension.store, {
          injector,
          selector: (state) => state?.show && state.triggerCharacter === trigger
            ? state.query
            : undefined,
        }),
        close,
      });
    });

    afterRenderEffect((onCleanup) => {
      const menu = this.menu();
      const win = menu?.editor.domElement?.ownerDocument.defaultView;
      if (!menu || !win) {
        return;
      }

      let frame = 0;
      const measure = () => {
        if (!menu.editor.isEditable) {
          this.anchor.set(undefined);
          menu.close();
          return;
        }
        this.anchor.set(readCaret(menu.editor.domElement, win));
        frame = win.requestAnimationFrame(measure);
      };
      onCleanup(() => {
        win.cancelAnimationFrame(frame);
        this.anchor.set(undefined);
      });
      measure();
    });
  }
}

function readCaret(root: HTMLElement | undefined, win: Window): DOMRectReadOnly | undefined {
  const document = root?.ownerDocument;
  const selection = document?.getSelection();
  const node = selection?.anchorNode;
  if (!root?.isConnected || !document || !selection?.rangeCount ||
      !selection.isCollapsed || !node || !root.contains(node)) {
    return undefined;
  }

  // The extension's rectangle follows the trigger; the selection follows the typed query.
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  if (!rect.height || rect.left < 0 || rect.left >= document.documentElement.clientWidth) {
    return undefined;
  }

  let top = Math.max(rect.top, 0);
  let bottom = Math.min(rect.bottom, document.documentElement.clientHeight);
  for (let parent = node.parentElement; parent && parent !== document.documentElement;
       parent = parent.parentElement) {
    const {overflowX, overflowY} = win.getComputedStyle(parent);
    if (overflowX === 'visible' && overflowY === 'visible') {
      continue;
    }
    const bounds = parent.getBoundingClientRect();
    const left = bounds.left + parent.clientLeft;
    if (overflowX !== 'visible' && (rect.left < left || rect.left >= left + parent.clientWidth)) {
      return undefined;
    }
    if (overflowY !== 'visible') {
      const innerTop = bounds.top + parent.clientTop;
      top = Math.max(top, innerTop);
      bottom = Math.min(bottom, innerTop + parent.clientHeight);
    }
  }

  return bottom > top ? new DOMRectReadOnly(rect.left, top, rect.width, bottom - top) : undefined;
}
