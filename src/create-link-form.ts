import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';
import {ShowSelectionExtension} from '@blocknote/core/extensions';
import {LucideLink} from '@lucide/angular';
import {TuiInputDirective} from '@taiga-ui/core/components/input';
import {TuiTextfieldComponent, TuiTextfieldOptionsDirective} from '@taiga-ui/core/components/textfield';
import {toolbarFormStyles} from './toolbar-form-styles';

const linkHighlight = 'ngx-blocknote-taiga-create-link';

@Component({
  selector: 'form[ngxBlockNoteCreateLinkForm]',
  imports: [LucideLink, TuiInputDirective, TuiTextfieldComponent, TuiTextfieldOptionsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'toolbar-form',
    '[attr.aria-label]': 'target().editor.dictionary.formatting_toolbar.link.tooltip',
    '(submit)': 'submit($event)',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [toolbarFormStyles],
  template: `
    <div class="toolbar-form-field">
      <tui-textfield tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
        <input #url tuiInput type="text" inputmode="url" name="url" required
          enterkeyhint="go"
          [attr.aria-label]="target().editor.dictionary.link_toolbar.form.url_placeholder"
          [placeholder]="target().editor.dictionary.link_toolbar.form.url_placeholder"
          [value]="target().url" (input)="url.setCustomValidity('')" />
      </tui-textfield>
      <svg lucideLink size="16" aria-hidden="true"></svg>
    </div>
  `,
})
export class CreateLinkForm {
  readonly target = input.required<{editor: BlockNoteEditor; url: string}>();
  readonly trigger = input.required<HTMLButtonElement>();
  readonly urlSubmit = output<HTMLInputElement>();
  readonly dismiss = output<'escape' | 'outside'>();

  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly urlInput = viewChild.required<ElementRef<HTMLInputElement>>('url');

  constructor() {
    afterRenderEffect((onCleanup) => {
      const {editor} = this.target();
      const trigger = this.trigger();
      const form = this.form;
      const input = this.urlInput().nativeElement;
      editor.registerPortalElement(form);
      const highlight = editor.getExtension(ShowSelectionExtension);
      highlight?.showSelection(true, linkHighlight);
      const dismissOnOutsidePointer = (event: PointerEvent) => {
        const path = event.composedPath();
        if (!path.includes(form) && !path.includes(trigger)) {
          this.dismiss.emit('outside');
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

  protected submit(event: Event): void {
    event.preventDefault();
    this.urlSubmit.emit(this.urlInput().nativeElement);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      this.dismiss.emit('escape');
    }
  }
}
