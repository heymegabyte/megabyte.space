# Tasks — migrate cloudflare-os submodule→subtree terminology & fleet logic

One owner implements, tests, documents and verifies every task.

## Done in the opening change-set (2026-12-29)
- [x] `scripts/deploy.ts` — rename `requireSubmodule`→`requireVendoredCloudflareOs`, accurate subtree error (scripts typecheck GREEN).
- [x] `README.md` — drop stale `git submodule update --init` setup step; "pinned submodule"→subtree + vendoring cross-link.
- [x] `docs/cloudflare-os-vendoring.md` — "archived (read-only backup)"→"retired & slated for deletion (local mirror backup)".

## Done in the second change-set (2026-12-29)
- [x] `scripts/check-fork-workspace.mjs` — DIAGNOSED load-bearing (first step of `pnpm run check` + fleet run-the-loop preflight) and FIXED. It hard-expected a `160000` gitlink at `cloudflare-os`; post-subtree the tree is `040000`, so it returned `{ok:false,"committed cloudflare-os gitlink is missing"}` exit 1 — i.e. `pnpm run check` was broken at step 1. Re-expressed as a vendored-subtree presence check: `cloudflare-os` must be a committed `040000 tree` (never a `160000` gitlink → explicit regression error), with `packages/router/package.json` present; returns `{ok,mode:'subtree',treeOid}`. Verified: live run exit 0, `treeOid` matches HEAD `a11a5e9c…`; rewrote `check-fork-workspace.test.mjs` (`valid`/`dirty`/`missing-tree`/`gitlink-regression`/`missing-router` + ambient-Git-routing control) `node --test` exit 0. Confirmed no external consumer reads the removed `expectedHead`/`actualHead` fields (only the `check` exit code).
- [x] `scripts/check-submodule-resolvable.mjs` — DIAGNOSED generic & KEEP AS-IS (do NOT rename). It is not cloudflare-os-specific: it's a general gitlink-provenance gate that enumerates ANY committed `160000` gitlinks and proves they are fetchable, correctly no-opping ("no committed gitlinks — nothing to check", exit 0) now that there are none. A valuable standing guard against any future un-provenanced submodule; renaming to `check-vendored-tree` would misdescribe it (the vendored-tree presence invariant is owned by `check-fork-workspace.mjs` + `deploy.ts` `requireVendoredCloudflareOs`).

## Discovered pre-existing, UNRELATED `check`-gate failure (surfaced 2026-12-29, not subtree drift)
- [ ] `scripts/deploy.ts --check` (last step of `pnpm run check`) fails with `ENOENT … packages/error-reporter/wrangler.prod.jsonc` — `wrangler deploy --config wrangler.prod.jsonc --dry-run` for `error-reporter`. This is PRE-EXISTING (the file was never git-tracked) and UNRELATED to the cloudflare-os consolidation; it was simply never reached before because `check` died at step 1 (now fixed). deploy.ts generates `wrangler.prod.jsonc` per worker from `wrangler.jsonc` (`errorReporting.enabled=true` → `generated.errorReporter`), so the generated prod config is not landing where `deployWorker(packageDirs.errorReporter)` reads it — a deploy-subsystem bug in the error-reporter path needing its own careful diagnosis. NOT fixed here (distinct concern; avoided blind-debugging an unrelated subsystem). Full-chain `pnpm run check` therefore still exits 1 at the deploy step until this is addressed separately.

## Remaining (needs per-file diagnosis — do NOT blind-sweep fleet logic)
- [ ] `scripts/check-fire-committed.mjs` — DIAGNOSED (2026-12-29), execution-ready plan below; NOT
  yet applied (delicate — its 200+-line test is deeply fork-coupled; warrants its own fully
  test-verified change, not a rushed tail-of-fire edit).
  - **GUARD 1 (WATCHED dirty) + GUARD 2 (BACKLOG placeholder-SHA): model-agnostic — KEEP.**
  - **GUARD 3 (lines ~100-128, "SUBMODULE SYNC") + GUARD 4 (lines ~130-139, "FORK WORKING-TREE
    DIRT"): submodule-premised — REMOVE (obsolete).** Post-subtree there is no `cloudflare-os/.git`,
    so `forkInitialized=false` ALWAYS, which makes GUARD 3 emit a false
    `"cloudflare-os not initialized — run git submodule update --init"` every fire → under `--ci`
    (exit logic line 147 includes `submoduleIssues.length`) it **falsely exits 1 and blocks lease
    release on every fire**. There is no gitlink to bump and no separate `origin/megabyte-os` fork
    branch to push (that fork repo is the one pending deletion) — committing+pushing the PARENT now
    fully covers the vendored tree.
  - **Re-cover the real protection via GUARD 1:** add `/^cloudflare-os\//` to `WATCHED` so a fire
    that edits the vendored tree but doesn't commit it is still caught (exactly as `^packages/` is).
    This preserves the fire-164 "deployed-but-uncommitted" protection under the subtree model
    (untracked `??` still allowed — generated `wrangler.prod.jsonc` etc.).
  - **Drop** `submoduleIssues`/`forkDirty` from the `out` object, `summary`, and stderr reporting;
    simplify the header doc (preserve the historical "why" for GUARDS 3/4 but mark them retired at
    the 2026-12-23 subtree consolidation).
  - **Test (`check-fire-committed.test.ts`, ~200 lines):** remove the fork/submodule scenarios
    (`uninitialized fork`, `broken fork gitdir`, all `fork-rename`/`fork-copy`/`forkDirty`/
    `origin/megabyte-os` cases); KEEP + re-point the NUL-porcelain framing tests (rename/copy/unusual
    path) at parent-repo WATCHED paths; ADD a `cloudflare-os/ dirty tracked file → GUARD 1 blocks`
    scenario + an `untracked cloudflare-os/ file → allowed` control.
  - **Verify:** `node --test scripts/check-fire-committed.test.ts` green; live `node
    scripts/check-fire-committed.mjs --ci` on the real repo exits 0 (clean tree) with NO false
    submodule issue; fleet run-the-loop end-of-fire preflight no longer false-fails.
- [ ] `.claude/commands/run-the-loop.md` + `.claude/run-the-loop/README.md` — replace `git submodule update --init cloudflare-os` / `git submodule status` fleet steps with subtree-integrity equivalents.
- [ ] `.agents/skills/cloudflare-os-operator/SKILL.md` + `references/troubleshooting.md` — migrate operator guidance to subtree (drop `--remote`/gitlink advice).
- [ ] `docs/MIGRATION.md` + `docs/deployment-provenance.md` — update submodule bootstrap/provenance steps to the subtree flow.
- [ ] Preserve `.ai/runs/*` historical logs verbatim (audit trail — do not rewrite).

## Verify
- [ ] `grep -rniE 'submodule'` (excl. `cloudflare-os/`, `node_modules/`, `.git/`, `.ai/runs/`) → only intentional subtree-accurate refs.
- [ ] `pnpm run check` GREEN + deploy dry-run GREEN + fleet preflight verified against the vendored tree.
