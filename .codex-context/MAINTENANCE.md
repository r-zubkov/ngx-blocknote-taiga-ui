# Maintenance

## Dependency support policy

Publish one library release for all supported Angular versions. The target
for the next release is Angular `22.x` with a minimum of `22.0.0`. Express
the supported range for direct Angular runtime dependencies in
`peerDependencies` as `^22.0.0`. The shared workspace lockfile pins the versions
used by the library build and browser fixture.

Verify the same release tarball in a clean consumer at the supported minimum
and at the latest stable version in each supported Angular major. Include
dependency resolution, the application build, and the browser quick start.
As a new minor becomes the latest stable version, it takes the previous
minor's place in the routine checks. For Angular 22, move from `22.0.0` and
`22.3.x` to `22.0.0` and `22.4.x`. Intermediate versions remain in the
supported range and can be tested when investigating a reported regression.
Build the release with the minimum Angular toolchain where the dependency
stack supports it. Check the build and upstream library requirements before
committing to that toolchain. See [Angular library compatibility](https://angular.dev/tools/libraries/creating-libraries#ensuring-library-version-compatibility).

When a new Angular major is stable, check the adapter, Taiga UI, and their
peer dependencies before testing the packed consumer. Once both major lines
pass verification, extend the peer range, for example to
`^22.0.0 || ^23.0.0`.

Track the latest stable BlockNote Core release supported by the adapter.
Move to a new Core line together with the adapter release that supports it.
Keep the adapter peer range aligned with the Core line verified by this
library. Check automatic npm peer resolution in the clean consumer whenever
the Core line or the adapter range changes.

### Angular update checklist

Run the compatibility checks when updating the Angular baseline within a
major and when preparing a library release.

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
   code, consider raising it to the earliest version that works. Check the
   versions around the failure to find that boundary. Verify the new minimum
   and the latest stable version. Treat any increase in the
   supported minimum as a breaking change. Update the peer range, README,
   and changelog, and name the last compatible library release for users who
   need to stay on an older Angular version.

## Dependency updates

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
   version in `package.json`. Record the changes in the changelog.
4. Before completing any dependency update, check and update all applicable
   version references in `dependencies`, `devDependencies`, `peerDependencies`,
   fixture manifests, the lockfile, and the README. Check versioned source and
   metadata links in the architecture notes.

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
   changelog.
2. Review each new or changed editor surface against the
   [UI implementation reference](UI_IMPLEMENTATION.md) and the
   [Taiga implementation notes](ARCHITECTURE.md#taiga-ui-implementation-notes).
   Confirm the behavior and reused APIs match the release candidate, account
   for any recorded differences, and run the relevant browser checks.
3. Run the [release checks](DEVELOPMENT_PLAN.md#verification) at the Angular
   versions in the [dependency support policy](#dependency-support-policy). Use
   `npm run pack:check` to build the tarball and run the README quick start
   against it in Chromium, Firefox, and WebKit. Set `PACK_CHECK_TARBALL` to
   an absolute path to keep the tested artifact, and `PACK_CHECK_ANGULAR`
   to exercise a specific Angular version. Run `npm run test:ssr` for the
   packed SSR and hydration check.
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
