#!/usr/bin/env node
/** Local prerequisite for vendored cloudflare-os consumers. cloudflare-os is a
 * git SUBTREE vendored into this repository (not a submodule), so this verifies
 * it is committed as a normal directory tree — never a 160000 gitlink — and that
 * the key package is present on disk. This is neither a remote-fetchability check
 * nor a clean-tree/build/deployment acceptance check. See
 * docs/cloudflare-os-vendoring.md. */
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkForkWorkspace(root) {
  const fork = join(root, 'cloudflare-os');
  // Ambient Git routing must not make a parent repository misreport the tree.
  const env = { ...process.env, GIT_NO_REPLACE_OBJECTS: '1', GIT_TERMINAL_PROMPT: '0' };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_') && !['GIT_NO_REPLACE_OBJECTS', 'GIT_TERMINAL_PROMPT'].includes(key)) delete env[key];
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  let treeOid = null;
  try {
    const entry = git(root, 'ls-tree', 'HEAD', '--', 'cloudflare-os');
    if (!entry) throw new Error('committed cloudflare-os vendored tree is missing');
    // A 160000 gitlink means the subtree regressed back into a submodule.
    if (/^160000 commit [a-f0-9]{40,64}\tcloudflare-os$/.test(entry)) {
      throw new Error('cloudflare-os is a submodule gitlink; it must be a vendored subtree (re-vendor via git subtree pull)');
    }
    const match = /^040000 tree ([a-f0-9]{40,64})\tcloudflare-os$/.exec(entry);
    if (!match) throw new Error('cloudflare-os is not committed as a directory tree');
    treeOid = match[1];
    if (!statSync(join(fork, 'packages/router/package.json')).isFile()) throw new Error('vendored cloudflare-os router package is missing');
    return { ok: true, mode: 'subtree', treeOid };
  } catch (error) {
    // Avoid returning raw Git stderr or environment values to fleet receipts.
    const message = error instanceof Error ? error.message : 'workspace inspection failed';
    const safe = message.startsWith('Command failed:') ? 'cloudflare-os tree inspection failed' : message.startsWith('ENOENT:') ? 'vendored cloudflare-os router package is missing' : message;
    return { ok: false, mode: 'subtree', treeOid, error: safe };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkForkWorkspace(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
  process.stdout.write(`${JSON.stringify(result)}\n`);
  process.exitCode = result.ok ? 0 : 1;
}
