import {
  afterRenderEffect,
  createEnvironmentInjector,
  EnvironmentInjector,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import {injectBlockNoteEditor} from '@r-zubkov/ngx-blocknote';
import {bindEditorColors} from './editor-colors';

@Injectable()
export class EditorUiScope {
  readonly linkActionsOpen = signal(false);

  private readonly current = signal<{
    editor: object;
    injector: EnvironmentInjector;
  } | undefined>(undefined);

  constructor() {
    const activeEditor = injectBlockNoteEditor();
    const parent = inject(EnvironmentInjector);

    afterRenderEffect((onCleanup) => {
      const editor = activeEditor();
      const injector = createEnvironmentInjector([], parent);
      const releaseColors = bindEditorColors(editor);
      onCleanup(() => {
        this.current.set(undefined);
        releaseColors();
        injector.destroy();
      });
      this.current.set({editor, injector});
    });
  }

  // Surfaces keep their own schema types when reading the adapter's editor signal.
  injectorFor(editor: object): EnvironmentInjector | undefined {
    const scope = this.current();
    return scope?.editor === editor ? scope.injector : undefined;
  }
}
