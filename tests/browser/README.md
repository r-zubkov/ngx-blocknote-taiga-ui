# Editor integration fixture

This standalone Angular application creates a `BlockNoteEditor` from Core and
projects `<ngx-blocknote-taiga-ui>` into the adapter's `<ngx-blocknote>` inside
Taiga UI's `<tui-root>`. It uses the dependency versions in the
[architecture baseline](../../.codex-context/ARCHITECTURE.md#dependency-baseline)
and loads the editor stylesheet from `@blocknote/core`. The fixture depends
on the local library in the pnpm workspace and uses the workspace's adapter
and Core resolution. Change detection uses Angular 22's zoneless default.

When migrating an existing checkout from the standalone fixture, remove its
old `tests/browser/node_modules` before installing the workspace.

Run these commands from this directory using the repository's Node.js and pnpm versions:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm exec playwright install chromium
pnpm test
```

The test starts the app on port 4310 and checks keyboard input, slash command
execution, document change events, BlockNote and Taiga CSS, and the
absence of Zone.js.
Set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` to use an installed Google Chrome.
Use `pnpm start` to open the fixture for manual testing.

When the Chromium suite fails in CI or before publication, download the
`browser-test-results-<run attempt>` artifact from the workflow run. Open the
failed scenario's `trace.zip` with `pnpm exec playwright show-trace <path>`
from this directory. The trace shows the last action and its page state, and
the accompanying `error-context.md` records the failure snapshot.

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

## Editor scope

Open the editor scope fixture to use two editors with projected UI hosts. Type
` @alpha` at the end of one document and watch the scope probe's query update.
Replace the first editor, remount the retired instance, or remove the first UI
while leaving the editor mounted. The Playwright scenario checks two independent
scopes, trigger removal, listener cleanup on a detached popup, and removal of the
Taiga popup and its BlockNote portal registration.

Mount the editor without UI extensions to check that disabling the suggestion
menu, formatting toolbar, link toolbar, and selection highlight leaves text
editing available. The neighboring editor still opens its slash menu.

Type `/` to open the slash menu. The browser test checks caret tracking while
typing, filtering by title and alias, editor focus, a read-only transition,
localization in a paragraph-only schema, and removal on editor replacement.

The fixture compiles the library source directly. Its TypeScript paths resolve
Angular core, the adapter, and the BlockNote and Taiga UI subpaths used by the
library to the fixture's dependencies. Dev-server prebundling is disabled so
the source and fixture share those module instances.

## Server rendering and hydration

From the repository root, run `npm run test:ssr` with Playwright Chromium
installed, or set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` to use Google Chrome.
The command builds and packs the library, installs the tarball with strict
peer resolution into a fresh consumer under `.cache/`, and builds that
Angular SSR app, then starts the production SSR bundle on an available
loopback port for Playwright.

The test holds the client bundle while it checks the server-rendered shell.
It then verifies that hydration reuses a server-rendered node, mounts one
editor and UI, and lets the user execute a slash command and resume typing.

## Packed release check

Install the browsers with `pnpm exec playwright install chromium firefox webkit`
from this directory. From the repository root, run `npm run pack:check`.
The runner installs a fresh tarball as the only editor dependency in a clean
app with the fixture's Angular, CDK, and Taiga UI Core versions. npm resolves
the matching Taiga peer packages. The check builds the README Quick Start code
and styles and verifies a slash command in Chromium, Firefox, and WebKit.
For requested dependency updates, use `PACK_CHECK_ANGULAR` and `PACK_CHECK_TAIGA`
to select the versions under test. After publication, `npm run test:registry`
checks the same example against npm `latest`.
