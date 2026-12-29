# Tasks — migrate cloudflare-os submodule→subtree terminology & fleet logic

One owner implements, tests, documents and verifies every task.

## Done in the opening change-set (2026-12-29)
- [x] `scripts/deploy.ts` — rename `requireSubmodule`→`requireVendoredCloudflareOs`, accurate subtree error (scripts typecheck GREEN). **Follow-up (sixth change-set):** the opening pass renamed only that one function; a later grep found the internal `submoduleBuild()` build helper (+ 9 call sites + 2 comments: "a package in the submodule's workspace", "submodule targets") STILL carrying submodule terminology. Renamed `submoduleBuild`→`vendoredBuild` (pairs with the existing `ownBuild`; internal, not exported, no test refs) + fixed both comments. Residual `submodule` in deploy.ts = 1 intentional (the `requireVendoredCloudflareOs` error "cloudflare-os is a git subtree, not a submodule — re-vendor via `git subtree pull`"). scripts-types GREEN.
- [x] `README.md` — drop stale `git submodule update --init` setup step; "pinned submodule"→subtree + vendoring cross-link.
- [x] `docs/cloudflare-os-vendoring.md` — "archived (read-only backup)"→"retired & slated for deletion (local mirror backup)".

## Done in the second change-set (2026-12-29)
- [x] `scripts/check-fork-workspace.mjs` — DIAGNOSED load-bearing (first step of `pnpm run check` + fleet run-the-loop preflight) and FIXED. It hard-expected a `160000` gitlink at `cloudflare-os`; post-subtree the tree is `040000`, so it returned `{ok:false,"committed cloudflare-os gitlink is missing"}` exit 1 — i.e. `pnpm run check` was broken at step 1. Re-expressed as a vendored-subtree presence check: `cloudflare-os` must be a committed `040000 tree` (never a `160000` gitlink → explicit regression error), with `packages/router/package.json` present; returns `{ok,mode:'subtree',treeOid}`. Verified: live run exit 0, `treeOid` matches HEAD `a11a5e9c…`; rewrote `check-fork-workspace.test.mjs` (`valid`/`dirty`/`missing-tree`/`gitlink-regression`/`missing-router` + ambient-Git-routing control) `node --test` exit 0. Confirmed no external consumer reads the removed `expectedHead`/`actualHead` fields (only the `check` exit code).
- [x] `scripts/check-submodule-resolvable.mjs` — DIAGNOSED generic & KEEP AS-IS (do NOT rename). It is not cloudflare-os-specific: it's a general gitlink-provenance gate that enumerates ANY committed `160000` gitlinks and proves they are fetchable, correctly no-opping ("no committed gitlinks — nothing to check", exit 0) now that there are none. A valuable standing guard against any future un-provenanced submodule; renaming to `check-vendored-tree` would misdescribe it (the vendored-tree presence invariant is owned by `check-fork-workspace.mjs` + `deploy.ts` `requireVendoredCloudflareOs`).

## Discovered pre-existing, UNRELATED `check`-gate failure (surfaced 2026-12-29, not subtree drift)
- [ ] `scripts/deploy.ts --check` (last step of `pnpm run check`) fails with `ENOENT … packages/error-reporter/wrangler.prod.jsonc` — `wrangler deploy --config wrangler.prod.jsonc --dry-run` for `error-reporter`. This is PRE-EXISTING (the file was never git-tracked) and UNRELATED to the cloudflare-os consolidation; it was simply never reached before because `check` died at step 1 (now fixed). deploy.ts generates `wrangler.prod.jsonc` per worker from `wrangler.jsonc` (`errorReporting.enabled=true` → `generated.errorReporter`), so the generated prod config is not landing where `deployWorker(packageDirs.errorReporter)` reads it — a deploy-subsystem bug in the error-reporter path needing its own careful diagnosis. NOT fixed here (distinct concern; avoided blind-debugging an unrelated subsystem). Full-chain `pnpm run check` therefore still exits 1 at the deploy step until this is addressed separately.

