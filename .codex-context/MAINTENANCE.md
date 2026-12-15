# Maintenance

## Dependency updates

Use `Update Angular [version]`, `Update BlockNote [version]`,
`Update ngx-blocknote [version]`, or `Update Taiga UI [version]` in Codex.
Omit the version to target the latest stable version in the current peer
range. Review release notes and migrations for the full version interval.
Treat a change to the peer range as a separate compatibility decision.

1. Compare exact workspace and consumer versions, declared peer ranges, npm
   metadata, and the relevant upstream release notes. Check Angular's Node and
   TypeScript requirements and keep Taiga packages on a matching version.
2. Update the lockfile and consumer fixtures together. For BlockNote changes,
   verify exported types and the slash, side menu, formatting, and portal
   contracts against the actual installed version.
3. Before changing the advertised ranges, build the library and run the packed
   consumer at the supported minimum and the proposed version. Update the
   manifest and README together after verification.

[Angular compatibility](https://angular.dev/reference/versions) ·
[Adapter releases](https://github.com/r-zubkov/ngx-blocknote/releases) ·
[BlockNote releases](https://github.com/TypeCellOS/BlockNote/releases) ·
[Taiga UI releases](https://github.com/taiga-family/taiga-ui/releases)

## Prepare a stable release

Use `Prepare stable release [version]` in Codex. Stable releases use npm
`latest` and the Git tag `v<version>`.

1. Check npm versions and dist-tags and confirm the candidate version is
   available. Update the manifest, README install example and compatibility
   table as needed. Add a `## X.Y.Z (YYYY-MM-DD)` heading and release notes
   to the changelog.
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
4. Report the package name, version, tag, artifact, and verification results.
   The maintainer authorizes publication. Verify the published version with a
   clean registry install when publication is complete.

## Publish and verify

Dispatch [Publish stable release](../.github/workflows/release.yml) from
`main` after the release commit lands. The workflow tests the candidate,
publishes the tested tarball to npm under `latest`, and installs the published
version in a clean Angular consumer. It then publishes the same tarball to
GitHub Packages and creates the GitHub Release and tag with the changelog
notes. The release page also includes the tarball.

For the first publication, set the Actions secret `NPM_BOOTSTRAP_TOKEN` to
an [npm granular access token](https://docs.npmjs.com/creating-and-viewing-access-tokens/#creating-granular-access-tokens-on-the-website)
with **Read and write (publish and stage)** access to the `@r-zubkov` scope.
Enable **Bypass two-factor authentication** for this non-interactive CI
publish. Remove the secret and revoke the bootstrap token after publication,
then configure npm
[Trusted Publishing](https://docs.npmjs.com/trusted-publishers/#for-github-actions)
to allow `npm publish` from `r-zubkov/ngx-blocknote-taiga-ui` and
`release.yml`. If a downstream job fails after npm publishes, re-run the
failed jobs of the original run.

Set the GitHub repository description and topics from the manifest and use
the npm package page as the website.

```sh
gh repo edit r-zubkov/ngx-blocknote-taiga-ui \
  --description "Taiga UI adapter for ngx-blocknote with slash commands, block insertion, formatting, and link controls." \
  --homepage "https://www.npmjs.com/package/@r-zubkov/ngx-blocknote-taiga-ui" \
  --add-topic angular,blocknote,ngx-blocknote,taiga-ui,block-editor,block-based,rich-text-editor
```

Set visibility to Public in GitHub Packages after the first publication
if you want the package listed publicly there.
