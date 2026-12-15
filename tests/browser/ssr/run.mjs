import { execFileSync, fork } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../../../', import.meta.url);
const fixture = new URL('../', import.meta.url);
const cache = new URL('.cache/', root);
mkdirSync(cache, { recursive: true });
const consumer = mkdtempSync(new URL('packed-ssr-', cache));
console.log(`Packed SSR consumer: ${consumer}`);

function run(entry, args, options = {}) {
  return execFileSync(process.execPath, [entry, ...args], {
    cwd: consumer,
    stdio: 'inherit',
    ...options,
  });
}

for (const name of [
  'angular.json',
  'integration-app.ts',
  'main.ts',
  'main.server.ts',
  'server.mjs',
  'playwright.config.ts',
  'hydration.spec.ts',
]) {
  copyFileSync(new URL(name, import.meta.url), join(consumer, name));
}
for (const name of ['index.html', 'styles.css']) {
  copyFileSync(new URL(`src/${name}`, fixture), join(consumer, name));
}
const tsconfig = JSON.parse(readFileSync(new URL('tsconfig.json', root), 'utf8'));
tsconfig.files = ['main.ts', 'main.server.ts'];
writeFileSync(join(consumer, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2));

const npm = process.env.npm_execpath;
const npmCache = ['--cache', '../../.npm'];
const [artifact] = JSON.parse(
  run(npm, ['pack', '../../dist/ngx-blocknote-taiga-ui', '--json', ...npmCache], {
    stdio: ['ignore', 'pipe', 'inherit'],
  }),
);
const manifest = JSON.parse(readFileSync(new URL('package.json', fixture), 'utf8'));
manifest.dependencies['@r-zubkov/ngx-blocknote-taiga-ui'] = `file:./${artifact.filename}`;
manifest.dependencies['@angular/platform-server'] = manifest.dependencies['@angular/core'];
manifest.dependencies['@angular/ssr'] = manifest.devDependencies['@angular/build'];
manifest.dependencies['@ng-web-apis/universal'] = '5.5.0';
manifest.dependencies.express = '5.2.1';
// Angular's optional WASI parser pins an emnapi alpha outside its runtime's peer range.
manifest.overrides = {
  '@oxc-parser/binding-wasm32-wasi@0.158.0': {
    '@emnapi/core': '2.0.0-beta.3',
    '@emnapi/runtime': '2.0.0-beta.3',
  },
};
writeFileSync(join(consumer, 'package.json'), JSON.stringify(manifest, null, 2));

run(npm, ['install', '--strict-peer-deps', '--no-audit', '--no-fund', '--prefer-offline', ...npmCache]);
run('node_modules/@angular/cli/bin/ng.js', ['build']);

const server = fork(join(consumer, 'dist/packed-ssr/server/server.mjs'), { cwd: consumer });
try {
  const [port] = await Promise.race([
    once(server, 'message'),
    once(server, 'exit').then(([code]) => {
      throw new Error(`The SSR server exited before listening (code ${code}).`);
    }),
  ]);
  run('node_modules/@playwright/test/cli.js', ['test'], {
    env: { ...process.env, SSR_BASE_URL: `http://127.0.0.1:${port}` },
  });
} finally {
  server.kill();
}
