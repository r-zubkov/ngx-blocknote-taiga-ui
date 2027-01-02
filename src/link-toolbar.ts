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
import {type BlockNoteEditor} from '@blocknote/core';
import {LinkToolbarExtension} from '@blocknote/core/extensions';
import {LucideExternalLink, LucideLetterT, LucideLink, LucideLink2Off, LucidePencil} from '@lucide/angular';
import {injectBlockNoteEditor} from '@r-zubkov/ngx-blocknote';
import {TuiButton} from '@taiga-ui/core/components/button';
import {TuiInputDirective} from '@taiga-ui/core/components/input';
import {TuiTextfieldComponent, TuiTextfieldOptionsDirective} from '@taiga-ui/core/components/textfield';
import {TuiDropdown} from '@taiga-ui/core/portals/dropdown';
import {TUI_ANCHOR_SUPPORT} from '@taiga-ui/core/tokens';
import {clipAnchor} from './clip-anchor';
import {EditorUiScope} from './editor-ui-scope';
import {normalizeLinkUrl, resolveLinkUrl} from './link-url';
import {toolbarFormStyles} from './toolbar-form-styles';

type LinkExtension = ReturnType<ReturnType<typeof LinkToolbarExtension>>;
type Link = NonNullable<ReturnType<LinkExtension['getLinkAtSelection']>>;

interface LinkTarget {
  editor: BlockNoteEditor;
  doc: BlockNoteEditor['prosemirrorState']['doc'];
  element: HTMLAnchorElement;
  link: Link;
  source: 'caret' | 'pointer';
}

