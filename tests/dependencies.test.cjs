const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');

const entry = path.join(__dirname, '..', 'gh-submodule-add.js');
const mockShell = path.join(__dirname, 'mock-shell.cjs');

function runExtension(args, options = {}) {
  return spawnSync(process.execPath, ['--require', mockShell, entry, ...args], {
    encoding: 'utf8',
    ...options,
  });
}

test('uses bundled concurrently and clones for an explicit org without fzf', (t) => {
  const scratch = mkdtempSync(path.join(tmpdir(), 'gh-submodule-add-'));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  const source = path.join(scratch, 'source');
  execFileSync('git', ['init', '-q', source]);
  execFileSync('git', ['-C', source, '-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Fixture',
    '--allow-empty']);

  const result = runExtension(['--org', 'example', '--csr', 'sample', '--clone'], {
    cwd: scratch,
    env: {
      ...process.env,
      GIT_ALLOW_PROTOCOL: 'file',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.${pathToFileURL(source).href}.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/example/sample.git',
    },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(path.join(scratch, 'sample', '.git')), result.stdout + result.stderr);
});

test('explains how to choose repositories without fzf', () => {
  const result = runExtension(['--org', 'example', '--dryrun']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fzf.*--csr.*--file.*--search/);
});

test('explains how to specify an organization without fzf', () => {
  const result = runExtension(['--csr', 'sample', '--dryrun']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fzf.*--org/);
});
