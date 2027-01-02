import {ChangeDetectionStrategy, Component, ViewEncapsulation} from '@angular/core';
import {BlockSideMenu} from './block-side-menu';
import {EditorUiScope} from './editor-ui-scope';
import {FilePanel} from './file-panel';
import {FormattingToolbar} from './formatting-toolbar';
import {LinkToolbar} from './link-toolbar';
import {SlashMenu} from './slash-menu';
import {TableHandles} from './table-handles';

@Component({
  selector: 'ngx-blocknote-taiga-ui',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './editor-colors.css',
  providers: [EditorUiScope],
  imports: [SlashMenu, BlockSideMenu, FormattingToolbar, LinkToolbar, FilePanel, TableHandles],
  template: `
    <ng-content />
    <ngx-blocknote-taiga-slash-menu />
    <ngx-blocknote-taiga-block-side-menu />
    <ngx-blocknote-taiga-table-handles />
    <ngx-blocknote-taiga-formatting-toolbar />
    <ngx-blocknote-taiga-link-toolbar />
    <ngx-blocknote-taiga-file-panel />
  `,
})
export class NgxBlockNoteTaigaUi {}
