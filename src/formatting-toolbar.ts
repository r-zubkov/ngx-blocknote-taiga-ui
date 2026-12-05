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
import {FormattingToolbarExtension} from '@blocknote/core/extensions';
import {injectBlockNoteEditor, toBlockNoteSignal} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {clipAnchor} from './clip-anchor';
import {EditorUiScope} from './editor-ui-scope';

const styles = [
  {key: 'bold', glyph: 'B'},
  {key: 'italic', glyph: 'I'},
  {key: 'underline', glyph: 'U'},
  {key: 'strike', glyph: 'S'},
  {key: 'code', glyph: '</>'},
] as const;

type BasicStyle = (typeof styles)[number]['key'];

@Component({
  selector: 'ngx-blocknote-taiga-formatting-toolbar',
  imports: [TuiButton, TuiDropdown],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: `
    .anchor {
      position: fixed;
      pointer-events: none;
    }

    [role="toolbar"] {
      display: flex;
      gap: 0.125rem;
      padding: 0.25rem;
    }

    .bold { font-weight: bold; }
    .italic { font-style: italic; }
    .underline { text-decoration: underline; }
    .strike { text-decoration: line-through; }
    .code { font-family: monospace; }
  `,
  template: `
    @if (controls().length && anchor(); as rect) {
      <span
        class="anchor"
        aria-hidden="true"
        [style.left.px]="rect.left"
        [style.top.px]="rect.top"
        [style.width.px]="rect.width"
        [style.height.px]="rect.height"
        [tuiDropdown]="panel"
        [tuiDropdownManual]="true"
        tuiDropdownDirection="top"
        tuiDropdownRole="presentation"
      ></span>
      <ng-template #panel>
        <div
          #toolbar
          role="toolbar"
          aria-label="Text formatting"
          aria-keyshortcuts="Alt+F10"
          (mousedown)="keepEditorFocus($event)"
          (keydown)="navigate($event, toolbar)"
        >
          @for (control of controls(); track control.key; let first = $first) {
            <button
              tuiIconButton
              type="button"
              size="xs"
              [attr.tabindex]="first ? 0 : -1"
              [appearance]="control.active ? 'secondary' : 'flat'"
              [attr.aria-label]="control.label"
              [attr.aria-pressed]="control.active"
              [title]="control.label"
              (click)="toggle(control.key)"
            ><span aria-hidden="true" [class]="control.key">{{ control.glyph }}</span></button>
          }
        </div>
      </ng-template>
    }
  `,
})
export class FormattingToolbar {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly toolbar = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly readVisibility = signal<(() => boolean) | undefined>(undefined);
  private readonly revision = signal(0);

  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined, {
    equal: (a, b) => a === b ||
      (!!a && !!b && a.left === b.left && a.top === b.top &&
        a.width === b.width && a.height === b.height),
  });
  protected readonly controls = computed(() => {
    this.revision();
    const editor = this.activeEditor();
    if (!this.scope.injectorFor(editor) || !this.readVisibility()?.() || !editor.isEditable ||
        !(editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block])
          .some((block) => block.content !== undefined)) {
      return [];
    }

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
      onCleanup(() => {
        observer.disconnect();
        this.readVisibility.set(undefined);
      });
    });

    afterRenderEffect((onCleanup) => {
      const controls = this.controls();
      const editor = this.activeEditor();
      const root = editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!root || !win || !controls.length) {
        this.anchor.set(undefined);
        return;
      }

      const updateAnchor = () => {
        const rect = editor.getSelectionBoundingBox();
        this.anchor.set(rect && clipAnchor(rect, root, win));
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

    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const root = editor.domElement;
      const toolbar = this.toolbar()?.nativeElement;
      if (!root || !toolbar || !this.scope.injectorFor(editor)) {
        return;
      }

      editor.registerPortalElement(toolbar);
      const focusToolbar = (event: KeyboardEvent) => {
        if (event.altKey && event.key === 'F10' && !event.isComposing && this.anchor() &&
            this.controls().length) {
          event.preventDefault();
          event.stopPropagation();
          toolbar.querySelector('button')?.focus();
        }
      };
      root.addEventListener('keydown', focusToolbar, true);
      onCleanup(() => {
        root.removeEventListener('keydown', focusToolbar, true);
        editor.unregisterPortalElement(toolbar);
      });
    });
  }

  protected keepEditorFocus(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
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

  protected navigate(event: KeyboardEvent, toolbar: HTMLElement): void {
    if (event.key === 'Escape') {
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

    const buttons = Array.from(toolbar.querySelectorAll('button'));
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
