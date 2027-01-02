import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import {
  EMPTY_CELL_HEIGHT, EMPTY_CELL_WIDTH, getColspan, getRowspan, mapTableCell,
  type Block, type BlockNoteEditor,
} from '@blocknote/core';
import {TableHandlesExtension, type TableHandlesState} from '@blocknote/core/extensions';
import {LucideChevronDown, LucideGripHorizontal, LucideGripVertical, LucidePlus} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {ColorPalette, type ColorStyle} from './color-palette';
import {EditorPortal} from './editor-portal';
import {EditorUiScope} from './editor-ui-scope';

type Handle = 'row' | 'column' | 'cell';
type Axis = 'row' | 'column';
type Edge = 'rows' | 'columns';
type Table = Extract<Block, {type: 'table'}>;
type Extension = ReturnType<ReturnType<typeof TableHandlesExtension>>;
type Target = TableHandlesState & {rowIndex: number; colIndex: number; referencePosCell: DOMRect};

@Component({
  selector: 'ngx-blocknote-taiga-table-handles',
  imports: [ColorPalette, EditorPortal, LucideChevronDown, LucideGripHorizontal, LucideGripVertical,
    LucidePlus, TuiButton, TuiDataList, TuiDropdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .handle, .extend {
      position: fixed;
      z-index: 10;
      box-sizing: border-box;
      background: var(--tui-background-base-alt);
      color: var(--tui-text-secondary);
    }

    .handle {
      border: 1px solid var(--tui-border-normal);
      translate: -50% -50%;
      width: 18px;
      height: 26px;
      min-width: 0;
      min-height: 0;
      padding: 0;
    }

    .handle.column {
      width: 26px;
      height: 18px;
    }

    .handle.cell {
      width: 22px;
      height: 16px;
    }

    .handle[draggable=true] {
      cursor: grab;
    }

    .extend {
      border: 0;
      height: 18px;
      width: 18px;
      min-width: 0;
      min-height: 0;
      padding: 0;
      touch-action: none;
      cursor: row-resize;
    }

    .extend.columns {
      cursor: col-resize;
    }
  `,
  template: `
    @if (state(); as state) {
      <div [editorPortal]="activeEditor()" (keydown.escape)="dismiss($event)">
        @for (handle of handles(); track handle.kind) {
          <button #trigger tuiIconButton type="button" size="xs" appearance="table-handle"
            class="handle" [class.column]="handle.kind === 'column'" [class.cell]="handle.kind === 'cell'"
            [style.left.px]="handle.x" [style.top.px]="handle.y"
            [attr.aria-label]="handle.label" aria-haspopup="menu" aria-keyshortcuts="Alt+Shift+F10"
            [attr.aria-description]="handle.kind === 'row' ? labels().add_above_menuitem :
              handle.kind === 'column' ? labels().add_left_menuitem : null"
            [attr.aria-expanded]="opened() === handle.kind"
            [draggable]="handle.draggable && !opened()"
            (click)="focusMenu.set($event.detail === 0)"
            (dragstart)="startDrag($event, handle.kind)" (dragend)="endDrag()"
            [tuiDropdown]="menu" tuiDropdownRole="menu" tuiDropdownSided tuiDropdownAlign="center"
            [tuiDropdownOpen]="opened() === handle.kind"
            (tuiDropdownOpenChange)="toggle(handle.kind, $event)">
            @switch (handle.kind) {
              @case ('row') { <svg lucideGripVertical size="16" aria-hidden="true"></svg> }
              @case ('column') { <svg lucideGripHorizontal size="16" aria-hidden="true"></svg> }
              @case ('cell') { <svg lucideChevronDown size="12" aria-hidden="true"></svg> }
            }
          </button>
          <ng-template #menu>
            <tui-data-list #menuList size="s" [editorPortal]="activeEditor()" (keydown.escape)="dismiss($event)">
              @if (handle.kind === 'cell') {
                @if (canSplit()) {
                  <button tuiOption role="menuitem" (click)="split()">{{ labels().split_cell_menuitem }}</button>
                }
              } @else {
                <button tuiOption role="menuitem" (click)="remove(handle.kind)">{{ handle.label }}</button>
                <button tuiOption role="menuitem" (click)="add(handle.kind, false)">
                  {{ handle.kind === 'row' ? labels().add_above_menuitem : labels().add_left_menuitem }}
                </button>
                <button tuiOption role="menuitem" (click)="add(handle.kind, true)">
                  {{ handle.kind === 'row' ? labels().add_below_menuitem : labels().add_right_menuitem }}
                </button>
                @if (header(); as header) {
                  <button tuiOption role="menuitemcheckbox" [attr.aria-checked]="header.checked"
                    (click)="toggleHeader(handle.kind)">{{ header.label }}</button>
                }
              }
              @if (colors(); as active) {
                <button tuiOption role="menuitem" aria-haspopup="menu" [tuiDropdown]="palette"
                  tuiDropdownSided tuiDropdownRole="menu" [(tuiDropdownOpen)]="colorsOpen">
                  {{ activeEditor().dictionary.drag_handle.colors_menuitem }}
                </button>
                <ng-template #palette>
                  <ngx-blocknote-taiga-color-palette [editor]="activeEditor()" [active]="active" [menu]="true"
                    (keydown.escape)="dismiss($event)"
                    (colorSelected)="setColor($event.style, $event.color)" />
                </ng-template>
              }
            </tui-data-list>
          </ng-template>
        }
        @for (edge of edges(); track edge.axis) {
          <button tuiIconButton type="button" size="xs" appearance="table-handle" class="extend"
            [class.columns]="edge.axis === 'columns'"
            [style.left.px]="edge.x" [style.top.px]="edge.y" [style.width.px]="edge.width"
            [style.height.px]="edge.height" [attr.aria-label]="edge.label"
            (pointerdown)="startResize($event, edge.axis)" (pointermove)="resize($event)"
            (lostpointercapture)="stopResize()" (click)="extend($event, edge.axis)">
            <svg lucidePlus size="14" aria-hidden="true"></svg>
          </button>
        }
      </div>
    }
  `,
})
export class TableHandles {
  protected readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  protected readonly focusMenu = signal(false);
  private readonly menuList = viewChild('menuList', {read: ElementRef});
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly readState = signal<(() => TableHandlesState | undefined) | undefined>(undefined);
  private readonly extension = computed(() => this.activeEditor().getExtension(TableHandlesExtension));
  protected readonly opened = signal<Handle | undefined>(undefined);
  protected readonly colorsOpen = signal(false);
  private readonly resizing = signal<Edge | undefined>(undefined);
  protected readonly labels = computed(() => this.activeEditor().dictionary.table_handle);
  protected readonly state = computed(() => {
    const editor = this.activeEditor();
    const state = this.scope.injectorFor(editor) && this.readState()?.();
    return state?.show && editor.isEditable ? state : undefined;
  });
  private readonly tableWrapper = computed(() => this.state()?.widgetContainer?.closest('.tableWrapper'));
  private readonly rowButtonTableBounds = linkedSignal(() => this.state()?.referencePosTable);
  private readonly target = computed((): Target | undefined => {
    const state = this.state();
    if (state?.referencePosCell && state.rowIndex !== undefined && state.colIndex !== undefined &&
        state.block.content.rows[state.rowIndex]?.cells[state.colIndex] !== undefined) {
      return {...state, rowIndex: state.rowIndex, colIndex: state.colIndex, referencePosCell: state.referencePosCell};
    }
    return undefined;
  });
  protected readonly rtl = computed(() => {
    const container = this.state()?.widgetContainer;
    return !!container && getComputedStyle(container).direction === 'rtl';
  });
  private readonly cell = computed(() => {
    const target = this.target();
    return target && mapTableCell(target.block.content.rows[target.rowIndex].cells[target.colIndex]);
  });
  protected readonly canSplit = computed(() => {
    const cell = this.cell();
    return !!cell && this.activeEditor().settings.tables.splitCells &&
      (getRowspan(cell) > 1 || getColspan(cell) > 1);
  });
  protected readonly handles = computed(() => {
    const target = this.target();
    const extension = this.extension();
    if (!target || !extension || this.resizing()) {
      return [];
    }

    const {block, rowIndex, colIndex, draggingState, referencePosCell: cell, referencePosTable: table} = target;
    const rtl = this.rtl();
    const labels = this.labels();
    const settings = this.activeEditor().settings.tables;
    const handles: {kind: Handle; label: string; x: number; y: number; draggable: boolean}[] = [
      {
        kind: 'row', label: labels.delete_row_menuitem,
        x: rtl ? table.right : table.left,
        y: draggingState?.draggedCellOrientation === 'row' ? draggingState.mousePos : cell.top + cell.height / 2,
        draggable: extension.getCellsAtRowHandle(block, rowIndex).every(({cell}) => getRowspan(cell) === 1),
      },
      {
        kind: 'column', label: labels.delete_column_menuitem,
        x: draggingState?.draggedCellOrientation === 'col' ? draggingState.mousePos : cell.left + cell.width / 2,
        y: table.top,
        draggable: extension.getCellsAtColumnHandle(block, colIndex).every(({cell}) => getColspan(cell) === 1),
      },
    ];
    if (this.canSplit() || settings.cellTextColor || settings.cellBackgroundColor) {
      handles.push({
        kind: 'cell', label: this.canSplit() ? labels.split_cell_menuitem : this.activeEditor().dictionary.drag_handle.colors_menuitem,
        x: rtl ? cell.left + 12 : cell.right - 12, y: cell.top + 8, draggable: false,
      });
    }
    const visible = draggingState ? draggingState.draggedCellOrientation === 'row' ? 'row' : 'column' : this.opened();
    return visible ? handles.filter(({kind}) => kind === visible) : handles;
  });
  protected readonly edges = computed(() => {
    const state = this.state();
    if (!state || this.opened() || state.draggingState) {
      return [];
    }
    const table = state.referencePosTable;
    const rtl = this.rtl();
    const edges: {axis: Edge; x: number; y: number; width: number; height: number; label: string}[] = [];
    if (state.showAddOrRemoveRowsButton) {
      const bounds = this.rowButtonTableBounds() ?? table;
      const viewport = this.tableWrapper()?.getBoundingClientRect() ?? bounds;
      const left = Math.max(bounds.left, viewport.left);
      const right = Math.min(bounds.right, viewport.right);
      if (right > left) {
        edges.push({
          axis: 'rows', x: left, y: bounds.bottom + 4, width: right - left, height: 18,
          label: this.labels().add_below_menuitem,
        });
      }
    }
    if (state.showAddOrRemoveColumnsButton) {
      edges.push({
        axis: 'columns', x: rtl ? table.left - 18 - 4 : table.right + 4, y: table.top, width: 18, height: table.height,
        label: rtl ? this.labels().add_left_menuitem : this.labels().add_right_menuitem,
      });
    }
    return edges.filter(edge => !this.resizing() || this.resizing() === edge.axis);
  });
  protected readonly header = computed(() => {
    const target = this.target();
    const editor = this.activeEditor();
    if (!target || !editor.settings.tables.headers) {
      return;
    }
    if (this.opened() === 'row' && target.rowIndex === 0) {
      return {label: editor.dictionary.drag_handle.header_row_menuitem, checked: !!target.block.content.headerRows};
    }
    if (this.opened() === 'column' && target.colIndex === 0) {
      return {label: editor.dictionary.drag_handle.header_column_menuitem, checked: !!target.block.content.headerCols};
    }
    return undefined;
  });
  private readonly cells = computed(() => {
    const target = this.target();
    const extension = this.extension();
    if (!target || !extension || !this.opened()) {
      return [];
    }
    const {block, rowIndex, colIndex} = target;
    if (this.opened() === 'row') {
      return extension.getCellsAtRowHandle(block, rowIndex);
    }
    if (this.opened() === 'column') {
      return extension.getCellsAtColumnHandle(block, colIndex);
    }
    return [{row: rowIndex, col: colIndex, cell: this.cell()!}];
  });
  protected readonly colors = computed(() => {
    const first = this.cells()[0]?.cell;
    const settings = this.activeEditor().settings.tables;
    return first && (settings.cellTextColor || settings.cellBackgroundColor) ? {
      textColor: settings.cellTextColor ? first.props.textColor : undefined,
      backgroundColor: settings.cellBackgroundColor ? first.props.backgroundColor : undefined,
    } : undefined;
  });
  private keyboardFocus = false;
  private frozen?: Extension;
  private dragging?: Extension;
  private resizeStart?: {block: Table; position: number; minimum: number; original: number};
  private resized = false;

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = this.extension();
      const root = editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!injector || !extension || !root || !win) {
        return;
      }

      this.readState.set(toBlockNoteSignal(extension.store, {injector, selector: state => state}));
      const listeners = new AbortController();
      const {signal} = listeners;
      const hide = () => {
        this.endDrag();
        this.stopResize();
        this.close();
        if (extension.store.state) {
          extension.hideHandlesIfNotFrozen();
        }
      };
      root.getRootNode().addEventListener('scroll', event => {
        const wrapper = this.tableWrapper();
        if (wrapper && event.target === wrapper && this.state()?.showAddOrRemoveRowsButton) {
          // Horizontal scrolling can move the table without triggering a Core mousemove update.
          this.rowButtonTableBounds.set(wrapper.querySelector('tbody')?.getBoundingClientRect());
        } else if (event.target instanceof Node && event.target.contains(root)) {
          hide();
        }
      }, {capture: true, signal});
      win.addEventListener('resize', hide, {signal});
      root.addEventListener('keydown', event => this.focusHandles(event, editor), {capture: true, signal});
      const unsubscribe = editor.onEditableChange(editable => {
        if (!editable) {
          hide();
        }
      });
      onCleanup(() => {
        listeners.abort();
        unsubscribe();
        hide();
        this.readState.set(undefined);
      });
    });

    afterRenderEffect(() => {
      const menu: HTMLElement | undefined = this.menuList()?.nativeElement;
      if (menu && this.focusMenu() && this.opened()) {
        this.focusMenu.set(false);
        menu.querySelector('button')?.focus({preventScroll: true});
      }
      if (!this.state() && this.resizing()) {
        this.stopResize();
      }
      if (!this.target() && this.opened()) {
        this.close();
      }
      const trigger = this.trigger()?.nativeElement;
      if (this.keyboardFocus && trigger) {
        this.keyboardFocus = false;
        trigger.focus({preventScroll: true});
      }
    });
  }

  private focusHandles(event: KeyboardEvent, editor: BlockNoteEditor): void {
    if (!editor.isEditable || event.isComposing || event.key !== 'F10' || !event.altKey || !event.shiftKey) {
      return;
    }
    const {node} = editor.prosemirrorView.domAtPos(editor.prosemirrorState.selection.from);
    const cell = (node instanceof Element ? node : node.parentElement)?.closest('td, th');
    if (!cell || !editor.domElement?.contains(cell)) {
      return;
    }

    // Core resolves the target table from its mousemove listener, including for menu commands.
    cell.dispatchEvent(new MouseEvent('mousemove', {bubbles: true}));
    if (this.target()?.block.id === editor.getTextCursorPosition().block.id) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.keyboardFocus = true;
      const trigger = this.trigger()?.nativeElement;
      if (trigger) {
        trigger.focus({preventScroll: true});
        this.keyboardFocus = false;
      }
    }
  }

  protected toggle(kind: Handle, open: boolean): void {
    const extension = this.extension();
    if (open && this.target() && extension) {
      extension.freezeHandles();
      this.frozen = extension;
      this.opened.set(kind);
    } else if (!open && this.opened() === kind) {
      this.close();
      this.activeEditor().focus();
    }
  }

  private close(): void {
    this.focusMenu.set(false);
    this.keyboardFocus = false;
    this.colorsOpen.set(false);
    this.opened.set(undefined);
    // A dropdown can close after replacement, before the new editor has a table view.
    this.frozen?.unfreezeHandles();
    this.frozen = undefined;
  }

  protected dismiss(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.close();
    this.activeEditor().focus();
  }

  protected startDrag(event: DragEvent, kind: Handle): void {
    const extension = this.extension();
    if (!event.dataTransfer || !extension || !this.target() || this.opened() || this.dragging || kind === 'cell') {
      event.preventDefault();
      return;
    }
    this.dragging = extension;
    if (kind === 'row') {
      extension.rowDragStart(event);
    } else {
      extension.colDragStart(event);
    }
  }

  protected endDrag(): void {
    const extension = this.dragging;
    this.dragging = undefined;
    if (extension?.store.state) {
      extension.dragEnd();
    }
  }

  protected add(axis: Axis, after: boolean): void {
    const target = this.target();
    if (target && this.opened() === axis) {
      if (axis === 'row') {
        this.extension()?.addRowOrColumn(target.rowIndex, {orientation: 'row', side: after ? 'below' : 'above'});
      } else {
        this.extension()?.addRowOrColumn(target.colIndex, {orientation: 'column', side: after ? 'right' : 'left'});
      }
      this.finish();
    }
  }

  protected remove(axis: Axis): void {
    const target = this.target();
    if (target && this.opened() === axis) {
      this.extension()?.removeRowOrColumn(axis === 'row' ? target.rowIndex : target.colIndex, axis);
      this.finish();
    }
  }

  protected split(): void {
    const target = this.target();
    if (target && this.opened() === 'cell' && this.canSplit()) {
      this.extension()?.splitCell({row: target.rowIndex, col: target.colIndex});
      this.finish();
    }
  }

  protected startResize(event: PointerEvent, axis: Edge): void {
    const state = this.state();
    const extension = this.extension();
    const block = state && this.activeEditor().getBlock(state.block.id);
    if (event.button !== 0 || !extension || block?.type !== 'table') {
      return;
    }
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    extension.freezeHandles();
    this.frozen = extension;
    this.resized = false;
    this.resizing.set(axis);
    const cropped = extension.cropEmptyRowsOrColumns(block, axis);
    this.resizeStart = {
      block,
      position: axis === 'rows' ? event.clientY : event.clientX,
      original: axis === 'rows' ? block.content.rows.length : block.content.rows[0].cells.length,
      minimum: axis === 'rows' ? cropped.length : cropped[0].cells.length,
    };
  }

  protected resize(event: PointerEvent): void {
    const start = this.resizeStart;
    const axis = this.resizing();
    const state = this.state();
    if (!start || !axis || state?.block.id !== start.block.id) {
      return;
    }
    const distance = axis === 'rows' ? event.clientY - start.position
      : (event.clientX - start.position) * (this.rtl() ? -1 : 1);
    this.resized ||= distance !== 0;
    const delta = distance / (axis === 'rows' ? EMPTY_CELL_HEIGHT : EMPTY_CELL_WIDTH);
    // BlockNote rounds outwards after crossing 30% of the next cell.
    const count = start.original + Math.sign(delta) * Math.floor(Math.abs(delta) + 0.7);
    const current = axis === 'rows' ? state.block.content.rows.length : state.block.content.rows[0].cells.length;
    if (count >= start.minimum && count !== current) {
      this.changeSize(start.block, axis, count - start.original);
      this.activeEditor().setTextCursorPosition(start.block);
    }
  }

  protected stopResize(): void {
    if (this.resizeStart) {
      this.resizeStart = undefined;
      this.resizing.set(undefined);
      this.frozen?.unfreezeHandles();
      this.frozen = undefined;
    }
  }

  protected extend(event: MouseEvent, axis: Edge): void {
    const state = this.state();
    if (state && (!this.resized || event.detail === 0)) {
      this.changeSize(state.block, axis, 1);
      this.finish();
    }
  }

  private changeSize(block: TableHandlesState['block'], axis: Edge, delta: number): void {
    const extension = this.extension();
    if (extension) {
      // The extension erases the inline schema but returns the same table's rows.
      const rows = extension.addRowsOrColumns(block, axis, delta) as Table['content']['rows'];
      this.activeEditor().updateBlock(block, {type: 'table', content: {...block.content, rows}});
    }
  }

  protected toggleHeader(axis: Axis): void {
    const target = this.target();
    const header = this.header();
    if (target && header && this.opened() === axis) {
      const key = axis === 'row' ? 'headerRows' : 'headerCols';
      const block = this.activeEditor().getBlock(target.block.id);
      if (block?.type !== 'table') {
        return;
      }
      this.activeEditor().updateBlock(block, {
        type: 'table', content: {...block.content, [key]: header.checked ? undefined : 1},
      });
      this.finish();
    }
  }

  protected setColor(style: ColorStyle, color: string): void {
    const target = this.target();
    const editor = this.activeEditor();
    if (!target || !this.colors()?.[style]) {
      return;
    }
    const block = editor.getBlock(target.block.id);
    if (block?.type !== 'table') {
      return;
    }
    const rows = block.content.rows.map(row => ({...row, cells: row.cells.map(cell => mapTableCell(cell))}));
    for (const {row, col} of this.cells()) {
      rows[row].cells[col].props[style] = color;
    }
    editor.updateBlock(block, {type: 'table', content: {...block.content, rows}});
    editor.setTextCursorPosition(block);
    this.finish();
  }

  private finish(): void {
    this.close();
    this.activeEditor().focus();
  }
}
