# Development log

## 2026-12-05

- Reviewed the published `@r-zubkov/ngx-blocknote@0.1.5` dependency contract,
  the BlockNote 0.57.0 UI extensions, and the Taiga UI 5.35.0 candidates.
- Resolved the Angular 22.3.2 and Taiga UI 5.35.0 baseline with strict npm peer
  resolution in a disposable lockfile. The browser build remains a task for
  the integration milestone.
- Recorded the UI scope, architecture, development tasks, and maintenance
  process. Library scaffolding and browser integration start with
  [the first development milestone](DEVELOPMENT_PLAN.md#1-working-integration).
- Completed task 01. Set up the library as the root package at version 0.1.0,
  with pnpm 10.34.9, Angular 22.3.2, Angular CLI and build tooling 22.3.0,
  and TypeScript 6.0.3. Enabled strict
  TypeScript and template checks. The publishable library uses partial
  compilation and declares Angular core `>=22.0.0` as a peer.
- Verified a frozen-lockfile install and the library build. Confirmed the
  partial declarations and inspected the package contents with
  `npm pack --dry-run`.
