import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { BlockNoteEditor } from '@blocknote/core';
import { SideMenuExtension } from '@blocknote/core/extensions';
import { en } from '@blocknote/core/locales';
import { NgxBlockNoteComponent } from '@r-zubkov/ngx-blocknote';
import { TuiDropdown, tuiScrollbarOptionsProvider } from '@taiga-ui/core';
import { TUI_ANCHOR_SUPPORT } from '@taiga-ui/core/tokens';
import { NgxBlockNoteTaigaUi } from '../../../src/public-api';

type Anchor = 'Caret' | 'Block' | 'Selection';

@Component({
  selector: 'placement-fixture',
  imports: [NgxBlockNoteComponent, NgxBlockNoteTaigaUi, TuiDropdown],
  providers: [
    { provide: TUI_ANCHOR_SUPPORT, useValue: false },
    tuiScrollbarOptionsProvider({ mode: 'native' }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }

    .placement-scroll {
      inline-size: min(100%, 32rem);
      block-size: 15rem;
      overflow: auto;
      border: 1px solid var(--tui-border-normal);
    }

    ngx-blocknote {
      display: block;
      inline-size: 54rem;
    }

    .placement-anchor {
      position: fixed;
      pointer-events: none;
    }

    .placement-panel {
      inline-size: 10rem;
    }
  `,
  template: `
    @for (kind of kinds; track kind) {
      <button
        type="button"
        [attr.aria-pressed]="mode() === kind"
        (mousedown)="$event.preventDefault()"
        (click)="selectAnchor(kind)"
      >
        {{ kind }}
      </button>
    }
    <div #scroll class="placement-scroll" aria-label="Placement editor scroll area">
      @if (editor(); as editor) {
        <ngx-blocknote [editor]="editor">
          <ngx-blocknote-taiga-ui />
        </ngx-blocknote>
      }
    </div>
    <ng-template #panel>
      <div class="placement-panel" data-testid="placement-panel">{{ mode() }} popup</div>
    </ng-template>
    @if (rect(); as rect) {
      <span
        class="placement-anchor"
        data-testid="placement-anchor"
        [style.left.px]="rect.left"
        [style.top.px]="rect.top"
        [style.width.px]="rect.width || 1"
        [style.height.px]="rect.height"
        [tuiDropdown]="panel"
        [tuiDropdownManual]="true"
      ></span>
    }
  `,
})
export class PlacementFixture {
  private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');
  private readonly destroyRef = inject(DestroyRef);
  private frame = 0;

  protected readonly kinds: readonly Anchor[] = ['Caret', 'Block', 'Selection'];
  protected readonly editor = signal<BlockNoteEditor | null>(null);
  protected readonly mode = signal<Anchor | null>(null);
  protected readonly rect = signal<DOMRect | null>(null, {
    equal: (a, b) =>
      a === b ||
      (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height),
  });

  constructor() {
    afterNextRender(() => {
      this.editor.set(
        BlockNoteEditor.create({
          dictionary: {
            ...en,
            slash_menu: {
              ...en.slash_menu,
              bullet_list: { ...en.slash_menu.bullet_list, group: en.slash_menu.heading.group },
            },
          },
          initialContent: [
            ...Array.from({ length: 20 }, (_, index) => ({
              type: 'paragraph' as const,
              content: `Placement paragraph ${index + 1} with editable text`,
            })),
            { id: 'table', type: 'table', content: { type: 'tableContent', rows: [{ cells: ['Table cell'] }] } },
            { id: 'heading-4', type: 'heading', props: { level: 4 }, content: 'Small heading' },
            { id: 'divider', type: 'divider' },
            { id: 'empty-file', type: 'file' },
            { id: 'file', type: 'file', props: { name: 'Notes', url: '/notes.txt' } },
          ],
        }),
      );
    });
    this.destroyRef.onDestroy(() => {
      if (this.frame) {
        cancelAnimationFrame(this.frame);
      }
    });
  }

  protected selectAnchor(kind: Anchor): void {
    this.mode.set(this.mode() === kind ? null : kind);
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    this.measure();
  }

  private measure(): void {
    const mode = this.mode();
    const editor = this.editor();
    const root = editor?.domElement;
    if (!mode || !editor || !root?.isConnected) {
      this.rect.set(null);
      return;
    }

    const scroll = this.scroll().nativeElement;
    this.rect.set(clipToScrollport(this.readAnchor(mode, editor, root), scroll));
    this.frame = requestAnimationFrame(() => this.measure());
  }

  private readAnchor(mode: Anchor, editor: BlockNoteEditor, root: HTMLElement): DOMRect | null {
    if (mode === 'Block') {
      const state = editor.getExtension(SideMenuExtension)?.store.state;
      if (!state?.show) {
        return null;
      }
      const block = root.querySelector(`[data-id="${CSS.escape(state.blockId)}"]`);
      return block?.getBoundingClientRect() ?? null;
    }

    const selection = root.ownerDocument.getSelection();
    if (
      !selection?.rangeCount ||
      !root.contains(selection.anchorNode) ||
      !root.contains(selection.focusNode)
    ) {
      return null;
    }
    if (mode === 'Selection') {
      return selection.isCollapsed ? null : (editor.getSelectionBoundingBox() ?? null);
    }
    return selection.isCollapsed ? selection.getRangeAt(0).getBoundingClientRect() : null;
  }
}

function clipToScrollport(rect: DOMRect | null, scroll: HTMLElement): DOMRect | null {
  if (!rect?.height) {
    return null;
  }

  const bounds = scroll.getBoundingClientRect();
  const innerLeft = bounds.left + scroll.clientLeft;
  const innerTop = bounds.top + scroll.clientTop;
  const viewport = scroll.ownerDocument.documentElement;
  const left = Math.max(rect.left, innerLeft, 0);
  const top = Math.max(rect.top, innerTop, 0);
  const right = Math.min(rect.right, innerLeft + scroll.clientWidth, viewport.clientWidth);
  const bottom = Math.min(rect.bottom, innerTop + scroll.clientHeight, viewport.clientHeight);

  // A collapsed caret can have zero width.
  return right >= left && bottom > top ? new DOMRect(left, top, right - left, bottom - top) : null;
}
