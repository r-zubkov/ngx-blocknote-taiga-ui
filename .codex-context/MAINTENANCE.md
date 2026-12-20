# Maintenance

## Dependency updates

Use `Update Angular [version]`, `Update BlockNote [version]`,
`Update ngx-blocknote [version]`, or `Update Taiga UI [version]` in Codex.
Omit the version to target the latest stable version in the current peer
range. Review release notes and migrations for the full version interval.
When updating `@r-zubkov/ngx-blocknote`, take the supported `@blocknote/core`
range from that adapter release. Update and verify both together, including
any Core API changes required by the adapter. The lockfiles record the resolved
Core version. Applications resolve Core through the adapter's peer declaration.
Treat other changes to peer ranges as separate compatibility decisions.

Follow the same steps whether the update targets a specific version or the
latest stable release.

1. Compare exact workspace and consumer versions, declared peer ranges, npm
   metadata, and the relevant upstream release notes. Check Angular's Node and
   TypeScript requirements and keep Taiga packages on a matching version.
2. Update the lockfile and consumer fixtures together. For BlockNote changes,
   verify exported types and the slash, side menu, formatting, and portal
   contracts against the actual installed version.
3. Before changing the advertised ranges, build the library and run the packed
   consumer at the supported minimum and the proposed version. Update the
   manifest and README together after verification.
4. Before completing any dependency update, check and update all applicable
   version references in `dependencies`, `devDependencies`, `peerDependencies`,
   fixture manifests, lockfiles, and the README. Check versioned metadata URL
   paths, including npm metadata links in the architecture baseline.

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
3. Run the [release checks](DEVELOPMENT_PLAN.md#verification). Use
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
