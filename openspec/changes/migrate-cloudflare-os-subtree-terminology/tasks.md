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
- [ ] `scripts/check-fire-committed.mjs` — diagnose the submodule/fork-pin branch: dead (remove) vs load-bearing (re-express against the vendored subtree). Add/confirm a regression check.
- [ ] `.claude/commands/run-the-loop.md` + `.claude/run-the-loop/README.md` — replace `git submodule update --init cloudflare-os` / `git submodule status` fleet steps with subtree-integrity equivalents.
- [ ] `.agents/skills/cloudflare-os-operator/SKILL.md` + `references/troubleshooting.md` — migrate operator guidance to subtree (drop `--remote`/gitlink advice).
- [ ] `docs/MIGRATION.md` + `docs/deployment-provenance.md` — update submodule bootstrap/provenance steps to the subtree flow.
- [ ] Preserve `.ai/runs/*` historical logs verbatim (audit trail — do not rewrite).

## Verify
- [ ] `grep -rniE 'submodule'` (excl. `cloudflare-os/`, `node_modules/`, `.git/`, `.ai/runs/`) → only intentional subtree-accurate refs.
- [ ] `pnpm run check` GREEN + deploy dry-run GREEN + fleet preflight verified against the vendored tree.
