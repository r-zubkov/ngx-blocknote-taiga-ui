import {ChangeDetectionStrategy, Component} from '@angular/core';
import {EditorUiScope} from './editor-ui-scope';
import {SlashMenu} from './slash-menu';

@Component({
  selector: 'ngx-blocknote-taiga-ui',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [EditorUiScope],
  imports: [SlashMenu],
  template: '<ng-content /><ngx-blocknote-taiga-slash-menu />',
})
export class NgxBlockNoteTaigaUi {}
