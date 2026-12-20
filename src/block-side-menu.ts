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
import {SideMenuExtension, type SideMenuState, SuggestionMenu} from '@blocknote/core/extensions';
import {LucideGripVertical, LucidePlus} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {EditorUiScope} from './editor-ui-scope';
import {EditorPortal} from './editor-portal';

type BlockAction = 'up' | 'down' | 'delete';

@Component({
  selector: 'ngx-blocknote-taiga-block-side-menu',
  imports: [EditorPortal, LucideGripVertical, LucidePlus, TuiButton, TuiDataList, TuiDropdown],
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
        @if (canAdd()) {
          <button
            tuiIconButton
            type="button"
            size="xs"
            appearance="flat-grayscale"
            aria-haspopup="listbox"
            [attr.aria-label]="label()"
            (mousedown)="$event.preventDefault()"
            (click)="addBlock(target.blockId)"
          >
            <svg lucidePlus size="16" aria-hidden="true"></svg>
          </button>
        }
        <button
          tuiIconButton
          type="button"
          size="xs"
          appearance="flat-grayscale"
          [attr.aria-label]="actionsLabel()"
          [tuiDropdown]="actions"
          tuiDropdownRole="menu"
          [tuiDropdownOpen]="!!actionTarget()"
          (tuiDropdownOpenChange)="toggleActions($event, target.blockId)"
          [draggable]="!actionTarget()"
          (dragstart)="startDrag($event, target.blockId)"
          (dragend)="endDrag(activeEditor())"
        >
          <svg lucideGripVertical size="16" aria-hidden="true"></svg>
        </button>
        <ng-template #actions>
          <tui-data-list
            [editorPortal]="activeEditor()"
            size="s"
          >
            <button tuiOption role="menuitem" (click)="runAction('up')">Move up</button>
            <button tuiOption role="menuitem" (click)="runAction('down')">Move down</button>
            <button tuiOption role="menuitem" (click)="runAction('delete')">{{ deleteLabel() }}</button>
          </tui-data-list>
        </ng-template>
      </div>
    }
  `,
})
export class BlockSideMenu {
  protected readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly menu = viewChild<ElementRef<HTMLDivElement>>('menu');
  private readonly readState = signal<(() => SideMenuState | undefined) | undefined>(undefined);
  private readonly documentVersion = signal(0);

  protected readonly label = computed(() => this.activeEditor().dictionary.side_menu.add_block_label);
  protected readonly actionsLabel = computed(() => this.activeEditor().dictionary.side_menu.drag_handle_label);
  protected readonly deleteLabel = computed(() => this.activeEditor().dictionary.drag_handle.delete_menuitem);
  private readonly opened = signal<{editor: BlockNoteEditor; id: string} | undefined>(undefined);
  private dragEditor: BlockNoteEditor | undefined;
  protected readonly actionTarget = computed(() => {
    const opened = this.opened();
    return opened?.editor === this.activeEditor() && opened.id === this.target()?.blockId
      ? opened
      : undefined;
  });
  protected readonly canAdd = computed(() => {
    const editor = this.activeEditor();
    this.documentVersion();
    const target = this.target();
    const block = target && editor.getBlock(target.blockId);
    return !!block && !!editor.getExtension(SuggestionMenu) &&
      (this.canReuse(block) || editor.schema.blockSchema.paragraph?.content === 'inline');
  });
  protected readonly target = computed(() => {
    const editor = this.activeEditor();
    const state = this.scope.injectorFor(editor) && this.readState()?.();
    return state?.show && editor.isEditable ? state : undefined;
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

        const id = target.blockId;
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

      const hide = () => {
        this.closeActions(editor);
        sideMenu.hideMenuIfNotFrozen();
      };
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
          this.endDrag(editor);
          hide();
        }
      });
      editability.observe(root, {attributes: true, attributeFilter: ['contenteditable']});
      const unsubscribe = editor.onChange(() => {
        this.documentVersion.update((version) => version + 1);
        const opened = this.opened();
        if (opened?.editor === editor && !editor.getBlock(opened.id)) {
          hide();
        }
      });

      onCleanup(() => {
        this.endDrag(editor);
        unsubscribe();
        listeners.abort();
        editability.disconnect();
        sideMenu.setMenuElement(undefined);
        editor.unregisterPortalElement(menu);
        this.closeActions(editor, false);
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
        !state?.show || state.blockId !== id || !block) {
      return;
    }

    this.closeActions(editor);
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

  protected toggleActions(open: boolean, id: string): void {
    const editor = this.activeEditor();
    if (!open) {
      this.closeActions(editor);
      return;
    }

    const sideMenu = editor.getExtension(SideMenuExtension);
    if (!this.dragEditor && sideMenu && this.target()?.blockId === id && editor.getBlock(id)) {
      this.opened.set({editor, id});
      sideMenu.freezeMenu();
    }
  }

  protected startDrag(event: DragEvent, id: string): void {
    const editor = this.activeEditor();
    const sideMenu = editor.getExtension(SideMenuExtension);
    if (!event.dataTransfer || this.dragEditor || this.actionTarget() ||
        !sideMenu || this.target()?.blockId !== id || !editor.getBlock(id)) {
      event.preventDefault();
      return;
    }

    this.dragEditor = editor;
    sideMenu.blockDragStart(event, id);
  }

  protected endDrag(editor: BlockNoteEditor): void {
    if (this.dragEditor === editor) {
      this.dragEditor = undefined;
      editor.getExtension(SideMenuExtension)?.blockDragEnd();
    }
  }

  protected runAction(action: BlockAction): void {
    const target = this.actionTarget();
    if (!target || !target.editor.isEditable || !target.editor.getBlock(target.id)) {
      return;
    }

    const {editor, id} = target;
    this.closeActions(editor);
    if (action === 'delete') {
      const selected = editor.getSelection()?.blocks;
      editor.removeBlocks(selected?.some((block) => block.id === id) ? selected : [id]);
    } else if (action === 'up') {
      editor.moveBlocksUp(id);
    } else {
      editor.moveBlocksDown(id);
    }
    editor.focus();
  }

  private closeActions(editor: BlockNoteEditor, restoreFocus = true): void {
    if (this.opened()?.editor === editor) {
      this.opened.set(undefined);
      editor.getExtension(SideMenuExtension)?.unfreezeMenu({restoreFocus});
    }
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
