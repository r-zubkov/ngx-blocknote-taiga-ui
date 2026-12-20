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
- Import editor APIs, schema types, and extensions from public BlockNote
  entry points. Import mounting, signals, and Angular integration APIs from
  the public `@r-zubkov/ngx-blocknote` entry point.
- Use standalone OnPush components, strict TypeScript, and signals for view
  state. Preserve the editor's schema types at public boundaries. Scope stores,
  listeners, and portals to the active editor and tear them down on replacement.
- Give each Angular component, directive, pipe, and service in the library its
  own kebab-case TypeScript file. Keep small helpers and types beside the
  declaration that uses them. Import internal declarations directly from their
  files and reserve `src/public-api.ts` for supported consumer exports.
- Use Taiga UI components and theme tokens. Verify keyboard interaction, focus,
  and selection in a browser. Keep package imports safe on the server and
  initialize DOM-dependent behavior after browser render.
- Prefer Taiga UI's public components, icons, appearance, and positioning APIs
  for editor surfaces. Use native browser APIs for simple editor-specific
  placement. When Taiga lacks a broader capability required by BlockNote,
  use a focused library that provides it.
  Keep local code focused on editor integration and document the reason for
  using another library and the browser scenario that verifies the choice.
- For each editor UI change, follow the
  [upstream review and parity checks](.codex-context/UI_IMPLEMENTATION.md#before-implementing-or-releasing-a-surface).
  Before editing, trace the default surface at the supported BlockNote tag
  through the component that assembles its controls and the handlers for the
  affected interactions. Derive test expectations from that reference, an
  explicit user requirement, or a documented project difference. Before
  reporting completion, compare the affected visible state and interaction in
  a browser with the reference. In the completion report, name the reference
  and the behavior checked, along with any new differences or unverified checks.
- Keep the
  [UI implementation reference](.codex-context/UI_IMPLEMENTATION.md) applicable
  to Angular integrations across UI libraries. Update it when the review reveals
  missing or incorrect shared behavior, public BlockNote API guidance, or reusable
  verification scenarios. Record Taiga-specific choices and differences in the
  [architecture notes](.codex-context/ARCHITECTURE.md#taiga-ui-implementation-notes).
  Record significant completed work and key verification results in the
  [development log](.codex-context/DEVELOPMENT_LOG.md) using its entry and
  grouping rules.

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

Follow the [dependency update procedure](.codex-context/MAINTENANCE.md#dependency-updates)
when changing dependency versions.
Follow the [local release procedure](.codex-context/MAINTENANCE.md#prepare-a-stable-release)
when preparing a version.

Keep technical docs in English, matching the reference repository. When the
package is ready, keep the README quick start executable and its compatibility
table aligned with the package manifest. Document public configuration in the
usage guide and consumer-facing changes in the changelog.

Preserve the README's current structure and level of detail. Keep it a concise
entry point for consumers. Put additional usage and integration details in
`docs/` and internal implementation or maintenance details in `.codex-context/`.
Link to the relevant guide from the README when readers need it.

Use focused tests for command logic, browser tests for editing behavior, and a
clean application that installs the packed package for distribution checks.
Report the checks actually run. See the [verification plan](.codex-context/DEVELOPMENT_PLAN.md#verification).
