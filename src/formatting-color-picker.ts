import {ChangeDetectionStrategy, Component, computed, input, model, output, viewChild} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {LucideCheck} from '@lucide/angular';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {TuiDropdown, TuiDropdownOpen} from '@taiga-ui/core/portals/dropdown';
import {editorColors, themedEditorColor} from './editor-colors';
import {EditorPortal} from './editor-portal';

const colors = ['default', ...editorColors] as const;
const colorStyles = [
  {key: 'textColor', title: 'text_title', channel: 'text'},
  {key: 'backgroundColor', title: 'background_title', channel: 'background'},
] as const;

export type ColorStyle = (typeof colorStyles)[number]['key'];
type Color = (typeof colors)[number];

@Component({
  selector: 'ngx-blocknote-taiga-formatting-color-picker',
  imports: [EditorPortal, LucideCheck, TuiButton, TuiDataList, TuiDropdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .swatch {
      display: inline-grid;
      place-items: center;
      inline-size: 1rem;
      block-size: 1rem;
      flex: none;
      border-radius: 0.1875rem;
      box-shadow: inset 0 0 0 1px var(--tui-border-normal);
      font-size: 0.75rem;
      font-weight: 500;
    }

    .label {
      flex: 1;
    }

    tui-data-list {
      min-inline-size: 9rem;
      max-block-size: min(22rem, 55dvh);
      overflow: auto;
    }
  `],
  template: `
    <button
      #trigger
      tuiIconButton
      type="button"
      size="xs"
      appearance="flat-grayscale"
      [attr.tabindex]="tabIndex()"
      [attr.aria-label]="editor().dictionary.formatting_toolbar.colors.tooltip"
      [title]="editor().dictionary.formatting_toolbar.colors.tooltip"
      [tuiDropdown]="palette"
      [(tuiDropdownOpen)]="open"
    >
      <span class="swatch" aria-hidden="true"
        [style.color]="swatchColor(active().textColor, 'text')"
        [style.background-color]="swatchColor(active().backgroundColor, 'background')">A</span>
    </button>
    <ng-template #palette>
      <tui-data-list
        [editorPortal]="editor()"
        size="s"
        (mousedown)="keepEditorFocus($event)"
        (keydown.escape)="close($event)"
      >
        @for (group of groups(); track group.key) {
          <tui-opt-group [label]="dictionary()[group.title]" [attr.aria-label]="dictionary()[group.title]">
            @for (color of colors; track color) {
              <button tuiOption type="button" [attr.aria-selected]="active()[group.key] === color"
                (click)="select(group.key, color)">
                <span class="swatch" aria-hidden="true"
                  [style.color]="group.channel === 'text' ? swatchColor(color, 'text') : null"
                  [style.background-color]="group.channel === 'background' ? swatchColor(color, 'background') : null">A</span>
                <span class="label">{{ dictionary().colors[color] }}</span>
                @if (active()[group.key] === color) {
                  <svg lucideCheck size="14" aria-hidden="true"></svg>
                }
              </button>
            }
          </tui-opt-group>
        }
      </tui-data-list>
    </ng-template>
  `,
})
export class FormattingColorPicker {
  readonly editor = input.required<BlockNoteEditor>();
  readonly active = input.required<Partial<Record<ColorStyle, string>>>();
  readonly tabIndex = input(-1);
  readonly open = model(false);
  readonly colorSelected = output<{style: ColorStyle; color: Color}>();
  private readonly dropdown = viewChild.required('trigger', {read: TuiDropdownOpen});
  protected readonly colors = colors;
  protected readonly groups = computed(() => colorStyles.filter(({key}) => this.active()[key] !== undefined));
  protected readonly dictionary = computed(() => this.editor().dictionary.color_picker);
  protected readonly swatchColor = themedEditorColor;

  close(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dropdown().toggle(false);
  }

  protected keepEditorFocus(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  protected select(style: ColorStyle, color: Color): void {
    this.open.set(false);
    this.colorSelected.emit({style, color});
  }
}
