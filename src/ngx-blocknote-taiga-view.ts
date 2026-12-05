import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import type {
  BlockSchema,
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentSchema,
  StyleSchema,
} from '@blocknote/core';
import {
  NgxBlockNoteComponent,
  type NgxBlockNoteChangeEvent,
  type NgxBlockNoteEditor,
  type NgxBlockNoteFocusChangeEvent,
  type NgxBlockNoteSelectionChangeEvent,
} from '@r-zubkov/ngx-blocknote';
import {NgxBlockNoteTaigaUi} from './ngx-blocknote-taiga-ui';

@Component({
  selector: 'ngx-blocknote-taiga-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgxBlockNoteComponent, NgxBlockNoteTaigaUi],
  template: `
    <ngx-blocknote
      [editor]="editor()"
      [editable]="editable()"
      (contentChange)="contentChange.emit($event)"
      (selectionChange)="selectionChange.emit($event)"
      (focusChange)="focusChange.emit($event)"
    >
      <ngx-blocknote-taiga-ui />
    </ngx-blocknote>
  `,
})
export class NgxBlockNoteTaigaView<
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> {
  readonly editor = input.required<NgxBlockNoteEditor<B, I, S>>();
  readonly editable = input<boolean>();
  readonly contentChange = output<NgxBlockNoteChangeEvent<B, I, S>>();
  readonly selectionChange = output<NgxBlockNoteSelectionChangeEvent<B, I, S>>();
  readonly focusChange = output<NgxBlockNoteFocusChangeEvent<B, I, S>>();
}
