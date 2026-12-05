import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {EditorUiScope} from './editor-ui-scope';

@Component({
  selector: 'ngx-blocknote-taiga-ui',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [EditorUiScope],
  template: '<ng-content />',
})
export class NgxBlockNoteTaigaUi {
  constructor() {
    inject(EditorUiScope);
  }
}
