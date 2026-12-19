# ngx-blocknote-taiga-ui

**Taiga UI editor controls for [`@r-zubkov/ngx-blocknote`](https://github.com/r-zubkov/ngx-blocknote)**

Use a formatting toolbar, slash menu, block insertion menu, drag-and-drop
reordering, and link editing in your BlockNote editor. The
[quick start](#quick-start) shows how to use the editor and its controls together
in an Angular app.

[Quick start](#quick-start) · [Development progress](#development-progress) ·
[Usage guide](#usage-guide) · [Compatibility](#compatibility) ·
[Development](#development) · [Support](#support)

## Quick start

### Install

Start in a standalone Angular CLI app and check the
[compatibility table](#compatibility).

```sh
npm install @r-zubkov/ngx-blocknote-taiga-ui
```

To try a [local build](#build-a-tarball), copy the tarball to the root of your
Angular app and run this command there.

```sh
npm install ./r-zubkov-ngx-blocknote-taiga-ui-0.1.4.tgz
```

### Add global styles

Add both imports to `src/styles.css`.

```css
@import '@taiga-ui/styles/taiga-ui-theme.css';
@import '@blocknote/core/style.css';
```

### Mount the editor

Use the following as `src/main.ts` with `<app-root></app-root>` in
`src/index.html`. If your app already boots with `provideRouter` and
`provideTaiga`, keep its existing providers.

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
    afterNextRender(() => {
      this.editor.set(BlockNoteEditor.create({
        initialContent: [{type: 'paragraph', content: 'Hello BlockNote'}],
      }));
    });
  }
}

void bootstrapApplication(App, {
  providers: [provideRouter([]), provideTaiga({fontScaling: false})],
});
```

Run `npx ng serve`. Click the paragraph and type `/` to open the command menu.
The example disables Taiga's font scaling to avoid a ResizeObserver error
observed in Chrome.

Select text to open the formatting toolbar. Press `Alt+F10` to focus it, use
the arrow keys to choose a style, and press Enter to apply it and return to the
editor. Escape from the toolbar returns focus to the editor and dismisses it.
Open **Colors** to apply text or background color to the selection. Choose
**Auto** in either group to reset that color. From the focused Colors button,
press Enter to open the palette, then Arrow Down to enter it.

## Development progress

- [x] Slash menu (`/`)
- [x] Block insertion menu (`+`)
- [x] Formatting toolbar with inline styles and block type selection
- [x] Link creation and editing
- [x] Block actions and drag-to-reorder
- [x] Text and background colors, alignment, and block nesting
- [ ] File uploads and embeds
- [ ] Table row and column controls
- [ ] Emoji picker
- [ ] Formatting controls for touch devices

## Usage guide

The [usage guide](docs/usage.md) covers editor configuration, keyboard controls,
themes, and server rendering. See the [UI scope](docs/ui-scope.md) for
available and planned controls. Both documents ship in the package's `docs/`
directory.

## Compatibility

| ngx-blocknote-taiga-ui | Angular | `@r-zubkov/ngx-blocknote` | `@blocknote/core` | Taiga UI |
| --- | --- | --- | --- | --- |
| `0.1.4` | `>=22.0.0` | `^0.1.10` | `>=0.57.0 <0.58.0` | `^5.35.0` |

Use matching versions of the Angular framework and CDK. The Taiga UI range
applies to `@taiga-ui/core`, which requires matching versions of
`@taiga-ui/cdk`, `@taiga-ui/i18n`, and `@taiga-ui/styles`.

## Development

Use Node.js 22.22.3+ in the 22.x line, 24.15.0+ in the 24.x line, or 26.x or
later, and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm --dir tests/browser install --frozen-lockfile
pnpm --dir tests/browser exec playwright install chromium firefox webkit
pnpm --dir tests/browser test
npm run pack:check
npm run test:ssr
```

See the [browser fixture guide](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/tree/main/tests/browser)
for details on the checks.

### Build a tarball

Run these commands from the repository root.

```sh
pnpm build
npm pack ./dist/ngx-blocknote-taiga-ui
```

Then follow the [local install instructions](#install).

## Support

For bug reports and feature requests, use
[GitHub Issues](https://github.com/r-zubkov/ngx-blocknote-taiga-ui/issues).

## License

[Apache-2.0](LICENSE) · [Changelog](CHANGELOG.md)
