import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// cloudflare-os is a vendored git SUBTREE (a normal tracked directory), not a submodule, so the
// retired GUARD 3 (submodule sync) + GUARD 4 (fork own-.git dirt) no longer exist. GUARD 1 (watched
// dirty tracked files — now including ^cloudflare-os/) and GUARD 2 (BACKLOG placeholder SHA) remain.

const SCRIPT = new URL("./check-fire-committed.mjs", import.meta.url);
function setup(root: string) {
  mkdirSync(join(root, "scripts"));
  copyFileSync(SCRIPT, join(root, "scripts/check-fire-committed.mjs"));
}
function gitAt(cwd: string, ...args: string[]) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}
function commit(cwd: string, msg = "fixture") {
  gitAt(cwd, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", msg);
}
function runCi(root: string) {
  const run = spawnSync(process.execPath, ["scripts/check-fire-committed.mjs", "--ci"], { cwd: root, encoding: "utf8" });
  return { status: run.status, out: JSON.parse(run.stdout) as { dirty: Array<{ xy: string; path: string; originalPath?: string }>; placeholders: Array<{ line: number; text: string }>; summary: { exit: number } } };
}

// GUARD 1 — a dirty TRACKED watched file blocks end-of-fire verification.
test("tracked loop command edits block end-of-fire verification", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-command-"));
  try {
    setup(root);
    mkdirSync(join(root, ".claude/commands"), { recursive: true });
    gitAt(root, "init", "-q");
    writeFileSync(join(root, ".claude/commands/run-the-loop.md"), "before");
    gitAt(root, "add", ".claude/commands/run-the-loop.md");
    commit(root);
    writeFileSync(join(root, ".claude/commands/run-the-loop.md"), "after");
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty, [{ xy: " M", path: ".claude/commands/run-the-loop.md" }]);
    assert.equal(status, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 1 now covers the vendored cloudflare-os subtree (replaces retired GUARD 4 fire-164 protection).
test("dirty tracked file in the vendored cloudflare-os subtree blocks", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-subtree-"));
  try {
    setup(root);
    mkdirSync(join(root, "cloudflare-os/packages/workshop-frontend/src"), { recursive: true });
    gitAt(root, "init", "-q");
    const panel = "cloudflare-os/packages/workshop-frontend/src/ResourcesPanel.tsx";
    writeFileSync(join(root, panel), "export const Panel = 1;\n");
    gitAt(root, "add", ".");
    commit(root);
    writeFileSync(join(root, panel), "export const Panel = 2;\n");
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty, [{ xy: " M", path: panel }]);
    assert.equal(status, 1, "a fire that edits the vendored subtree but doesn't commit it must block");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 1 — untracked files (incl. inside the subtree + generated prod configs) are allowed noise.
test("untracked files (incl. in cloudflare-os/) do not block", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-untracked-"));
  try {
    setup(root);
    mkdirSync(join(root, "cloudflare-os/packages/router"), { recursive: true });
    mkdirSync(join(root, "packages/error-reporter"), { recursive: true });
    gitAt(root, "init", "-q");
    writeFileSync(join(root, "packages/error-reporter/keep.ts"), "export {};\n");
    gitAt(root, "add", ".");
    commit(root);
    // Generated / scratch artifacts a fire legitimately leaves behind:
    writeFileSync(join(root, "cloudflare-os/packages/router/wrangler.prod.jsonc"), "{}\n");
    writeFileSync(join(root, "packages/error-reporter/wrangler.prod.jsonc"), "{}\n");
    writeFileSync(join(root, "scratch.png"), "x");
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty, []);
    assert.equal(status, 0, "untracked generated/scratch files are allowed");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 1 — a dirty TRACKED file outside WATCHED surfaces does not block.
test("dirty tracked file outside watched surfaces does not block", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-unwatched-"));
  try {
    setup(root);
    mkdirSync(join(root, "xxxdocs"), { recursive: true });
    gitAt(root, "init", "-q");
    writeFileSync(join(root, "xxxdocs/note.md"), "before");
    gitAt(root, "add", ".");
    commit(root);
    writeFileSync(join(root, "xxxdocs/note.md"), "after");
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty, [], "xxxdocs/ must not match the docs/ watch (anchored ^docs/)");
    assert.equal(status, 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 1 NUL framing — rename (R) two-path record with an unusual (tab/newline) source path.
test("NUL porcelain preserves rename destination + source without consuming the next record", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-rename-"));
  try {
    setup(root);
    mkdirSync(join(root, "docs"), { recursive: true });
    gitAt(root, "init", "-q");
    const source = "docs/雪\tline\nsource.txt"; // exercises the quoted-path bypass + NUL framing
    writeFileSync(join(root, source), "before\n".repeat(100));
    const following = "docs/z-following.txt";
    writeFileSync(join(root, following), "before");
    gitAt(root, "add", source, following);
    commit(root);
    const destination = "docs/destination.txt";
    gitAt(root, "mv", source, destination);
    writeFileSync(join(root, following), "after");
    const { status, out } = runCi(root);
    const entry = out.dirty.find((e) => e.path === destination);
    assert.ok(entry, "renamed destination must be captured");
    assert.equal(entry!.originalPath, source, "the two-field NUL record must preserve the source path");
    assert.ok(out.dirty.some((e) => e.path === following && e.xy === " M"), "the record after a two-path entry must not be consumed");
    assert.equal(status, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 1 NUL framing — real Git copy (C) two-path record + modified source.
test("NUL porcelain preserves copy records", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-copy-"));
  try {
    setup(root);
    mkdirSync(join(root, "docs"), { recursive: true });
    gitAt(root, "init", "-q");
    const source = "docs/source.txt";
    writeFileSync(join(root, source), "before\n".repeat(100));
    gitAt(root, "add", source);
    commit(root);
    gitAt(root, "config", "status.renames", "copies");
    const destination = "docs/copy.txt";
    copyFileSync(join(root, source), join(root, destination));
    writeFileSync(join(root, source), "before\n".repeat(100) + "changed\n");
    gitAt(root, "add", source, destination);
    const porcelain = gitAt(root, "status", "--porcelain=v1", "-z");
    assert.ok(porcelain.includes("C  " + destination + "\0" + source + "\0"), "fixture must emit a real Git copy record");
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty.find((e) => e.path === destination), { xy: "C ", path: destination, originalPath: source });
    assert.ok(out.dirty.some((e) => e.path === source && e.xy === "M "), "the modified copy source must also be captured");
    assert.equal(status, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// GUARD 2 — placeholder-SHA scan of BACKLOG.md ticked items.
test("ticked BACKLOG item with an unfilled placeholder SHA blocks", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-placeholder-"));
  try {
    setup(root);
    mkdirSync(join(root, ".claude/run-the-loop"), { recursive: true });
    gitAt(root, "init", "-q");
    writeFileSync(join(root, ".claude/run-the-loop/BACKLOG.md"),
      "- [x] shipped feature (commit abc1234)\n- [x] ticked but unfilled fork <this>\n- [ ] open fork <later>\n");
    gitAt(root, "add", ".");
    commit(root);
    const { status, out } = runCi(root);
    assert.equal(out.placeholders.length, 1, "only the ticked unfilled line counts (not the real SHA, not the open item)");
    assert.match(out.placeholders[0].text, /ticked but unfilled/);
    assert.equal(status, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// Clean watched surfaces + no placeholders → exit 0.
test("clean watched surfaces pass (exit 0)", () => {
  const root = mkdtempSync(join(tmpdir(), "fire-clean-"));
  try {
    setup(root);
    mkdirSync(join(root, "packages"), { recursive: true });
    gitAt(root, "init", "-q");
    writeFileSync(join(root, "packages/keep.ts"), "export {};\n");
    gitAt(root, "add", ".");
    commit(root);
    const { status, out } = runCi(root);
    assert.deepEqual(out.dirty, []);
    assert.deepEqual(out.placeholders, []);
    assert.equal(status, 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
