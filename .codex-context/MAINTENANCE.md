# Maintenance

## Changelog and release notes

Apply these rules to each item in changelogs, release notes, and PR descriptions.
Review the final text even when it comes from a template or an earlier release.

- For a dependency version increase, including a peer range update, write
  “Bumped the `@r-zubkov/ngx-blocknote` version to `0.3.0`.”
  Substitute the package name and version without a range operator.
  Never name a previous library version as the last compatible release.
- Never infer incompatibility from a dependency's major version, a narrower
  peer range, an npm conflict with old versions, or an upstream release label.
  Updating dependency versions or regenerating a lockfile does not count as
  changing application configuration.
- Omit **Breaking change** by default. Use it only when a previously supported
  use of this library's public API, configuration, or documented behavior
  requires changes to consumer code or settings after installing the required
  dependencies. Verify the specific incompatibility by comparing the public
  contracts or reproducing the failure in a consumer. If unverified, omit it.
- Label only the affected item. Name the call, setting, or workflow that
  stopped working and explain how to migrate or state that no replacement
  exists. Keep any dependency requirement in a separate, unlabelled entry.

## Dependency support policy

Publish one library release for all supported Angular versions. The target
for the next release is Angular `22.x` with a minimum of `22.0.0`. Express
the supported range for direct Angular runtime dependencies in
`peerDependencies` as `^22.0.0`. The shared workspace lockfile pins the versions
used by the library build and browser fixture.

