# @r-zubkov/ngx-blocknote-taiga-ui

Taiga UI toolbars and menus for Angular apps using
[`@r-zubkov/ngx-blocknote`](https://github.com/r-zubkov/ngx-blocknote).
The app supplies its BlockNote editor. The library mounts it with the Taiga UI
slash menu. Type `/` or hover a block and use its `+` button to open the menu.
Block actions, formatting, and link editing are on the development plan.

The Angular library lives at the repository root, with source under `src/`. The
[UI scope](docs/ui-scope.md) and [development plan](.codex-context/DEVELOPMENT_PLAN.md)
describe the upcoming editor integration.

## Compatibility target

| Angular  | `@r-zubkov/ngx-blocknote` | `@blocknote/core` | taiga ui |
| -------- | ------------------------- | ----------------- | -------- |
| `22.3.2` | `0.1.6`                   | `0.57.0`          | `5.35.0` |

These versions form the editor integration baseline. The declared peer ranges
are Angular `>=22.0.0`, `@r-zubkov/ngx-blocknote` `^0.1.6`, BlockNote core
`>=0.57.0 <0.58.0`, and Taiga UI core `^5.35.0`. Consumer verification will
cover the Angular 22 minimum.

## Quick start

For a local install, run `pnpm build` and `npm pack ./dist/ngx-blocknote-taiga-ui`
from this repository. In your Angular app, install the tarball alongside
the supporting packages at the listed compatibility versions.

```sh
pnpm add ./r-zubkov-ngx-blocknote-taiga-ui-0.1.0.tgz @r-zubkov/ngx-blocknote@0.1.6 @blocknote/core@0.57.0 @taiga-ui/core@5.35.0 @taiga-ui/styles@5.35.0
```

Load both stylesheets globally.

```css
@import '@taiga-ui/styles/taiga-ui-theme.css';
@import '@blocknote/core/style.css';
```

Create an editor with `NgxBlockNoteEditor.create()` and render it with the
`NgxBlockNoteTaigaView` component. If the app already has an editor instance,
import the view and pass that instance to `[editor]`.

```ts
import {afterNextRender, ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {provideRouter} from '@angular/router';
import {provideTaiga, TuiRoot} from '@taiga-ui/core';
import {NgxBlockNoteEditor, NgxBlockNoteTaigaView} from '@r-zubkov/ngx-blocknote-taiga-ui';

@Component({
  selector: 'app-root',
  imports: [TuiRoot, NgxBlockNoteTaigaView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      @if (editor(); as instance) {
        <ngx-blocknote-taiga-view [editor]="instance" />
      }
    </tui-root>
  `,
})
export class App {
  protected readonly editor = signal<NgxBlockNoteEditor | null>(null);

  constructor() {
    afterNextRender(() => this.editor.set(NgxBlockNoteEditor.create()));
  }
}

void bootstrapApplication(App, {
  providers: [provideRouter([]), provideTaiga({fontScaling: false})],
});
```

The example disables Taiga's font scaling to avoid a Chrome startup error
observed in the browser fixture. Use your existing router configuration if
the app already has one.

The component accepts `[editable]` and forwards the adapter's
`(contentChange)`, `(selectionChange)`, and `(focusChange)` events. The package
also re-exports the editor factory, editor options, `PartialBlock`, and the
associated event types from `@r-zubkov/ngx-blocknote`.

Select text to open the formatting toolbar. Press `Alt+F10` to focus it, use
the arrow keys to choose a style, and press Enter to apply it and return to the
editor. Escape from the toolbar returns focus to the editor and dismisses it.

## Development

Use Node.js 22.22.3+ in the 22.x line, 24.15.0+ in the 24.x line, or 26.x or
later, and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
```

The build produces `dist/ngx-blocknote-taiga-ui/`.

- [Editor integration fixture](tests/browser/README.md)
- [Architecture](.codex-context/ARCHITECTURE.md)
- [Development log](.codex-context/DEVELOPMENT_LOG.md)
- [Maintenance](.codex-context/MAINTENANCE.md)
- [Changelog](CHANGELOG.md)

## License

[Apache-2.0](LICENSE)
