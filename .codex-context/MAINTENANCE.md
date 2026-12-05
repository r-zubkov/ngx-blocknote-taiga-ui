# Maintenance

## Dependency updates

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

## Release preparation

1. Confirm the package name and candidate version with the maintainer. Check
   npm versions and dist-tags. Update the matching changelog and compatibility
   documentation.
2. Review each new or changed editor surface against the
   [UI implementation reference](UI_IMPLEMENTATION.md) and the
   [Taiga implementation notes](ARCHITECTURE.md#taiga-ui-implementation-notes).
   Confirm the behavior and reused APIs match the release candidate, account
   for any recorded differences, and run the relevant browser checks.
3. Run the [release checks](DEVELOPMENT_PLAN.md#verification). Inspect the
   tarball and install it in a clean Angular consumer. Verify the README
   example against that installation.
4. Report the package name, version, tag, artifact, and verification results.
   The maintainer authorizes publication. Verify the published version with a
   clean registry install when publication is complete.
