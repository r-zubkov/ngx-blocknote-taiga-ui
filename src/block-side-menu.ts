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
import {SideMenuExtension, SuggestionMenu} from '@blocknote/core/extensions';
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
  imports: [TuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    button {
      position: fixed;
      z-index: 20;
      transform: translateX(-100%);
    }

    span {
      font-size: 1.25rem;
    }
  `,
  template: `
    @if (target(); as target) {
      <button
        #button
        tuiIconButton
        type="button"
        size="xs"
        appearance="flat"
        aria-haspopup="listbox"
        [attr.aria-label]="label()"
        [style.left.px]="target.referencePos.left"
        [style.top.px]="target.referencePos.top"
        (mousedown)="$event.preventDefault()"
        (click)="addBlock(target.block.id)"
      ><span aria-hidden="true">+</span></button>
    }
  `,
})
export class BlockSideMenu {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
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

    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const sideMenu = editor.getExtension(SideMenuExtension);
      const root = editor.domElement;
      const button = this.button()?.nativeElement;
      const win = root?.ownerDocument.defaultView;
      if (!sideMenu || !root || !button || !win || !this.scope.injectorFor(editor)) {
        return;
      }

      sideMenu.setMenuElement(button);
      editor.registerPortalElement(button);

      const hide = () => sideMenu.hideMenuIfNotFrozen();
      const onScroll = (event: Event) => {
        if (event.target instanceof Node && event.target.contains(root)) {
          hide();
        }
      };
      const observer = new MutationObserver(() => {
        if (!editor.isEditable) {
          hide();
        }
      });
      observer.observe(root, {attributes: true, attributeFilter: ['contenteditable']});
      const tree = root.getRootNode();
      tree.addEventListener('scroll', onScroll, true);
      win.addEventListener('resize', hide);

      onCleanup(() => {
        observer.disconnect();
        tree.removeEventListener('scroll', onScroll, true);
        win.removeEventListener('resize', hide);
        sideMenu.setMenuElement(undefined);
        editor.unregisterPortalElement(button);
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