## Done in the third change-set (2026-12-29)
- [x] `scripts/check-fire-committed.mjs` — MIGRATED + VERIFIED. GUARD 3 (submodule sync: gitlink +
  push to `origin/megabyte-os`) + GUARD 4 (fork own-`.git` working-tree dirt) were submodule-premised
  and, post-subtree (`forkInitialized` always false), emitted a false "cloudflare-os not initialized —
  run git submodule update --init" every fire → **falsely exited 1 under `--ci`, blocking lease
  release**. Removed both; extended GUARD 1's `WATCHED` with `/^cloudflare-os\//` so an edited-but-
  uncommitted vendored file is still caught (fire-164 protection, untracked `??` still allowed);
  dropped `submoduleIssues`/`forkDirty` from `out`/`summary`/stderr; rewrote the header to record
  GUARDS 3/4 as retired at the 2026-12-23 subtree consolidation. Rewrote `check-fire-committed.test.ts`
  (removed all fork/submodule scenarios; kept + re-pointed the NUL-porcelain rename/copy/unusual-path
  parser tests at parent-repo paths; added `cloudflare-os/ dirty tracked → blocks`, `untracked incl.
  cloudflare-os/ → allowed`, unwatched-path, placeholder-SHA, clean-pass). Verified: `node --test` 8
  tests / 8 pass / 0 fail; live `node scripts/check-fire-committed.mjs` emits only
  `meta,dirty,placeholders,summary` (no `submoduleIssues`/`forkDirty`, no false "not initialized");
  `check-scripts-types.mjs` GREEN. The "unpushed fork" concern now folds into the parent repo's own
  push verification.

