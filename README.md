# ngx-blocknote-taiga-ui

Taiga UI toolbars and menus for Angular apps using
[`@r-zubkov/ngx-blocknote`](https://github.com/r-zubkov/ngx-blocknote).
The app supplies its BlockNote editor. The library will add the slash menu,
block controls, formatting toolbar, and link editing.

The Angular library lives at the repository root, with source under `src/`. The
[UI scope](docs/ui-scope.md) and [development plan](.codex-context/DEVELOPMENT_PLAN.md)
describe the upcoming editor integration.

## Compatibility target

| Angular  | `@r-zubkov/ngx-blocknote` | `@blocknote/core` | taiga ui |
| -------- | ------------------------- | ----------------- | -------- |
| `22.3.2` | `0.1.5`                   | `0.57.0`          | `5.35.0` |

These versions form the editor integration baseline. The library declares
Angular `>=22.0.0` in its peer dependencies, and the library builds with
Angular `22.3.2`. Consumer verification will cover the Angular 22 minimum.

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
