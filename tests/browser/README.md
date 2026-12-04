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
