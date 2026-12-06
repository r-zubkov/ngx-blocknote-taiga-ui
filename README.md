# ngx-blocknote-taiga-ui

**Status: In development**

Taiga UI toolbars and menus for Angular apps using
[`@r-zubkov/ngx-blocknote`](https://github.com/r-zubkov/ngx-blocknote).
The app creates the editor, `ngx-blocknote` mounts it, and this package adds
the Taiga UI menus and toolbars. Type `/` or hover a block and use its `+`
button to open the command menu.

## Development progress

- [x] Slash menu (`/`)
- [x] Block insertion menu (`+`)
- [x] Formatting toolbar with inline styles and block type selection
- [x] Link creation and editing
- [ ] Block actions and drag-to-reorder
- [ ] Text colors, alignment, and indentation
- [ ] File uploads and embeds
- [ ] Table row and column controls
- [ ] Emoji picker
- [ ] Formatting controls for touch devices

See the [UI scope](docs/ui-scope.md) and
[development plan](.codex-context/DEVELOPMENT_PLAN.md) for details.

## Compatibility target

| Angular  | `@r-zubkov/ngx-blocknote` | `@blocknote/core` | taiga ui |
| -------- | ------------------------- | ----------------- | -------- |
| `22.3.2` | `0.1.7`                   | `0.57.0`          | `5.35.0` |

These versions form the editor integration baseline. The declared peer ranges
are Angular `>=22.0.0`, `@r-zubkov/ngx-blocknote` `^0.1.7`, BlockNote core
`>=0.57.0 <0.58.0`, and Taiga UI core `^5.35.0`. Consumer verification will
cover the Angular 22 minimum.

## Quick start

After the first release, install the package in your Angular app:

```sh
npm i @r-zubkov/ngx-blocknote-taiga-ui
```

The package is awaiting its first npm release. To try it now, see
[Install from source](#install-from-source).

Load both stylesheets globally.

```css
@import '@taiga-ui/styles/taiga-ui-theme.css';
@import '@blocknote/core/style.css';
```

The add button and command menu use Lucide icons with no app-level asset setup.

Create an editor with `BlockNoteEditor.create()` from `@blocknote/core`, pass
it to `<ngx-blocknote>`, and project `<ngx-blocknote-taiga-ui>` inside it.

```ts
import {afterNextRender, ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {provideRouter} from '@angular/router';
import {BlockNoteEditor} from '@blocknote/core';
import {NgxBlockNoteComponent} from '@r-zubkov/ngx-blocknote';
import {NgxBlockNoteTaigaUi} from '@r-zubkov/ngx-blocknote-taiga-ui';
import {provideTaiga, TuiRoot} from '@taiga-ui/core';

@Component({
  selector: 'app-root',
  imports: [TuiRoot, NgxBlockNoteComponent, NgxBlockNoteTaigaUi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-root>
      @if (editor(); as instance) {
        <ngx-blocknote [editor]="instance">
          <ngx-blocknote-taiga-ui />
        </ngx-blocknote>
      }
    </tui-root>
  `,
})
export class App {
  protected readonly editor = signal<BlockNoteEditor | null>(null);

  constructor() {
    afterNextRender(() => this.editor.set(BlockNoteEditor.create()));
  }
}

void bootstrapApplication(App, {
  providers: [provideRouter([]), provideTaiga({fontScaling: false})],
});
```

The example disables Taiga's font scaling to avoid a Chrome startup error
observed in the browser fixture. Use your existing router configuration if
the app already has one.

Bind `[editable]` and listen to `(contentChange)`, `(selectionChange)`, and
`(focusChange)` on `<ngx-blocknote>`. For a single component,
`<ngx-blocknote-taiga-view>` composes the same editor and UI and forwards
those inputs and events.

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

### Install from source

After building the library, create a tarball from this repository:

```sh
npm pack ./dist/ngx-blocknote-taiga-ui
```

Copy the tarball to your Angular app and install it there:

```sh
npm i ./r-zubkov-ngx-blocknote-taiga-ui-0.1.0.tgz
```

- [Editor integration fixture](tests/browser/README.md)
- [Architecture](.codex-context/ARCHITECTURE.md)
- [Development log](.codex-context/DEVELOPMENT_LOG.md)
- [Maintenance](.codex-context/MAINTENANCE.md)
- [Changelog](CHANGELOG.md)

## License

[Apache-2.0](LICENSE)
