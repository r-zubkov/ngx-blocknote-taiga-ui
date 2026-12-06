import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {type DefaultSuggestionItem} from '@blocknote/core/extensions';
import {LucideDynamicIcon, type LucideIconData} from '@lucide/angular';
import {TuiCell} from '@taiga-ui/core/components/cell';
import {TuiTitle} from '@taiga-ui/core/components/title';
import {TuiAppearance} from '@taiga-ui/core/directives/appearance';
import {blockTypeIcons} from './block-type-icons';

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
export class SlashMenuPanel {
  readonly editor = input.required<BlockNoteEditor>();
  readonly items = input.required<DefaultSuggestionItem[]>();
  readonly menuId = input.required<string>();
  readonly activeItem = input<DefaultSuggestionItem>();
  readonly pick = output<DefaultSuggestionItem>();
  protected readonly icons: Partial<Record<DefaultSuggestionItem['key'], LucideIconData>> = blockTypeIcons;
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
