import assert from 'node:assert/strict';
import { execFileSync, fork } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../../../', import.meta.url);
const fixture = new URL('../', import.meta.url);
const quickStart = process.argv.includes('--quick-start');
const registry = process.argv.includes('--registry');
const angularVersion = process.env.PACK_CHECK_ANGULAR;
const cache = new URL('.cache/', root);
mkdirSync(cache, { recursive: true });
const consumer = mkdtempSync(new URL(quickStart ? 'packed-quick-start-' : 'packed-ssr-', cache));
console.log(`Clean consumer: ${consumer}`);

function run(entry, args, options = {}) {
  return execFileSync(process.execPath, [entry, ...args], {
    cwd: consumer,
    stdio: 'inherit',
    ...options,
  });
}

const angular = JSON.parse(readFileSync(new URL('angular.json', import.meta.url), 'utf8'));
const buildOptions = angular.projects['packed-ssr'].architect.build.options;
if (quickStart) {
  for (const key of ['server', 'security', 'outputMode', 'ssr']) delete buildOptions[key];
  angular.projects['packed-quick-start'] = angular.projects['packed-ssr'];
  delete angular.projects['packed-ssr'];
}
writeFileSync(join(consumer, 'angular.json'), JSON.stringify(angular, null, 2));
for (const name of quickStart ? [
  'quick-start.spec.ts',
  'quick-start-server.mjs',
  'playwright.quick-start.config.ts',
] : [
  'integration-app.ts',
  'main.ts',
  'main.server.ts',
  'server.mjs',
  'playwright.config.ts',
  'hydration.spec.ts',
]) {
  copyFileSync(new URL(name, import.meta.url), join(consumer, name));
}
if (quickStart) {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const section = readme.split(/^## Quick start\r?$/m)[1]?.split(/^## /m)[0];
  const snippets = {
    'main.ts': section?.match(/\x60{3}ts\r?\n([\s\S]*?)\r?\n\x60{3}/)?.[1],
    'styles.css': section?.match(/\x60{3}css\r?\n([\s\S]*?)\r?\n\x60{3}/)?.[1],
  };
  for (const [filename, source] of Object.entries(snippets)) {
    assert.ok(source, `README Quick Start must contain the sample for ${filename}`);
    writeFileSync(join(consumer, filename), source + '\n');
  }
  const index = readFileSync(new URL('src/index.html', fixture), 'utf8');
  writeFileSync(join(consumer, 'index.html'), index.replaceAll('integration-app', 'app-root'));
} else {
  for (const name of ['index.html', 'styles.css']) {
    copyFileSync(new URL(`src/${name}`, fixture), join(consumer, name));
  }
}
const tsconfig = JSON.parse(readFileSync(new URL('tsconfig.json', root), 'utf8'));
tsconfig.files = quickStart ? ['main.ts'] : ['main.ts', 'main.server.ts'];
writeFileSync(join(consumer, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2));

const npm = process.env.npm_execpath;
const npmCache = ['--cache', '../../.npm'];
const { name, version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
if (registry) {
  const latest = run(npm, ['view', `${name}@latest`, 'version', '--prefer-online', ...npmCache], {
    stdio: ['ignore', 'pipe', 'inherit'],
  }).toString().trim();
  assert.equal(latest, version, 'npm latest must resolve to the release version');
}
const [artifact] = JSON.parse(run(npm, [
  'pack', registry ? `${name}@${version}` : '../../dist/ngx-blocknote-taiga-ui', '--json', ...npmCache,
], { stdio: ['ignore', 'pipe', 'inherit'] }));
if (quickStart) {
  assert.equal(artifact.name, name);
  assert.equal(artifact.version, version);
  for (const path of [
    'README.md', 'CHANGELOG.md', 'LICENSE', 'docs/usage.md', 'docs/ui-scope.md',
    'types/r-zubkov-ngx-blocknote-taiga-ui.d.ts', 'fesm2022/r-zubkov-ngx-blocknote-taiga-ui.mjs',
  ]) {
    assert.ok(artifact.files.some((file) => file.path === path), `Missing ${path} in tarball`);
  }
  console.log(`Verified package contents: ${artifact.filename} (${artifact.integrity})`);
}
const manifest = JSON.parse(readFileSync(new URL('package.json', fixture), 'utf8'));
if (quickStart) {
  const taigaVersion = process.env.PACK_CHECK_TAIGA ?? manifest.dependencies['@taiga-ui/core'];
  // Use the fixture baseline and let npm resolve the editor and matching Taiga peer packages.
  for (const dependency of Object.keys(manifest.dependencies)) {
    if (dependency === '@blocknote/core' ||
        dependency === '@r-zubkov/ngx-blocknote' || dependency.startsWith('@taiga-ui/')) {
      delete manifest.dependencies[dependency];
    }
  }
  delete manifest.devDependencies['@lucide/angular'];
  manifest.dependencies['@taiga-ui/core'] = taigaVersion;
}
manifest.dependencies[name] = registry ? version : `file:./${artifact.filename}`;
if (angularVersion) {
  for (const group of [manifest.dependencies, manifest.devDependencies]) {
    const angularPackages = Object.keys(group).filter((key) => key.startsWith('@angular/'));
    for (const key of angularPackages) {
      group[key] = angularVersion;
    }
  }
}
if (!quickStart) {
  manifest.dependencies['@angular/platform-server'] = manifest.dependencies['@angular/core'];
  manifest.dependencies['@angular/ssr'] = manifest.devDependencies['@angular/build'];
  manifest.dependencies['@ng-web-apis/universal'] = '5.5.0';
  // Angular's optional WASI parser pins an emnapi alpha outside its runtime's peer range.
  manifest.overrides = {
    '@oxc-parser/binding-wasm32-wasi@0.158.0': {
      '@emnapi/core': '2.0.0-beta.3',
      '@emnapi/runtime': '2.0.0-beta.3',
    },
  };
}
manifest.dependencies.express = '5.2.1';
writeFileSync(join(consumer, 'package.json'), JSON.stringify(manifest, null, 2));

const installOptions = quickStart ? [] : ['--strict-peer-deps'];
run(npm, ['install', ...installOptions, '--no-audit', '--no-fund', '--prefer-online', ...npmCache]);
if (quickStart) {
  run(npm, ['ls', '--all', '--omit=optional'], { stdio: ['ignore', 'ignore', 'inherit'] });
}
run('--input-type=module', ['-e', `
  import '@angular/compiler';
  import { strict as assert } from 'node:assert';
  import { createRequire } from 'node:module';
  const require = createRequire(import.meta.url);
  const core = require.resolve('@blocknote/core');
  for (const dependency of ['@r-zubkov/ngx-blocknote', ${JSON.stringify(name)}]) {
    const resolveDependency = createRequire(require.resolve(dependency));
    assert.equal(resolveDependency.resolve('@blocknote/core'), core);
  }
  const entry = await import(${JSON.stringify(name)});
  assert.deepEqual(Object.keys(entry), ['NgxBlockNoteTaigaUi']);
`]);
run('node_modules/@angular/cli/bin/ng.js', ['build']);

const server = fork(join(consumer, quickStart ? 'quick-start-server.mjs' : 'dist/packed-ssr/server/server.mjs'), { cwd: consumer });
try {
  const [port] = await Promise.race([
    once(server, 'message'),
    once(server, 'exit').then(([code]) => {
      throw new Error(`The SSR server exited before listening (code ${code}).`);
    }),
  ]);
  const args = quickStart ? ['test', '--config', 'playwright.quick-start.config.ts'] : ['test'];
  run('node_modules/@playwright/test/cli.js', args, {
    env: { ...process.env, SSR_BASE_URL: `http://127.0.0.1:${port}` },
  });
} finally {
  server.kill();
}
if (quickStart && !registry && process.env.PACK_CHECK_TARBALL) {
  copyFileSync(join(consumer, artifact.filename), process.env.PACK_CHECK_TARBALL);
}
