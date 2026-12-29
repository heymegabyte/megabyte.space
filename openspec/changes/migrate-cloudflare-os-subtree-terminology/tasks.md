# Tasks — migrate cloudflare-os submodule→subtree terminology & fleet logic

One owner implements, tests, documents and verifies every task.

## Done in the opening change-set (2026-12-29)
- [x] `scripts/deploy.ts` — rename `requireSubmodule`→`requireVendoredCloudflareOs`, accurate subtree error (scripts typecheck GREEN).
- [x] `README.md` — drop stale `git submodule update --init` setup step; "pinned submodule"→subtree + vendoring cross-link.
- [x] `docs/cloudflare-os-vendoring.md` — "archived (read-only backup)"→"retired & slated for deletion (local mirror backup)".

## Remaining (needs per-file diagnosis — do NOT blind-sweep fleet logic)
- [ ] `scripts/check-fire-committed.mjs` — diagnose the submodule/fork-pin branch: dead (remove) vs load-bearing (re-express against the vendored subtree). Add/confirm a regression check.
- [ ] `scripts/check-fork-workspace.mjs` — same diagnosis for the fork-workspace preflight.
- [ ] `scripts/check-submodule-resolvable.mjs` — decide retire vs rename (`check-vendored-tree.mjs`) now that it no-ops; update `package.json` `check` accordingly.
- [ ] `.claude/commands/run-the-loop.md` + `.claude/run-the-loop/README.md` — replace `git submodule update --init cloudflare-os` / `git submodule status` fleet steps with subtree-integrity equivalents.
- [ ] `.agents/skills/cloudflare-os-operator/SKILL.md` + `references/troubleshooting.md` — migrate operator guidance to subtree (drop `--remote`/gitlink advice).
- [ ] `docs/MIGRATION.md` + `docs/deployment-provenance.md` — update submodule bootstrap/provenance steps to the subtree flow.
- [ ] Preserve `.ai/runs/*` historical logs verbatim (audit trail — do not rewrite).

## Verify
- [ ] `grep -rniE 'submodule'` (excl. `cloudflare-os/`, `node_modules/`, `.git/`, `.ai/runs/`) → only intentional subtree-accurate refs.
- [ ] `pnpm run check` GREEN + deploy dry-run GREEN + fleet preflight verified against the vendored tree.