@Component({
  selector: 'ngx-blocknote-taiga-link-toolbar',
  imports: [LucideExternalLink, LucideLetterT, LucideLink, LucideLink2Off, LucidePencil, TuiButton,
    TuiDropdown, TuiInputDirective, TuiTextfieldComponent, TuiTextfieldOptionsDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{provide: TUI_ANCHOR_SUPPORT, useValue: false}],
  styles: [toolbarFormStyles, `
    .anchor {
      position: fixed;
      pointer-events: none;
    }

    [role="toolbar"] {
      display: flex;
      gap: 0.125rem;
      padding: 0.25rem;
      --tui-border-focus: var(--tui-text-secondary);
    }
  `],
  template: `
    @if (anchor(); as rect) {
      @if (target(); as current) {
        <span class="anchor" aria-hidden="true"
          [style.left.px]="rect.left" [style.top.px]="rect.top"
          [style.width.px]="rect.width" [style.height.px]="rect.height"
          [tuiDropdown]="content" [tuiDropdownManual]="true"
          tuiDropdownDirection="top" tuiDropdownRole="presentation"></span>
        <ng-template #content>
          <div #panel (pointerenter)="cancelHover()" (pointerleave)="leavePanel($event)"
            (keydown)="onEscape($event)">
            <div role="toolbar" aria-label="Link actions" aria-keyshortcuts="Alt+F10"
              (mousedown)="keepEditorFocus($event)" (keydown)="navigate($event)">
              <button tuiButton type="button" size="xs" appearance="flat-grayscale"
                [title]="labels().edit.tooltip" [attr.aria-expanded]="editing()"
                [tuiDropdown]="editForm" [tuiDropdownManual]="editing()"
                [tuiDropdownDirection]="null" tuiDropdownAlign="center"
                [tuiDropdownOffset]="8" tuiDropdownRole="presentation" (click)="edit()">
                <svg lucidePencil size="16" aria-hidden="true"></svg>
                {{ labels().edit.text }}
              </button>
              @if (openUrl(); as url) {
                <a tuiIconButton size="xs" appearance="flat-grayscale" [href]="url"
                  target="_blank" rel="noopener noreferrer" tabindex="-1"
                  [attr.aria-label]="labels().open.tooltip" [title]="labels().open.tooltip">
                  <svg lucideExternalLink size="16" aria-hidden="true"></svg>
                </a>
              }
              <button tuiIconButton type="button" size="xs" appearance="flat-grayscale" tabindex="-1"
                [attr.aria-label]="labels().delete.tooltip" [title]="labels().delete.tooltip"
                (click)="remove()">
                <svg lucideLink2Off size="16" aria-hidden="true"></svg>
              </button>
            </div>
            <ng-template #editForm>
              <form class="toolbar-form" [attr.aria-label]="labels().edit.text"
                (submit)="submit($event, url, title)" (keydown)="onEscape($event)">
                <div class="toolbar-form-field">
                  <tui-textfield tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
                    <input #url tuiInput type="text" inputmode="url" required
                      [attr.aria-label]="labels().form.url_placeholder"
                      [placeholder]="labels().form.url_placeholder"
                      [value]="current.link.mark.attrs.href" (input)="url.setCustomValidity('')" />
                  </tui-textfield>
                  <svg lucideLink size="16" aria-hidden="true"></svg>
                </div>
                <div class="toolbar-form-field">
                  <tui-textfield tuiTextfieldSize="s" [tuiTextfieldCleaner]="false">
                    <input #title tuiInput type="text" required enterkeyhint="done"
                      [attr.aria-label]="labels().form.title_placeholder"
                      [placeholder]="labels().form.title_placeholder" [value]="current.link.text" />
                  </tui-textfield>
                  <svg lucideLetterT size="16" aria-hidden="true"></svg>
                </div>
                <button class="toolbar-form-submit" type="submit" tabindex="-1">{{ submitLabel() }}</button>
              </form>
            </ng-template>
          </div>
        </ng-template>
      }
    }
  `,
})
export class LinkToolbar {
  private readonly activeEditor = injectBlockNoteEditor();
  private readonly scope = inject(EditorUiScope);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly urlInput = viewChild<ElementRef<HTMLInputElement>>('url');
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly target = signal<LinkTarget | undefined>(undefined);
  protected readonly anchor = signal<DOMRectReadOnly | undefined>(undefined);
  protected readonly editing = signal(false);
  protected readonly labels = computed(() => this.activeEditor().dictionary.link_toolbar);
  protected readonly submitLabel = computed(() => this.activeEditor().dictionary.generic.form_submit);
  protected readonly openUrl = computed(() => {
    const target = this.target();
    return target && resolveLinkUrl(target.link.mark.attrs.href, target.element.baseURI);
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const editor = this.activeEditor();
      const root = editor.domElement;
      const extension = editor.getExtension(LinkToolbarExtension);
      if (!this.scope.injectorFor(editor) || !root || !extension) {
        return;
      }

      const document = root.ownerDocument;
      const controller = new AbortController();
      const {signal} = controller;
      const refreshCaret = () => {
        if (!editor.isEditable || (this.target() && !this.currentTarget())) {
          this.dismiss();
        }
        if (!editor.isEditable || this.editing() || !editor.isFocused()) {
          return;
        }

        const link = extension.getLinkAtSelection();
        if (link) {
          this.show(editor, extension, link, 'caret');
        } else if (this.target()?.source === 'caret') {
          this.dismiss();
        }
      };
      onCleanup(editor.onChange(refreshCaret));
      onCleanup(editor.onSelectionChange(refreshCaret));
      const observer = new MutationObserver(() => {
        if (!editor.isEditable) {
          this.dismiss();
        }
      });
      observer.observe(root, {attributes: true, attributeFilter: ['contenteditable']});

      root.addEventListener('pointerover', (event) => {
        const element = (event.target as Element).closest<HTMLAnchorElement>('a[data-inline-content-type="link"]');
        if (event.pointerType === 'touch' || !element || !root.contains(element) ||
            !editor.isEditable || this.editing() || this.target()?.source === 'caret') {
          return;
        }

        this.cancelHover();
        this.hoverTimer = setTimeout(() => {
          if (editor.isEditable && root.contains(element)) {
            const link = extension.getLinkAtElement(element);
            if (link) {
              this.show(editor, extension, link, 'pointer');
            }
          }
        }, 250);
      }, {signal});

      root.addEventListener('pointerout', (event) => {
        const link = (event.target as Element).closest('a[data-inline-content-type="link"]');
        if (link && !link.contains(event.relatedTarget as Node | null)) {
          this.scheduleClose(event.relatedTarget);
        }
      }, {signal});

      document.addEventListener('pointerdown', (event) => {
        const target = this.target();
        const path = event.composedPath();
        if (!this.isInToolbar(path) && !(target && path.includes(target.element))) {
          this.dismiss();
        }
      }, {signal, capture: true});

      document.addEventListener('focusin', (event) => {
        const path = event.composedPath();
        if (!path.includes(root) && !this.isInToolbar(path)) {
          this.dismiss();
        }
      }, {signal, capture: true});

      root.addEventListener('keydown', (event) => {
        const target = this.currentTarget();
        if (!target || event.isComposing) {
          return;
        }
        if (event.key === 'Escape') {
          this.onEscape(event);
        } else if (event.altKey && !event.shiftKey && event.key === 'F10' && target.source === 'caret') {
          const button = this.panel()?.nativeElement.querySelector('button');
          if (button) {
            event.preventDefault();
            event.stopImmediatePropagation();
            button.focus({preventScroll: true});
          }
        }
      }, {signal});

      onCleanup(() => {
        controller.abort();
        observer.disconnect();
        this.dismiss();
      });
    });

