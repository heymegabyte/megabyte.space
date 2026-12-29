import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// cloudflare-os is a vendored git SUBTREE (a normal committed directory), not a
// submodule. The preflight proves the tree is present (040000), never a 160000
// gitlink, and that the key package exists — tolerating an unclean worktree.
for (const scenario of ['valid', 'dirty', 'missing-tree', 'gitlink-regression', 'missing-router']) {
  test(`fork workspace preflight: ${scenario}`, () => {
    const root = mkdtempSync(join(tmpdir(), 'fork-workspace-'));
    const fork = join(root, 'cloudflare-os');
    const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const commit = (cwd) => git(cwd, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture');
    try {
      mkdirSync(join(root, 'scripts'));
      copyFileSync(new URL('./check-fork-workspace.mjs', import.meta.url), join(root, 'scripts/check-fork-workspace.mjs'));
      git(root, 'init', '-q');
      if (scenario === 'gitlink-regression') {
        // Re-create the obsolete submodule shape: a committed 160000 gitlink.
        const sub = join(root, 'sub-src');
        mkdirSync(join(sub, 'packages/router'), { recursive: true });
        git(sub, 'init', '-q');
        writeFileSync(join(sub, 'packages/router/package.json'), '{"name":"router"}');
        git(sub, 'add', '.');
        commit(sub);
        const pin = git(sub, 'rev-parse', 'HEAD');
        git(root, 'update-index', '--add', '--cacheinfo', `160000,${pin},cloudflare-os`);
        commit(root);
      } else {
        // The subtree shape: cloudflare-os committed as a normal directory tree.
        mkdirSync(join(fork, 'packages/router'), { recursive: true });
        writeFileSync(join(fork, 'packages/router/package.json'), '{"name":"router"}');
        writeFileSync(join(root, 'root.txt'), 'root');
        git(root, 'add', '.');
        commit(root);
        if (scenario === 'missing-tree') {
          git(root, 'rm', '-r', '-q', 'cloudflare-os');
          commit(root);
        }
        if (scenario === 'missing-router') rmSync(join(fork, 'packages/router/package.json'));
        if (scenario === 'dirty') {
          writeFileSync(join(fork, 'packages/router/package.json'), '{"name":"modified-router"}');
          writeFileSync(join(fork, 'untracked.txt'), 'presence acceptance does not imply cleanliness');
        }
      }
      const run = spawnSync(process.execPath, ['scripts/check-fork-workspace.mjs'], { cwd: root, encoding: 'utf8' });
      const accepted = scenario === 'valid' || scenario === 'dirty';
      assert.equal(run.status, accepted ? 0 : 1, run.stderr || run.stdout);
      const result = JSON.parse(run.stdout);
      assert.equal(result.ok, accepted);
      assert.equal(result.mode, 'subtree');
      if (accepted) assert.match(result.treeOid, /^[a-f0-9]{40,64}$/);
      if (scenario === 'missing-tree') assert.match(result.error, /vendored tree is missing/);
      if (scenario === 'gitlink-regression') assert.match(result.error, /submodule gitlink/);
      if (scenario === 'missing-router') assert.match(result.error, /router package is missing/);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
}

test('vendored subtree is read from the committed tree despite ambient Git routing', () => {
  const base = mkdtempSync(join(tmpdir(), 'fork-ambient-'));
  const root = join(base, 'repo');
  const decoy = join(base, 'decoy');
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const commit = (cwd) => git(cwd, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture');
  try {
    // A decoy repo whose HEAD lacks cloudflare-os must not be consulted via GIT_DIR.
    mkdirSync(decoy, { recursive: true });
    git(decoy, 'init', '-q');
    writeFileSync(join(decoy, 'unrelated.txt'), 'decoy');
    git(decoy, 'add', '.');
    commit(decoy);
    mkdirSync(join(root, 'scripts'), { recursive: true });
    copyFileSync(new URL('./check-fork-workspace.mjs', import.meta.url), join(root, 'scripts/check-fork-workspace.mjs'));
    git(root, 'init', '-q');
    mkdirSync(join(root, 'cloudflare-os/packages/router'), { recursive: true });
    writeFileSync(join(root, 'cloudflare-os/packages/router/package.json'), '{"name":"router"}');
    git(root, 'add', '.');
    commit(root);
    const run = spawnSync(process.execPath, ['scripts/check-fork-workspace.mjs'], {
      cwd: root, encoding: 'utf8',
      env: { ...process.env, GIT_DIR: join(decoy, '.git'), GIT_WORK_TREE: decoy, GIT_INDEX_FILE: join(base, 'missing-index') },
    });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.equal(JSON.parse(run.stdout).ok, true);
  } finally { rmSync(base, { recursive: true, force: true }); }
});
