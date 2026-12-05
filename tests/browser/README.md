# Editor integration fixture

This standalone Angular application installs the published ngx-blocknote
adapter and mounts a BlockNote editor inside Taiga UI's `<tui-root>`. It uses
the dependency versions in the [architecture baseline](../../.codex-context/ARCHITECTURE.md#dependency-baseline).
The app imports `NgxBlockNoteEditor` and `NgxBlockNoteComponent` from
`@r-zubkov/ngx-blocknote` and loads the editor stylesheet from `@blocknote/core`.
Change detection uses Angular 22's zoneless default.

Run these commands from this directory using the repository's Node.js and pnpm versions:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm exec playwright install chromium
pnpm test
```

The test starts the app on port 4310 and checks keyboard input, the adapter's
content change output, BlockNote and Taiga CSS, and the absence of Zone.js.
Set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` to use an installed Google Chrome.
Use `pnpm start` to open the fixture for manual testing.

## Floating placement

Open the placement fixture or the placement dialog. Choose **Caret** and move
the cursor, **Block** and hover a paragraph, or **Selection** and select text.
Use both scrollbars to move the anchor. The dropdown follows the visible
rectangle and closes when the anchor is clipped out of view. Narrow or shorten
the viewport to exercise Taiga's placement at its edges.

The Playwright scenarios check scroll offsets, viewport placement, focus,
stale selections, and the popup layer and teardown inside a Taiga dialog.
They also check for browser errors. The fixture disables Taiga's OS font
scaling because its iframe-based observer reported a ResizeObserver loop in
Chrome during the placement runs.
