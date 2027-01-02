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
  blockHasType,
  defaultProps,
  formatKeyboardShortcut,
  getDefaultBlockTypeItems,
  isTableCellSelection,
  mapTableCell,
  type BlockNoteEditor,
  type DefaultBlockTypeItem,
  type DefaultProps,
} from '@blocknote/core';
import {
  FilePanelExtension,
  FormattingToolbarExtension,
  TableHandlesExtension,
} from '@blocknote/core/extensions';
import {
  LucideCheck,
  LucideChevronDown,
  LucideCode,
  LucideDynamicIcon,
  LucideItalic,
  LucideLetterB,
  LucideLink,
  LucideListIndentDecrease,
  LucideListIndentIncrease,
  LucideMerge,
  LucideStrikethrough,
  LucideTextAlignCenter,
  LucideTextAlignEnd,
  LucideTextAlignStart,
  LucideUnderline,
} from '@lucide/angular';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDataList} from '@taiga-ui/core/components/data-list';
import {TUI_DROPDOWN_OPTIONS, TuiDropdown, TuiDropdownOpen} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {AttachmentActions} from './attachment-actions';
import {blockTypeIcons} from './block-type-icons';
import {clipAnchor} from './clip-anchor';
import {CreateLinkForm} from './create-link-form';
import {EditorUiScope} from './editor-ui-scope';
import {EditorPortal} from './editor-portal';
import {FormattingColorPicker} from './formatting-color-picker';
import {type ColorStyle} from './color-palette';
import {normalizeLinkUrl} from './link-url';

const styles = [
  {key: 'bold', icon: LucideLetterB.icon},
  {key: 'italic', icon: LucideItalic.icon},
  {key: 'underline', icon: LucideUnderline.icon},
  {key: 'strike', icon: LucideStrikethrough.icon},
  {key: 'code', icon: LucideCode.icon},
] as const;

type BasicStyle = (typeof styles)[number]['key'];
type TextAlignment = DefaultProps['textAlignment'];
const alignments = [
  {key: 'left', icon: LucideTextAlignStart.icon},
  {key: 'center', icon: LucideTextAlignCenter.icon},
  {key: 'right', icon: LucideTextAlignEnd.icon},
] as const;
const nesting = [
  {key: 'nest', icon: LucideListIndentIncrease.icon},
  {key: 'unnest', icon: LucideListIndentDecrease.icon},
] as const;
type NestingAction = (typeof nesting)[number]['key'];
const alignmentProps = {textAlignment: defaultProps.textAlignment};

