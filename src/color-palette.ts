import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {LucideCheck} from '@lucide/angular';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {editorColors, themedEditorColor} from './editor-colors';
import {EditorPortal} from './editor-portal';

const colors = ['default', ...editorColors] as const;
const colorStyles = [
  {key: 'textColor', title: 'text_title', channel: 'text'},
  {key: 'backgroundColor', title: 'background_title', channel: 'background'},
] as const;

export type ColorStyle = (typeof colorStyles)[number]['key'];
export type Color = (typeof colors)[number];

@Component({
  selector: 'ngx-blocknote-taiga-color-palette',
  imports: [EditorPortal, LucideCheck, TuiDataList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
    }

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
    <tui-data-list
      [editorPortal]="editor()"
      size="s"
      [attr.role]="null"
    >
      @for (group of groups(); track group.key) {
        <tui-opt-group [label]="dictionary()[group.title]" [attr.aria-label]="dictionary()[group.title]">
          @for (color of colors; track color) {
            <button tuiOption type="button" [attr.role]="menu() ? 'menuitemradio' : 'option'"
              [attr.aria-selected]="menu() ? null : active()[group.key] === color"
              [attr.aria-checked]="menu() ? active()[group.key] === color : null"
              (click)="colorSelected.emit({style: group.key, color})">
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
  `,
})
export class ColorPalette {
  readonly editor = input.required<BlockNoteEditor>();
  readonly active = input.required<Partial<Record<ColorStyle, string>>>();
  readonly menu = input(false);
  readonly colorSelected = output<{style: ColorStyle; color: Color}>();

  protected readonly colors = colors;
  protected readonly groups = computed(() => colorStyles.filter(({key}) => this.active()[key] !== undefined));
  protected readonly dictionary = computed(() => this.editor().dictionary.color_picker);
  protected readonly swatchColor = themedEditorColor;
}
