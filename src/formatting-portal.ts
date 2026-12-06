import {DestroyRef, Directive, ElementRef, inject, Input} from '@angular/core';
import {type BlockNoteEditor} from '@blocknote/core';

@Directive({selector: '[formattingPortal]'})
export class FormattingPortal {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private editor?: BlockNoteEditor;

  @Input({required: true})
  set formattingPortal(editor: BlockNoteEditor) {
    this.editor?.unregisterPortalElement(this.element);
    this.editor = editor;
    editor.registerPortalElement(this.element);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => this.editor?.unregisterPortalElement(this.element));
  }
}