@Component({
  selector: 'ngx-blocknote-taiga-formatting-toolbar',
  imports: [AttachmentActions, CreateLinkForm, EditorPortal, FormattingColorPicker, LucideCheck,
    LucideChevronDown, LucideDynamicIcon, LucideLink, TuiButton, TuiDataList, TuiDropdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: [`
    .anchor {
      position: fixed;
      pointer-events: none;
    }

    .block-type-label {
      flex: 1;
    }

    .block-type-check {
      display: grid;
      place-items: center;
      flex: none;
      inline-size: 1rem;
    }

    [role="toolbar"] {
      display: flex;
      flex-wrap: wrap;
      gap: 0.125rem;
      padding: 0.25rem;
    }
  `],
  template: `
    @if (anchor(); as rect) {
      <span
        class="anchor"
        aria-hidden="true"
        [style.left.px]="rect.left"
        [style.top.px]="rect.top"
        [style.width.px]="rect.width"
        [style.height.px]="rect.height"
        [tuiDropdown]="panel"
        [tuiDropdownManual]="true"
        [tuiDropdownOffset]="toolbarOffset()"
        tuiDropdownDirection="top"
        tuiDropdownRole="presentation"
      ></span>
      <ng-template #panel>
        <div
          #toolbar
          [editorPortal]="activeEditor()"
          role="toolbar"
          aria-label="Text formatting"
          aria-keyshortcuts="Alt+F10"
          (mousedown)="keepEditorFocus($event)"
          (keydown)="navigate($event, toolbar)"
        >
          @if (blockType(); as current) {
            <button
              #blockTypeButton
              tuiButton
              type="button"
              size="xs"
              appearance="flat-grayscale"
              tabindex="0"
              [tuiDropdown]="choices"
              [tuiDropdownDirection]="null"
              [tuiDropdownMaxHeight]="480"
              [(tuiDropdownOpen)]="blockTypesOpen"
            >
              <svg [lucideIcon]="current.icon" size="16" aria-hidden="true"></svg>
              {{ current.label }}
              <svg lucideChevronDown size="12" aria-hidden="true"></svg>
            </button>
            <ng-template #choices>
              <tui-data-list
                [editorPortal]="activeEditor()"
                size="s"
                (keydown.escape)="closeBlockTypes($event)"
              >
                @for (item of blockTypes(); track item.key) {
                  <button
                    tuiOption
                    type="button"
                    [attr.aria-selected]="item.key === current.key"
                    (click)="changeBlockType(item)"
                  >
                    <svg [lucideIcon]="item.icon" size="16" aria-hidden="true"></svg>
                    <span class="block-type-label">{{ item.label }}</span>
                    <span class="block-type-check" aria-hidden="true">
                      @if (item.key === current.key) {
                        <svg lucideCheck size="14" aria-hidden="true"></svg>
                      }
                    </span>
                  </button>
                }
              </tui-data-list>
            </ng-template>
          }
          @if (mergeDirection(); as direction) {
            <button tuiIconButton type="button" size="xs" appearance="flat-grayscale"
              tabindex="0"
              [attr.aria-label]="dictionary().formatting_toolbar.table_cell_merge.tooltip"
              [title]="dictionary().formatting_toolbar.table_cell_merge.tooltip"
              (click)="mergeCells()">
              <svg [lucideIcon]="mergeIcon" size="16" aria-hidden="true"
                [style.rotate]="direction === 'horizontal' ? '90deg' : null"></svg>
            </button>
          }
          @if (fileTarget(); as target) {
            <ngx-blocknote-taiga-attachment-actions [target]="target" [first]="!blockType()" />
          }
          @for (control of controls(); track control.key; let first = $first) {
            <button
              tuiIconButton
              type="button"
              size="xs"
              [attr.tabindex]="first && firstControl() === 'style' ? 0 : -1"
              [appearance]="control.active ? 'secondary-grayscale' : 'flat-grayscale'"
              [attr.aria-label]="control.label"
              [attr.aria-pressed]="control.active"
              [title]="control.label"
              (click)="toggle(control.key)"
            >
              <svg [lucideIcon]="control.icon" size="16" aria-hidden="true"></svg>
            </button>
          }
          @for (control of alignmentControls(); track control.key; let first = $first) {
            <button tuiIconButton type="button" size="xs"
              [attr.tabindex]="first && firstControl() === 'alignment' ? 0 : -1"
              [appearance]="control.active ? 'secondary-grayscale' : 'flat-grayscale'"
              [attr.aria-label]="control.label"
              [attr.aria-pressed]="control.active"
              [title]="control.label"
              (click)="align(control.key)">
              <svg [lucideIcon]="control.icon" size="16" aria-hidden="true"></svg>
            </button>
          }
          @if (activeColors(); as colors) {
            <ngx-blocknote-taiga-formatting-color-picker
              [editor]="activeEditor()" [active]="colors"
              [tabIndex]="firstControl() === 'color' ? 0 : -1"
              [(open)]="colorsOpen" (colorSelected)="setColor($event.style, $event.color)"
            />
          }
          @for (control of nestingControls(); track control.key) {
            <button tuiIconButton type="button" size="xs" appearance="flat-grayscale"
              [attr.tabindex]="firstControl() === control.key ? 0 : -1"
              [disabled]="control.disabled"
              [attr.aria-label]="control.label"
              [title]="control.hint"
              (click)="changeNesting(control.key)">
              <svg [lucideIcon]="control.icon" size="16" aria-hidden="true"></svg>
            </button>
          }
          @if (canCreateLink()) {
            <button #linkButton tuiIconButton type="button" size="xs"
              [appearance]="linkTarget() ? 'secondary-grayscale' : 'flat-grayscale'"
              [attr.tabindex]="firstControl() === 'link' ? 0 : -1"
              [attr.aria-label]="dictionary().formatting_toolbar.link.tooltip"
              [attr.aria-expanded]="!!linkTarget()"
              [title]="dictionary().formatting_toolbar.link.tooltip"
              [tuiDropdown]="linkForm"
              [tuiDropdownManual]="!!linkTarget()"
              [tuiDropdownDirection]="null"
              tuiDropdownAlign="center"
              [tuiDropdownOffset]="8"
              tuiDropdownRole="presentation"
              aria-keyshortcuts="Control+k Meta+k" (click)="linkTarget() ? closeLinkForm() : openLink()">
              <svg lucideLink size="16" aria-hidden="true"></svg>
            </button>
            <ng-template #linkForm>
              @if (linkTarget(); as target) {
                <form ngxBlockNoteCreateLinkForm [target]="target" [trigger]="linkButton"
                  (urlSubmit)="submitLink($event)" (dismiss)="closeLinkForm($event === 'escape')"></form>
              }
            </ng-template>
          }
        </div>
      </ng-template>
    }
  `,
})
export class FormattingToolbar {
  protected readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly toolbar = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly blockTypeDropdown = viewChild('blockTypeButton', {read: TuiDropdownOpen});
  private readonly colorPicker = viewChild(FormattingColorPicker);
  private readonly readVisibility = signal<(() => boolean) | undefined>(undefined);
  private readonly revision = signal(0);
  protected readonly dictionary = computed(() => this.activeEditor().dictionary);
  protected readonly linkTarget = signal<{
    editor: BlockNoteEditor;
    doc: BlockNoteEditor['prosemirrorState']['doc'];
    selection: BlockNoteEditor['prosemirrorState']['selection'];
    url: string;
  } | undefined>(undefined);

  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined, {
    equal: (a, b) => a === b ||
      (!!a && !!b && a.left === b.left && a.top === b.top &&
        a.width === b.width && a.height === b.height),
  });
  private readonly visibleSelection = computed(() => {
    this.revision();
    const editor = this.activeEditor();
    return this.scope.injectorFor(editor) && this.readVisibility()?.() &&
      !this.scope.linkActionsOpen()
      ? editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block]
      : [];
  });
  private readonly selectedBlocks = computed(() => {
    const blocks = this.visibleSelection();
    return this.activeEditor().isEditable ? blocks : [];
  });
  protected readonly blockTypesOpen = signal(false);
  protected readonly colorsOpen = signal(false);
  protected readonly blockTypes = computed(() => {
    const editor = this.activeEditor();
    return getDefaultBlockTypeItems(editor).map((item) => ({
      ...item,
      label: editor.dictionary.slash_menu[item.key].title,
      icon: blockTypeIcons[item.key],
    }));
  });
  protected readonly blockType = computed(() => {
    const [first] = this.selectedBlocks();
    if (!first) {
      return;
    }

    const props: Record<string, unknown> = first.props;
    return this.blockTypes().find((item) =>
      item.type === first.type &&
      Object.entries(item.props ?? {}).every(([name, value]) => props[name] === value));
  });
  protected readonly controls = computed(() => {
    if (!this.selectedBlocks().some((block) => block.content !== undefined)) {
      return [];
    }

    const editor = this.activeEditor();
    const activeStyles = editor.getActiveStyles();
    return styles.filter(({key}) => {
      const spec = editor.schema.styleSchema[key];
      return spec?.type === key && spec.propSchema === 'boolean';
    }).map((style) => ({
      ...style,
      label: editor.dictionary.formatting_toolbar[style.key].tooltip,
      active: Object.hasOwn(activeStyles, style.key),
    }));
  });
  protected readonly activeColors = computed(() => {
    if (!this.selectedBlocks().some((block) => block.content !== undefined)) {
      return undefined;
    }

    const editor = this.activeEditor();
    const {textColor, backgroundColor} = editor.getActiveStyles();
    const colors: Partial<Record<ColorStyle, string>> = {};
    for (const [key, value] of [['textColor', textColor], ['backgroundColor', backgroundColor]] as const) {
      const spec = editor.schema.styleSchema[key];
      if (spec?.type === key && spec.propSchema === 'string') {
        colors[key] = typeof value === 'string' && value ? value : 'default';
      }
    }
    return colors.textColor || colors.backgroundColor ? colors : undefined;
  });
  private readonly tableAlignment = computed(() => {
    const blocks = this.selectedBlocks();
    const editor = this.activeEditor();
    const [block] = blocks;
    const content = block?.content;
    if (blocks.length !== 1 || block.type !== 'table' || !content || Array.isArray(content)) {
      return;
    }

    const selection = editor.getExtension(TableHandlesExtension)?.getCellSelection();
    const first = selection && content.rows[selection.from.row]?.cells[selection.from.col];
    if (selection && first !== undefined) {
      return {block, content, cells: selection.cells, firstRow: selection.from.row === 0,
        active: mapTableCell(first).props.textAlignment};
    }
    return undefined;
  });
  private readonly dropdownOptions = inject(TUI_DROPDOWN_OPTIONS);
  // Leave room above the first row for the cell padding and the upper half of the column grip.
  protected readonly toolbarOffset = computed(() => this.dropdownOptions.offset + (this.tableAlignment()?.firstRow ? 16 : 0));
  protected readonly mergeIcon = LucideMerge.icon;
  protected readonly mergeDirection = computed(() => {
    const editor = this.activeEditor();
    const table = this.tableAlignment();
    if (table && editor.settings.tables.splitCells && isTableCellSelection(editor.prosemirrorState.selection)) {
      return editor.getExtension(TableHandlesExtension)?.getMergeDirection(table.block);
    }
    return undefined;
  });
  protected readonly alignmentControls = computed(() => {
    const [first] = this.selectedBlocks();
    if (!first) {
      return [];
    }

    const editor = this.activeEditor();
    const active = blockHasType(first, editor, first.type, alignmentProps)
      ? first.props.textAlignment
      : this.tableAlignment()?.active;
    if (active === undefined) {
      return [];
    }

    return alignments.map((control) => ({
      ...control,
      label: editor.dictionary.formatting_toolbar[`align_${control.key}`].tooltip,
      active: active === control.key,
    }));
  });
  protected readonly nestingControls = computed(() => {
    if (!this.selectedBlocks().some((block) => block.content !== undefined)) {
      return [];
    }

    const editor = this.activeEditor();
    return nesting.map((control) => {
      const {tooltip, secondary_tooltip} = editor.dictionary.formatting_toolbar[control.key];
      return {
        ...control,
        label: tooltip,
        hint: `${tooltip} (${formatKeyboardShortcut(secondary_tooltip, editor.dictionary.generic.ctrl_shortcut)})`,
        disabled: control.key === 'nest' ? !editor.canNestBlock() : !editor.canUnnestBlock(),
      };
    });
  });
  protected readonly firstControl = computed(() => {
    if (this.blockType() || this.fileTarget() || this.mergeDirection()) {
      return;
    }
    if (this.controls().length) {
      return 'style';
    }
    if (this.alignmentControls().length) {
      return 'alignment';
    }
    if (this.activeColors()) {
      return 'color';
    }
    return this.nestingControls().find(control => !control.disabled)?.key ?? 'link';
  });
  protected readonly fileTarget = computed(() => {
    const blocks = this.visibleSelection();
    const editor = this.activeEditor();
    if (blocks.length !== 1) {
      return;
    }
    const [block] = blocks;
    const {id, type} = block;
    const editable = editor.isEditable;
    const props: Record<string, unknown> = block.props;
    const url = props['url'];
    if (typeof url !== 'string' || (!editable && !url.trim()) ||
        !blockHasType(block, editor, type, {url: 'string'})) {
      return;
    }
    const spec = editor.schema.blockSchema[type].propSchema;
    const caption = editable && 'caption' in spec && typeof props['caption'] === 'string'
      ? props['caption'] : undefined;
    const name = editable && 'name' in spec && typeof props['name'] === 'string'
      ? props['name'] : undefined;
    return {
      editor, id, type, url, editable, caption, name,
      replace: editable && !!editor.getExtension(FilePanelExtension),
    };
  });
  protected readonly canCreateLink = computed(() => {
    const editor = this.activeEditor();
    return this.selectedBlocks().some((block) => block.content !== undefined) &&
      editor.schema.inlineContentSchema.link === 'link' &&
      !isTableCellSelection(editor.prosemirrorState.selection) && !!editor.getSelectedText();
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const injector = this.scope.injectorFor(editor);
      const extension = editor.getExtension(FormattingToolbarExtension);
      const root = editor.domElement;
      if (!injector || !extension || !root) {
        return;
      }

      this.readVisibility.set(toBlockNoteSignal(extension.store, {injector, selector: (show) => show}));
      const refresh = () => this.revision.update((value) => value + 1);
      onCleanup(editor.onChange(refresh));
      onCleanup(editor.onSelectionChange(refresh));
      const observer = new MutationObserver(refresh);
      observer.observe(root, {attributes: true, attributeFilter: ['contenteditable']});

      const onKeydown = (event: KeyboardEvent) => this.onEditorKeydown(event);
      root.addEventListener('keydown', onKeydown, true);
      onCleanup(() => {
        root.removeEventListener('keydown', onKeydown, true);
        observer.disconnect();
        this.readVisibility.set(undefined);
        this.blockTypesOpen.set(false);
        this.colorsOpen.set(false);
        this.linkTarget.set(undefined);
      });
    });

    afterRenderEffect((onCleanup) => {
      const hasControls = this.controls().length || this.blockType() || this.canCreateLink() ||
        this.alignmentControls().length || this.activeColors() || this.nestingControls().length ||
        this.fileTarget();
      const editor = this.activeEditor();
      const root = editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!root || !win || !hasControls) {
        this.anchor.set(undefined);
        this.colorsOpen.set(false);
        return;
      }

      const updateAnchor = () => {
        const anchor = this.measureSelectionAnchor(editor);
        this.anchor.set(anchor);
        if (!anchor) {
          this.blockTypesOpen.set(false);
          this.colorsOpen.set(false);
          this.linkTarget.set(undefined);
        }
      };
      updateAnchor();
      const tree = root.getRootNode();
      tree.addEventListener('scroll', updateAnchor, true);
      win.addEventListener('resize', updateAnchor);
      onCleanup(() => {
        tree.removeEventListener('scroll', updateAnchor, true);
        win.removeEventListener('resize', updateAnchor);
      });
    });

    afterRenderEffect(() => {
      if (!this.blockType()) {
        this.blockTypesOpen.set(false);
      }
      if (!this.activeColors()) {
        this.colorsOpen.set(false);
      }
    });

    afterRenderEffect(() => {
      if (this.linkTarget() && !this.currentLinkTarget()) {
        this.linkTarget.set(undefined);
      }
    });
  }

  private onEditorKeydown(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && this.openLink()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.key === 'Escape' && this.blockTypesOpen()) {
      this.closeBlockTypes(event);
      return;
    }
    if (event.key === 'Escape' && this.colorsOpen()) {
      this.colorPicker()?.close(event);
      return;
    }

    if (event.altKey && !event.shiftKey && event.key === 'F10' && this.anchor()) {
      const button = this.toolbar()?.nativeElement.querySelector<HTMLButtonElement>('button:not(:disabled)');
      if (button) {
        event.preventDefault();
        event.stopPropagation();
        button.focus();
      }
    }
  }

  private measureSelectionAnchor(editor: BlockNoteEditor): DOMRectReadOnly | undefined {
    const root = editor.domElement;
    const win = root?.ownerDocument.defaultView;
    const rect = win && editor.getSelectionBoundingBox();
    return root && win && rect ? clipAnchor(rect, root, win) : undefined;
  }

  protected openLink(): boolean {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.canCreateLink()) {
      return false;
    }

    const anchor = this.measureSelectionAnchor(editor);
    if (!anchor) {
      return false;
    }

    const {doc, selection} = editor.prosemirrorState;
    this.anchor.set(anchor);
    this.blockTypesOpen.set(false);
    this.colorsOpen.set(false);
    this.linkTarget.set({editor, doc, selection, url: editor.getSelectedLinkUrl() ?? ''});
    return true;
  }

  protected closeLinkForm(restoreFocus = true): void {
    const target = this.linkTarget();
    this.linkTarget.set(undefined);
    if (restoreFocus && target?.editor === this.activeEditor()) {
      target.editor.focus();
    }
  }

  protected submitLink(input: HTMLInputElement): void {
    const target = this.currentLinkTarget();
    if (!target) {
      this.linkTarget.set(undefined);
      return;
    }

    const url = normalizeLinkUrl(input.value);
    if (!url) {
      input.setCustomValidity('Enter a valid URL with a supported protocol.');
      input.reportValidity();
      return;
    }

    target.editor.createLink(url);
    this.closeLinkForm();
  }

  private currentLinkTarget() {
    const target = this.linkTarget();
    const editor = this.activeEditor();
    if (target?.editor !== editor || !editor.isEditable || !this.anchor() || !this.canCreateLink()) {
      return undefined;
    }

    this.revision();
    const {doc, selection} = editor.prosemirrorState;
    return target.doc === doc && target.selection.eq(selection) ? target : undefined;
  }

  protected keepEditorFocus(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  protected mergeCells(): void {
    const editor = this.activeEditor();
    if (editor.isEditable && this.mergeDirection()) {
      editor.getExtension(TableHandlesExtension)?.mergeCells();
      editor.focus();
    }
  }

  protected toggle(style: BasicStyle): void {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.anchor() || !this.controls().some(({key}) => key === style)) {
      return;
    }

    editor.focus();
    editor.toggleStyles({[style]: true});
  }

  protected setColor(style: ColorStyle, color: string): void {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.anchor() || !this.activeColors()?.[style]) {
      return;
    }

    if (color === 'default') {
      editor.removeStyles({[style]: color});
    } else {
      editor.addStyles({[style]: color});
    }
    editor.focus();
  }

  protected align(textAlignment: TextAlignment): void {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.anchor() || !this.alignmentControls().length) {
      return;
    }

    const blocks = this.selectedBlocks();
    const table = this.tableAlignment();
    editor.focus();
    editor.transact(() => {
      if (table) {
        const rows = table.content.rows.map((row) => ({
          ...row,
          cells: row.cells.map((cell) => mapTableCell(cell)),
        }));
        for (const {row, col} of table.cells) {
          const cell = rows[row].cells[col];
          rows[row].cells[col] = {...cell, props: {...cell.props, textAlignment}};
        }
        editor.updateBlock(table.block, {content: {...table.content, rows}});
        editor.setTextCursorPosition(table.block);
        return;
      }

      for (const block of blocks) {
        if (blockHasType(block, editor, block.type, alignmentProps)) {
          editor.updateBlock(block, {props: {textAlignment}});
        }
      }
    });
  }

  protected changeNesting(action: NestingAction): void {
    const editor = this.activeEditor();
    if (!editor.isEditable || !this.anchor() ||
      !this.nestingControls().some(({key, disabled}) => key === action && !disabled)) {
      return;
    }

    editor.focus();
    if (action === 'nest') {
      editor.nestBlock();
    } else {
      editor.unnestBlock();
    }
  }

  protected changeBlockType(item: DefaultBlockTypeItem): void {
    if (!this.blockTypesOpen() || !this.anchor() || !this.blockType()) {
      return;
    }

    const editor = this.activeEditor();
    const blocks = this.selectedBlocks();
    // BlockNote validates these types against the active schema in getDefaultBlockTypeItems.
    const type = item.type as Parameters<typeof editor.updateBlock>[1]['type'];
    this.blockTypesOpen.set(false);
    editor.focus();
    editor.transact(() => {
      for (const block of blocks) {
        editor.updateBlock(block, {type, props: item.props});
      }
    });
  }

  protected closeBlockTypes(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.blockTypeDropdown()?.toggle(false);
  }

  protected navigate(event: KeyboardEvent, toolbar: HTMLElement): void {
    if (event.key === 'Escape') {
      if (this.blockTypesOpen()) {
        this.closeBlockTypes(event);
        return;
      }
      if (this.colorsOpen()) {
        this.colorPicker()?.close(event);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const editor = this.activeEditor();
      editor.focus();
      editor.getExtension(FormattingToolbarExtension)?.store.setState(false);
      return;
    }

    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }

    const buttons = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const index = buttons.findIndex((button) => button === event.target);
    if (index < 0) {
      return;
    }

    const direction = toolbar.ownerDocument.defaultView?.getComputedStyle(toolbar).direction;
    const step = (event.key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + step + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next].focus();
  }
}
