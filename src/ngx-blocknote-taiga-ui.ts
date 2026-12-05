import {ChangeDetectionStrategy, Component} from '@angular/core';
import {BlockSideMenu} from './block-side-menu';
import {EditorUiScope} from './editor-ui-scope';
import {FormattingToolbar} from './formatting-toolbar';
import {SlashMenu} from './slash-menu';

@Component({
  selector: 'ngx-blocknote-taiga-ui',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [EditorUiScope],
  imports: [SlashMenu, BlockSideMenu, FormattingToolbar],
  template: `
    <ng-content />
    <ngx-blocknote-taiga-slash-menu />
    <ngx-blocknote-taiga-block-side-menu />
    <ngx-blocknote-taiga-formatting-toolbar />
  `,
})
export class NgxBlockNoteTaigaUi {}
