# ngx-blocknote-taiga-ui

## Project scope

- Maintain a standalone Angular UI library for `@r-zubkov/ngx-blocknote`.
  The caller owns the editor instance. BlockNote owns document state and editing
  commands. The Angular adapter mounts the editor. This package renders and
  coordinates Taiga UI.
- Target Angular 22 zoneless and the dependency baseline in the
  [architecture notes](.codex-context/ARCHITECTURE.md#dependency-baseline).
  Use the public adapter and BlockNote APIs and keep React out of the dependency
  graph. Raise missing contracts against the relevant upstream package.
- Use standalone OnPush components, strict TypeScript, and signals for view
  state. Preserve the editor's schema types at public boundaries. Scope stores,
  listeners, and portals to the active editor and tear them down on replacement.
- Use Taiga UI components and theme tokens. Verify keyboard interaction, focus,
  and selection in a browser. Keep package imports safe on the server and
  initialize DOM-dependent behavior after browser render.
- Before implementing or changing an editor UI surface, review its BlockNote
  source and tests at the supported version. Keep the
  [UI implementation reference](.codex-context/UI_IMPLEMENTATION.md) applicable
  to Angular integrations across UI libraries. Update it when the review reveals
  missing or incorrect shared behavior, public BlockNote API guidance, or reusable
  verification scenarios. Record Taiga-specific choices and differences in the
  [architecture notes](.codex-context/ARCHITECTURE.md#taiga-ui-implementation-notes).
  Record task completion and verification results in the
  [development log](.codex-context/DEVELOPMENT_LOG.md).

## Repository map

- [README](README.md) is the entry point for consumers.
- [UI scope](docs/ui-scope.md) lists the surfaces and their expected behavior.
- [UI implementation reference](.codex-context/UI_IMPLEMENTATION.md) records
  upstream behavior, shared Angular integration guidance, and parity checks.
- [Architecture](.codex-context/ARCHITECTURE.md) records dependency and lifecycle
  contracts.
- [Development plan](.codex-context/DEVELOPMENT_PLAN.md) tracks tasks and acceptance.
- [Development log](.codex-context/DEVELOPMENT_LOG.md) records completed milestones.
- [Maintenance](.codex-context/MAINTENANCE.md) and [changelog](CHANGELOG.md) cover
  dependency and release work.

## Public documentation and verification

Keep technical docs in English, matching the reference repository. When the
package is ready, keep the README quick start executable and its compatibility
table aligned with the package manifest. Document public configuration in the
usage guide and consumer-facing changes in the changelog.

Use focused tests for command logic, browser tests for editing behavior, and a
clean application that installs the packed package for distribution checks.
Report the checks actually run. See the [verification plan](.codex-context/DEVELOPMENT_PLAN.md#verification).
