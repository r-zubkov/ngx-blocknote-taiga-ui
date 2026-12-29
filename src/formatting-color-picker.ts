import {ChangeDetectionStrategy, Component, input, model, output, viewChild} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDropdown, TuiDropdownOpen} from '@taiga-ui/core/portals/dropdown';
import {themedEditorColor} from './editor-colors';
import {ColorPalette, type Color, type ColorStyle} from './color-palette';

@Component({
  selector: 'ngx-blocknote-taiga-formatting-color-picker',
  imports: [ColorPalette, TuiButton, TuiDropdown],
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
      [tuiDropdownDirection]="null"
      [(tuiDropdownOpen)]="open"
    >
      <span class="swatch" aria-hidden="true"
        [style.color]="swatchColor(active().textColor, 'text')"
        [style.background-color]="swatchColor(active().backgroundColor, 'background')">A</span>
    </button>
    <ng-template #palette>
      <ngx-blocknote-taiga-color-palette
        [editor]="editor()"
        [active]="active()"
        (mousedown)="keepEditorFocus($event)"
        (keydown.escape)="close($event)"
        (colorSelected)="select($event.style, $event.color)"
      />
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