    afterRenderEffect((onCleanup) => {
      const target = this.target();
      const root = target?.editor.domElement;
      const win = root?.ownerDocument.defaultView;
      if (!target || !root || !win) {
        return;
      }

      const update = () => {
        const rect = target.element.isConnected && clipAnchor(target.element.getBoundingClientRect(), root, win);
        if (rect) {
          this.anchor.set(rect);
        } else {
          this.dismiss();
        }
      };
      update();
      const controller = new AbortController();
      root.getRootNode().addEventListener('scroll', update, {capture: true, signal: controller.signal});
      win.addEventListener('resize', update, {signal: controller.signal});
      onCleanup(() => controller.abort());
    });

    afterRenderEffect((onCleanup) => {
      const target = this.target();
      const panel = this.panel()?.nativeElement;
      if (target && panel) {
        target.editor.registerPortalElement(panel);
        onCleanup(() => target.editor.unregisterPortalElement(panel));
      }
    });

    afterRenderEffect((onCleanup) => {
      const target = this.target();
      const input = this.urlInput()?.nativeElement;
      const form = input?.form;
      if (target && input && form) {
        target.editor.registerPortalElement(form);
        onCleanup(() => target.editor.unregisterPortalElement(form));
        input.focus({preventScroll: true});
      }
    });
  }

  private isInToolbar(path: EventTarget[]): boolean {
    const panel = this.panel()?.nativeElement;
    const form = this.urlInput()?.nativeElement.form;
    return !!((panel && path.includes(panel)) || (form && path.includes(form)));
  }

  private show(editor: BlockNoteEditor, extension: LinkExtension, link: Link, source: LinkTarget['source']): void {
    const element = extension.getLinkElementAtPos(link.range.from);
    if (element && editor.domElement?.contains(element)) {
      this.cancelHover();
      this.scope.linkActionsOpen.set(true);
      this.target.set({editor, doc: editor.prosemirrorState.doc, element, link, source});
    }
  }

  private currentTarget(): LinkTarget | undefined {
    const target = this.target();
    const editor = this.activeEditor();
    return target?.editor === editor && editor.isEditable &&
      editor.prosemirrorState.doc === target.doc && !!editor.domElement?.contains(target.element)
      ? target : undefined;
  }

  private dismiss(): void {
    this.cancelHover();
    this.scope.linkActionsOpen.set(false);
    this.target.set(undefined);
    this.anchor.set(undefined);
    this.editing.set(false);
  }

  protected cancelHover(): void {
    clearTimeout(this.hoverTimer);
  }

  private scheduleClose(destination: EventTarget | null): void {
    this.cancelHover();
    const target = this.target();
    const panel = this.panel()?.nativeElement;
    if (target?.source === 'pointer' && !this.editing() &&
        !target.element.contains(destination as Node | null) &&
        !panel?.contains(destination as Node | null) &&
        !panel?.matches(':focus-within')) {
      this.hoverTimer = setTimeout(() => this.dismiss(), 250);
    }
  }

  protected leavePanel(event: PointerEvent): void {
    this.scheduleClose(event.relatedTarget);
  }

  protected keepEditorFocus(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  protected navigate(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }

    const toolbar = event.currentTarget as HTMLElement;
    const actions = Array.from(toolbar.querySelectorAll<HTMLElement>('button, a'));
    const index = actions.findIndex((action) => action === event.target);
    if (index < 0) {
      return;
    }

    const rtl = toolbar.ownerDocument.defaultView?.getComputedStyle(toolbar).direction === 'rtl';
    const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? actions.length - 1
      : (index + step + actions.length) % actions.length;
    event.preventDefault();
    actions[next].focus({preventScroll: true});
  }

  protected onEscape(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.isComposing && this.target()) {
      event.preventDefault();
      event.stopPropagation();
      this.closeAndFocus();
    }
  }

  protected edit(): void {
    if (this.editing()) {
      this.closeAndFocus();
    } else if (this.currentTarget()) {
      this.cancelHover();
      this.editing.set(true);
    }
  }

  protected submit(event: SubmitEvent, input: HTMLInputElement, title: HTMLInputElement): void {
    event.preventDefault();
    const target = this.currentTarget();
    if (!target) {
      this.dismiss();
      return;
    }

    const url = input.value === target.link.mark.attrs.href
      ? this.openUrl() && input.value : normalizeLinkUrl(input.value);
    if (!url) {
      input.setCustomValidity('Enter a valid URL with a supported protocol.');
      input.reportValidity();
      return;
    }

    target.editor.getExtension(LinkToolbarExtension)?.editLink(url, title.value, target.link.range.from);
    this.closeAndFocus();
  }

  protected remove(): void {
    const target = this.currentTarget();
    if (target) {
      target.editor.getExtension(LinkToolbarExtension)?.deleteLink(target.link.range.from);
      this.closeAndFocus();
    }
  }

  private closeAndFocus(): void {
    this.activeEditor().focus();
    this.dismiss();
  }
}