## Done in the fourth change-set (2026-12-29) — newly-found deploy-state scripts (NOT in the original grep)
- [x] `scripts/record-deploy.mjs` + `scripts/check-deploy-state.mjs` — MIGRATED + a REAL BUG FIXED.
  Neither was in the proposal's original Evidence grep, yet both carried `const SUBMODULE =
  "cloudflare-os"` + "fork gitlink" prose (an audit gap). Diagnosed post-subtree: `git rev-parse
  HEAD:cloudflare-os` now resolves to the vendored directory's TREE OID (not a `160000` gitlink SHA) —
  still non-null, so BOTH scripts keep functioning; the deploy-state comparison stays apples-to-apples
  (record-deploy writes the same rev-parse) and is arguably a BETTER fingerprint (the tree OID reflects
  shipped CONTENT, confirmed live: `HEAD:cloudflare-os` = `a11a5e9c…`, matching check-fork-workspace's
  `treeOid`). **BUG:** `record-deploy.mjs` `pushMain` pushed a SECOND target `git push origin
  megabyte-os` with `cwd=cloudflare-os/`; post-subtree that dir has no own `.git`, so git walked up to
  the PARENT repo and tried to push a (nonexistent) local `megabyte-os` branch → `src refspec … does
  not match any` → a spurious fail-soft failure on EVERY `pnpm deploy --push` (the `deploy` npm script
  runs `--commit --push`). Removed that target (the vendored subtree ships WITH the `origin main` push);
  rewrote its two `pushMain` tests (which had asserted the buggy 2-target behavior "inside the submodule
  tree"). Renamed both `const SUBMODULE`→`VENDORED_DIR`; fixed stale comments — including
  check-deploy-state's reference to the REMOVED `check-fire-committed` GUARD 4 — and reworded "fork
  gitlink"→"vendored-tree OID" in the advisory MESSAGES, while PRESERVING the persisted
  `.last-deploy.json` `forkSha`/`forkMatches` field names (receipt + caller + `check-deploy-state.test.ts`
  compat — a schema rename would be a zero-benefit one-way-door) and every test-asserted message
  substring (so `check-deploy-state.test.ts` needed NO edit). Verified: `node --test
  record-deploy.test.ts check-deploy-state.test.ts` 22/22 pass; `check-deploy-state.mjs --selftest`
  10/10; `check-scripts-types.mjs` GREEN; no local/remote `megabyte-os` branch existed (the old push was
  pure noise, no unwanted side effect); residual `submodule` tokens are intentional historical context.
  NOTE: the live `.last-deploy.json` still holds a PRE-subtree gitlink (`836d4b45…`, 2026-12-02), so
  `check-deploy-state` currently prints a transient false "drift" (advisory, exit 0) that SELF-HEALS on
  the next `record-deploy` run (writes the current tree OID). No action needed.

## Done in the fifth change-set (2026-12-29) — run-the-loop.md command doctrine (the DOCTRINE-LEVEL pass)
- [x] `.claude/commands/run-the-loop.md` — the LOAD-BEARING fleet command, FULLY migrated. Covered:
  the mission ("PINNED submodule"→"VENDORED via git subtree"); the two dead §0 commands (`git
  submodule update --init cloudflare-os`→"checks out WITH the repo" + `check-fork-workspace.mjs`;
  `git submodule status`→`check-fork-workspace.mjs` subtree-integrity); the big RESUME-CHECK **salvage
  paragraph** — the code↔doc inconsistency the THIRD change-set INTRODUCED (it still described
  check-fire-committed's REMOVED `forkDirty`/gitlink-behind-pushed-fork/push-to-`megabyte-os`
  mechanics) → rewritten to the dirty-`cloudflare-os/`-tree + committed-tree-OID reality, preserving
  every fire-number + memory slug + the salvage discipline; the 4 canonical answers (#2 PINNED
  core→VENDORED core, #4 submodule-force-moves→unreviewed subtree pulls); the §1.18 Upstream Sync lane
  (pin-bump→`git subtree pull` from a reviewed ref per `docs/cloudflare-os-vendoring.md`); roles 6/12 +
  the §3 boundary + the brief contract + the adversarial diff-review (submodule-pointer-move→unreviewed
  vendored-upstream edit); and the dense GitHub-fleet-execution-contract block (fork `.git` marker /
  exact-pin bootstrap / fork-pin / externally-advanced-gitlink → vendored-tree / exact-ref /
  subtree-pull). PRESERVED the still-valid meanings a blind sed would have broken: the `pinned` pnpm
  version (L145-147), `Opus-pinned` model routing (L262/330/332), and "fork" where it names the
  upstream `heymegabyte/cloudflare-os` fork remote the subtree still pulls from. Verified: `grep -nE
  'submodule'` → 1 line (the intentional "there is NO submodule to initialize"); all residual
  `gitlink`/`pinned` are intentional.

## Done in the eighth change-set (2026-12-29) — remaining docs + the whole-repo acceptance audit
- [x] `CLAUDE.md` (always-loaded) + `.claude/run-the-loop/ARCHITECTURE.md` — CLAUDE.md gave an
  actively-WRONG upgrade procedure (`git -C cloudflare-os fetch upstream`, `git push origin
  megabyte-os`, bump the gitlink — none exist post-subtree) → the `git subtree pull` flow; ARCHITECTURE
  fork description + `pnpm check` prereq + check-deploy-state description → vendored-tree reality.
- [x] `docs/customization.md` — current-guidance Upgrade procedure fully migrated (gitlink bump /
  restore-previous-gitlink → `git subtree pull` / revert-the-pull); gatekeeper + code-extension boundary.
- [x] `scripts/check-depth-candidates.mjs` (two error-hint strings) + `scripts/deployment-config.ts`
  (type-only-import rationale comment) + `scripts/deploy.test.ts` (buildCommands comment) +
  `scripts/check-scripts-types.mjs` (check-chain comment) → vendored-cloudflare-os-tree wording.
  Verified: scripts-types GREEN; `deploy.test.ts` 29/29 (vendoredBuild rename holds).
- [x] **ADR-discipline banner approach for the historical/decision docs** (do NOT rewrite history,
  per `documentation-as-code`): `docs/decisions/0002-fresh-cloudflare-os-relaunch.md` (a 2026-10-09
  decision + audit), `docs/MIGRATION.md` (ADR-0002 plan-of-record + a large appended per-fire log),
  `docs/deployment-provenance.md` (provenance spec + per-fire log) each got a dated 2026-12-23
  superseding banner; their submodule/gitlink/`.gitmodules` body refs are PRESERVED as the accurate
  record of that era, contextualized by the banner → `docs/cloudflare-os-vendoring.md`.
  `docs/ws-11-rollback.md` (runbook): the two refs migrated to the vendored tree, preserving the
  WS-11 pin `6478a144` as a historical note.
- [x] **Whole-repo acceptance audit (grep -rniE 'submodule', excl cloudflare-os/,node_modules,.git,.ai/runs).**
  Every ACTIVE doc/code surface is migrated. Residuals are all intentional/preserved: LEDGER (50) +
  BACKLOG (16) historical logs (explicit preserve-verbatim rule — authoritative doctrine now lives in
  the migrated run-the-loop.md); `check-submodule-resolvable.mjs`+test (41) — a GENERAL gitlink-
  provenance detector whose PURPOSE is finding submodules (kept, not cloudflare-os-specific); this
  change's own OpenSpec records (49); the banner'd historical docs (MIGRATION/provenance/0002);
  migrated scripts' intentional historical notes ("was a submodule until 2026-12-23", retired-GUARD-3/4
  comments, the gitlink-regression test); script-name references (`check-submodule-resolvable.mjs` in
  package.json/README); and `docs/cloudflare-os-vendoring.md`'s own "was a submodule until" line.
- [x] **Intentional EXCLUSION — protected build configs.** `vite.config.ts`, `tsconfig.json`,
  `scripts/tsconfig.json` carry cosmetic "ported from the submodule's own config" COMMENTS. The
  `config-protection` PostToolUse hook blocks agent edits to lint/build configs (correctly — don't
  lower the bar silently). These are cosmetic comments, the lowest-value refs, and not worth a
  `/improve-lint` override; left as-is. (If desired later: `/update-config` to authorize the 5 comment swaps.)

## Done in the ninth change-set (2026-12-29) — pre-deletion backup audit surfaced a dead upgrade command
- [x] **Backup-safety audit before the armed `DELETE-REPOS.sh`.** Verified every repo targeted for
  unattended deletion has a recoverable local mirror at `~/Documents/.repo-backups-2026-12-23/`. Found a
  GAP: 5 of 6 had `<repo>.git` mirrors but `cloudflare-os` had NONE — yet `docs/cloudflare-os-vendoring.md`
  CLAIMED "a full mirror backup is archived locally." Created the missing `cloudflare-os.git` mirror
  (97M, 33 refs: `main` c04c0d2d + dependabots + tags) → the claim is now true; deletion is recoverable
  (standalone repo → mirror; megabyte-patched version → this repo's subtree).
- [x] **Dead upgrade command fixed** (surfaced by the audit): `git ls-remote` proved the fork has NO
  `megabyte-os` branch (only `main` + dependabots), AND the fork `heymegabyte/cloudflare-os` is itself
  one of the repos being deleted. So the documented `git subtree pull …heymegabyte/cloudflare-os.git
  megabyte-os` (in `docs/cloudflare-os-vendoring.md` + the CLAUDE.md upgrade note) referenced a
  nonexistent branch on a soon-deleted fork. Repointed both to the official upstream
  (`git subtree pull --prefix=cloudflare-os https://github.com/cloudflare/cloudflare-os.git main`,
  resolve conflicts in favour of the vendored megabyte patches) — the permanent, correct forward source.
  Verified no ACTIVE doc still instructs the dead fork-branch pull (the only residual `@megabyte-os`
  refs are in the banner'd historical MIGRATION.md/0002 ADR + intentional record-deploy notes).

## Remaining
- [x] **Docs/skills subtree migration — DOCTRINE-LEVEL, not a mechanical text swap (re-scoped after
  reading the files 2026-12-29). DONE across change-sets 5–8** (run-the-loop.md 5th · README+OPERATING-PRINCIPLES 6th · operator-skill+refs 7th · CLAUDE/ARCHITECTURE/customization/ws-11 + the ADR/MIGRATION/provenance banners 8th). Original re-scope note preserved below for provenance; every file it names is now migrated or banner'd. `.claude/commands/run-the-loop.md` (+ `.claude/run-the-loop/
  README.md`, `OPERATING-PRINCIPLES.md`) weave the submodule concept into load-bearing fleet doctrine,
  not just setup commands: an "Upstream Sync lane that bumps the PIN", "overlay boundary / never edit
  inside the submodule", "a submodule pointer move = drift → revert", `git submodule update --init
  cloudflare-os` + `git submodule status` fleet steps, and a large salvage paragraph (run-the-loop.md
  ~L223) that still describes `check-fire-committed.mjs`'s NOW-REMOVED `forkDirty`/gitlink-stranding/
  push-to-`origin/megabyte-os` behavior (a code↔doc inconsistency this change-set introduced). Doing
  this right requires DECISIONS about the subtree operating model — upstream sync becomes `git subtree
  pull --prefix=cloudflare-os <url> <ref>` (canonical cmd in `docs/cloudflare-os-vendoring.md`); the
  "bump the pin" / "never edit in-tree" / "pin-move = drift" doctrine must be restated for a vendored
  tree; the salvage paragraph must drop the submodule sub-clauses while keeping the still-true core
  (dirty watched tree + no live fire = stranded ⇒ salvage; GUARD 1 now covers `^cloudflare-os/`). The
  core salvage principle and `check-fire-committed` invocation remain valid — only the submodule
  sub-clauses are stale. NOT a safe rushed-loop edit; warrants a focused doctrine pass. Lower-value
  than the code fixes already landed (these are reference/runbook text; nothing is blocked). Also:
  `.agents/skills/cloudflare-os-operator/SKILL.md` + `references/{troubleshooting,upgrade-and-rollback}.md`
  (submodule init + gitlink/`--remote` guidance), `docs/MIGRATION.md`, `docs/deployment-provenance.md`,
  `docs/customization.md`, `docs/ws-11-rollback.md`, `docs/decisions/0002-fresh-cloudflare-os-relaunch.md`.
  Preserve `.ai/runs/*` + LEDGER/BACKLOG historical logs verbatim.
- [ ] (separate concern, not subtree drift) `scripts/deploy.ts --check` ENOENT on
  `error-reporter/wrangler.prod.jsonc` — see the Discovered section above.
- [x] `.claude/run-the-loop/README.md` + `OPERATING-PRINCIPLES.md` — DONE (sixth change-set): mirrored the run-the-loop.md doctrine — VENDORED-core (#3), the subtree-pull Upstream-Sync lane (role 18), `check-fork-workspace.mjs` replacing `git submodule status` at orient, the vendored-upstream-edit boundary (roles 6/12 + adversarial review + "Vendored-subtree discipline" + "the vendored-subtree boundary is LAW"), the #4 pause-list, the README header blockquote, and the one-way-door ADR "subtree-pull" class. Verified: `grep -ciE 'submodule|gitlink|pointer'` = 0 on both.
- [x] `.agents/skills/cloudflare-os-operator/SKILL.md` + `references/{troubleshooting,upgrade-and-rollback}.md` — DONE (seventh change-set). Confirmed megabyte.space-LOCAL (tracked here, no portable `~/.agents/skills` copy, `.gitmodules` gone — so this repo's reality IS subtree). Migrated: the wrapper intro (pins-as-submodule → vendors-via-subtree, noting the historical submodule pattern honestly rather than erasing it); the setup baseline (dropped the dead `git submodule update --init`; `.gitmodules` source-read → `docs/cloudflare-os-vendoring.md`); the provenance record + mutation summary (gitlink → tree OID); the "Upgrade" op mode + "## Vendored Subtree Upgrade" section (gitlink bump → `git subtree pull` from a reviewed ref); and a full REWORK of troubleshooting's "## Vendored Subtree And Provenance" table — the `git submodule status` / `+` / `-` / "not initialized" / gitlink symptoms have NO subtree analog, so they became corrupt-working-tree + upstream-pull + uncommitted-vendored-edit symptoms. Preserved `project-pinned Wrangler` (a version pin, not submodule). Residual `submodule` = 2 intentional (SKILL L11 historical note; troubleshooting L40 accurate "not a submodule checkout" contrast); `gitlink`/`gitmodules` = 0 across all three.
- [x] `docs/MIGRATION.md` + `docs/deployment-provenance.md` — DONE (eighth change-set) via the ADR-discipline banner (see eighth change-set above).
- [x] Preserve `.ai/runs/*` + LEDGER/BACKLOG historical logs verbatim (audit trail — honored; not rewritten).

## Verify
- [x] `grep -rniE 'submodule'` (excl. `cloudflare-os/`, `node_modules/`, `.git/`, `.ai/runs/`) → every ACTIVE doc/code surface migrated; all residuals are intentional/preserved/historical (see the eighth change-set acceptance audit). The ONLY arguably-stale residuals are 5 cosmetic comments in 3 protected build configs, intentionally excluded (config-protection hook).
- [ ] `pnpm run check` GREEN + deploy dry-run GREEN — subtree STEPS verified (check-fork-workspace + check-submodule-resolvable + scripts-types GREEN; record-deploy/check-deploy-state/deploy tests GREEN). NOTE: full-chain `pnpm run check` still exits 1 at the PRE-EXISTING, unrelated `deploy.ts --check` `error-reporter/wrangler.prod.jsonc` ENOENT (a deploy-subsystem bug, tracked in the Discovered section — out of scope for this terminology migration).