Routine development, CI, and release checks use the pinned Angular and Taiga
UI versions in the [development baseline](ARCHITECTURE.md#dependency-baseline).
The packed consumer takes its versions from the workspace browser fixture.

When an Angular or Taiga UI update is requested, update the development pins
and verify the same candidate tarball at the dependency's declared minimum
and latest stable version in the target major. For a single dependency update,
use the other dependency's development version at both endpoints. Check
dependency resolution, the application build, and the README browser quick
start. Keep the existing minimum when both checks pass. If the updated
integration requires a newer API, asset, or upstream fix, find the earliest
version that works without version-specific compatibility code. Verify it and
the latest stable version before raising the minimum. Record the increase
using the [changelog rules](#changelog-and-release-notes).

For a requested update to a new Angular major, check the adapter, Taiga UI,
and their peer dependencies first. Verify both major lines before extending
the peer range, for example to `^22.0.0 || ^23.0.0`.

Declare the supported `@taiga-ui/core` range in `peerDependencies`. The library
build and workspace fixture use the pinned development version within that
range. Keep the fixture's Taiga UI packages on matching versions. Taiga UI
declares its own Angular peers.

Track the latest stable BlockNote Core release supported by the adapter.
Move to a new Core line together with the adapter release that supports it.
Keep the adapter peer range aligned with the Core line verified by this
library. Check automatic npm peer resolution in the clean consumer whenever
the Core line or the adapter range changes.

### Angular update checklist

Use this checklist for requested Angular updates.

1. Select the minimum and latest stable framework versions for the supported
   major. Use matching framework and compiler versions in each consumer, with
   compatible published versions of the CLI, build tooling, and CDK. Check
   the adapter and Taiga UI peer requirements as well.
2. In each consumer, install the same release tarball, build the application,
   and run the README browser quick start. Record the exact versions and
   results. Keep the peer range when both checks pass.
3. If a check fails, identify whether the failure is in dependency resolution,
   the toolchain, or editor behavior. When the latest Angular version fails,
   compare it with the previous upper endpoint and defer the upgrade until
   the regression is resolved. Raising the minimum applies when the library
   or its dependencies now require a newer Angular version.
4. If keeping the old minimum would require version-specific compatibility
   code, check the versions around the failure to find the earliest version
   that works. Verify the new minimum and the latest stable version before
   updating the peer range, README, and changelog.

### Taiga UI update checklist

Use this checklist for requested Taiga UI updates.

1. When selecting a minimum for a supported Angular line, start with the
   latest stable Taiga UI release available when the minimum Angular version
   shipped. Review Taiga UI's published peers and release notes from that
   version through the current stable release. If a required public API,
   asset, or upstream fix arrived later, check the releases around that
   change. Choose the earliest version from that interval that supports the
   current integration without version-specific compatibility code.
2. Verify the same tarball in clean consumers with the declared minimum
   and latest stable Taiga UI versions. Use the fixture's Angular version for
   a Taiga UI update. At each endpoint, check dependency resolution, the
   application build, and the README browser quick start. When a Taiga change
   affects an editor interaction, run the corresponding browser scenarios and
   record the versions and results.
3. When updating the development version, keep the declared minimum if the
   packed library still passes the minimum consumer check. If the latest
   release regresses, compare it with the last passing version and defer the
   upgrade until the regression is resolved. When raising the minimum, update
   the peer range, README, and changelog together.

## Dependency updates

Treat the consumer support range and the workspace development version as
independent decisions. Workspace builds and browser fixtures use the pinned
[development baseline](ARCHITECTURE.md#dependency-baseline). Update those
pins when changing the development baseline. For the requested Angular or
Taiga UI update checks, set `PACK_CHECK_ANGULAR` or `PACK_CHECK_TAIGA` to select
the version under test in `npm run pack:check`.

Use `Update Angular [version]`, `Update BlockNote [version]`,
`Update ngx-blocknote [version]`, or `Update Taiga UI [version]` in Codex.
Omit the version to target the latest stable version in the current peer
range. Review release notes and migrations for the full version interval.
When updating `@r-zubkov/ngx-blocknote`, take the supported `@blocknote/core`
range from that adapter release. Update and verify both together, including
any Core API changes required by the adapter. Applications resolve Core through
the adapter's peer declaration. Set the adapter caret range in the root
`peerDependencies` and run `pnpm install` from the repository root. pnpm uses
this declaration for the library and its workspace browser fixture. Check the
shared lockfile for the resolved adapter and Core versions.
Treat other changes to peer ranges as separate compatibility decisions.

Follow the same steps whether the update targets a specific version or the
latest stable release.

1. Compare exact workspace and consumer versions, declared peer ranges, npm
   metadata, and the relevant upstream release notes. Check Angular's Node and
   TypeScript requirements and keep Taiga packages on a matching version.
2. Update the workspace lockfile. For BlockNote changes,
   verify exported types and the slash, side menu, formatting, and portal
   contracts against the actual installed version.
3. Before changing the advertised ranges, verify the release candidate with
   the applicable [support checks](#dependency-support-policy). Update the
   dependency ranges in the existing README compatibility row for the package
   version in `package.json`. Describe consumer-facing changes using the
   [changelog rules](#changelog-and-release-notes).
4. Before completing any dependency update, check and update all applicable
   version references in `dependencies`, `devDependencies`, `peerDependencies`,
   fixture manifests, the lockfile, the README, and the release workflow.
   Check versioned source and metadata links in the architecture notes.

[Angular compatibility](https://angular.dev/reference/versions) ·
[Adapter releases](https://github.com/r-zubkov/ngx-blocknote/releases) ·
[BlockNote releases](https://github.com/TypeCellOS/BlockNote/releases) ·
[Taiga UI releases](https://github.com/taiga-family/taiga-ui/releases)

## Prepare a stable release

Use `Prepare stable release [version]` in Codex. A release request covers
local version changes, verification, and the tested tarball. Codex must never
publish to npm or GitHub, push release commits or tags, or dispatch the
publishing workflow.

1. Update the manifest, README install example and compatibility table as
   needed. Add a `## X.Y.Z (YYYY-MM-DD)` heading and release notes to the
   changelog. Check every entry in the candidate section against the
   [changelog rules](#changelog-and-release-notes), including entries written
   before release preparation.
2. Review each new or changed editor surface against the
   [UI implementation reference](UI_IMPLEMENTATION.md) and the
   [Taiga implementation notes](ARCHITECTURE.md#taiga-ui-implementation-notes).
   Confirm the behavior and reused APIs match the release candidate, account
   for any recorded differences, and run the relevant browser checks.
3. Run the [release checks](DEVELOPMENT_PLAN.md#verification) at the pinned
   development versions. Use `npm run pack:check` to build the tarball and
   run the README quick start against it in Chromium, Firefox, and WebKit.
   Set `PACK_CHECK_TARBALL` to an absolute path to keep the tested artifact.
   Run `npm run test:ssr` for the packed SSR and hydration check.
4. Report the package name, version, local artifact, and verification results.

## Publish and verify manually

The maintainer checks npm versions and dist-tags to confirm the candidate
version is available, then dispatches
[Publish stable release](../.github/workflows/release.yml) from `main` after
the release commit lands. The workflow tests the candidate, publishes the
tested tarball to npm under `latest`, and installs the published version in a
clean Angular consumer. It then publishes the same tarball to GitHub Packages
and creates the GitHub Release and `v<version>` tag with the changelog notes.
The release page also includes the tarball.

For the first publication, set the Actions secret `NPM_TOKEN` to
an [npm granular access token](https://docs.npmjs.com/creating-and-viewing-access-tokens/#creating-granular-access-tokens-on-the-website)
with **Read and write (publish and stage)** access to the `@r-zubkov` scope.
Enable **Bypass two-factor authentication** for this non-interactive CI
publish. Remove the secret and revoke the bootstrap token after publication,
then configure npm
[Trusted Publishing](https://docs.npmjs.com/trusted-publishers/#for-github-actions)
to allow `npm publish` from `r-zubkov/ngx-blocknote-taiga-ui` and
`release.yml`. If a downstream job fails after npm publishes, re-run the
failed jobs of the original run.

Set visibility to Public in GitHub Packages after the first publication
if you want the package listed publicly there.
