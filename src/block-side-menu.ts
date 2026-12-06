import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  type BlockInfo,
  type BlockNoteEditor,
  getBlockElementForNode,
  getBlockInfoFromNode,
  getNodeById,
} from '@blocknote/core';
import {SideMenuExtension, SuggestionMenu} from '@blocknote/core/extensions';
import {LucidePlus} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {EditorUiScope} from './editor-ui-scope';

interface HoveredBlock {
  show: boolean;
  block: {id: string; content: unknown};
  referencePos: DOMRect;
}

@Component({
  selector: 'ngx-blocknote-taiga-block-side-menu',
  imports: [LucidePlus, TuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .menu {
      position: fixed;
      inset: 0 auto auto 0;
      translate: -100% -50%;
      z-index: 20;
      display: flex;
      /* Keep the registered menu edge next to the block for BlockNote's hover probe. */
      padding-right: 4px;
    }
  `,
  template: `
    @if (target(); as target) {
      <div
        #menu
        class="menu"
        [style.left.px]="anchor()?.x"
        [style.top.px]="anchor()?.y"
        [style.visibility]="anchor() ? null : 'hidden'"
      >
        <button
          tuiIconButton
          type="button"
          size="xs"
          appearance="flat-grayscale"
          aria-haspopup="listbox"
          [attr.aria-label]="label()"
          (mousedown)="$event.preventDefault()"
          (click)="addBlock(target.block.id)"
        >
          <svg lucidePlus size="16" aria-hidden="true"></svg>
        </button>
      </div>
    }
  `,
})
export class BlockSideMenu {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly menu = viewChild<ElementRef<HTMLDivElement>>('menu');
  private readonly readState = signal<(() => HoveredBlock | undefined) | undefined>(undefined);

  protected readonly label = computed(() => this.activeEditor().dictionary.side_menu.add_block_label);
  protected readonly target = computed(() => {
    const editor = this.activeEditor();
    const state = this.scope.injectorFor(editor) && this.readState()?.();
    return state?.show && editor.isEditable && editor.getExtension(SuggestionMenu) &&
      (this.canReuse(state.block) || editor.schema.blockSchema.paragraph?.content === 'inline')
      ? state
      : undefined;
  });
  protected readonly anchor = signal<{x: number; y: number} | undefined>(undefined, {
    equal: (a, b) => a?.x === b?.x && a?.y === b?.y,
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const sideMenu = editor.getExtension(SideMenuExtension);
      if (!injector || !sideMenu) {
        return;
      }

      this.readState.set(toBlockNoteSignal(sideMenu.store, {injector, selector: (state) => state}));
      onCleanup(() => this.readState.set(undefined));
    });

    afterRenderEffect({
      read: (onCleanup) => {
        const target = this.target();
        const editor = this.activeEditor();
        const root = editor.domElement;
        const win = root?.ownerDocument.defaultView;
        if (!target || !root || !win) {
          return;
        }

        const id = target.block.id;
        const view = editor.prosemirrorView;
        const node = getNodeById(id, view.state.doc);
        const block = node && getBlockElementForNode(view, node.posBeforeNode, id);
        const inline = node && block
          ? getBlockInlineElement(view, block, getBlockInfoFromNode(node.node, node.posBeforeNode))
          : undefined;
        const updateAnchor = () => {
          const rect = block?.getBoundingClientRect() ?? target.referencePos;
          this.anchor.set(getSideMenuAnchor(rect, inline, win));
        };

        updateAnchor();
        const observer = new ResizeObserver(updateAnchor);
        observer.observe(block ?? root);
        if (inline) {
          observer.observe(inline);
        }
        onCleanup(() => {
          observer.disconnect();
          this.anchor.set(undefined);
        });
      },
    });

    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const sideMenu = editor.getExtension(SideMenuExtension);
      const root = editor.domElement;
      const menu = this.menu()?.nativeElement;
      const win = root?.ownerDocument.defaultView;
      if (!sideMenu || !root || !menu || !win || !this.scope.injectorFor(editor)) {
        return;
      }

      sideMenu.setMenuElement(menu);
      editor.registerPortalElement(menu);

      const hide = () => sideMenu.hideMenuIfNotFrozen();
      const listeners = new AbortController();
      const {signal} = listeners;
      root.getRootNode().addEventListener('scroll', (event) => {
        if (event.target instanceof Node && event.target.contains(root)) {
          hide();
        }
      }, {capture: true, signal});
      win.addEventListener('resize', hide, {signal});

      const editability = new MutationObserver(() => {
        if (!editor.isEditable) {
          hide();
        }
      });
      editability.observe(root, {attributes: true, attributeFilter: ['contenteditable']});

      onCleanup(() => {
        listeners.abort();
        editability.disconnect();
        sideMenu.setMenuElement(undefined);
        editor.unregisterPortalElement(menu);
      });
    });
  }

  protected addBlock(id: string): void {
    const editor = this.activeEditor();
    const sideMenu = editor.getExtension(SideMenuExtension);
    const suggestionMenu = editor.getExtension(SuggestionMenu);
    const state = sideMenu?.store.state;
    const block = editor.getBlock(id);
    if (!this.scope.injectorFor(editor) || !editor.isEditable || !suggestionMenu ||
        !state?.show || state.block.id !== id || !block) {
      return;
    }

    if (this.canReuse(block)) {
      editor.setTextCursorPosition(block);
    } else if (editor.schema.blockSchema.paragraph?.content === 'inline') {
      const [paragraph] = editor.insertBlocks([{type: 'paragraph'}], block, 'after');
      editor.setTextCursorPosition(paragraph);
    } else {
      return;
    }

    suggestionMenu.openSuggestionMenu('/');
  }

  private canReuse(block: {content: unknown}): boolean {
    return Array.isArray(block.content) && block.content.length === 0;
  }
}

function getBlockInlineElement(
  view: BlockNoteEditor['prosemirrorView'],
  block: Element,
  info: BlockInfo,
): Element | undefined {
  if (!info.hasContent || (info.contentKind !== 'inline' && info.contentKind !== 'plain') ||
      !info.content.node.inlineContent) {
    return undefined;
  }

  // Use the shallow DOM position at the start of the block's own editable content.
  const {node, offset} = view.domAtPos(info.contentStart, 0);
  if (node.nodeType !== 1 || !block.contains(node) ||
      view.posAtDOM(node, offset) !== info.contentStart) {
    return undefined;
  }

  return node as Element;
}

function getSideMenuAnchor(
  block: DOMRectReadOnly,
  inline: Element | undefined,
  win: Window,
): {x: number; y: number} {
  const x = block.left;
  if (!inline) {
    return {x, y: block.top + Math.min(block.height, 30) / 2};
  }

  const rect = inline.getBoundingClientRect();
  const lineHeight = parseFloat(win.getComputedStyle(inline).lineHeight);
  if (Number.isFinite(lineHeight)) {
    return {x, y: rect.top + lineHeight / 2};
  }

  const range = inline.ownerDocument.createRange();
  range.selectNodeContents(inline);
  const firstLine = range.getClientRects()[0] ?? rect;
  return {x, y: firstLine.top + firstLine.height / 2};
}
