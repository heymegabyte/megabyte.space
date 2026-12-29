# Migrate cloudflare-os submodule→subtree terminology & fleet logic

**Owner:** claude session 38cf5156 (one owner through verification)
**Status:** COMPLETE within scope + authority (8 change-sets). All ACTIVE code + fleet-doctrine + operator-skill + docs migrated: deploy-state scripts (+ a real `record-deploy` fork-push bug fixed) · deploy.ts (`vendoredBuild`) · check-fork-workspace · check-fire-committed · run-the-loop.md · run-the-loop/README + OPERATING-PRINCIPLES + ARCHITECTURE · cloudflare-os-operator SKILL + 2 references · CLAUDE.md · customization.md · scripts (check-depth-candidates, deployment-config, deploy.test, check-scripts-types). Historical/decision docs (0002 ADR · MIGRATION.md · deployment-provenance.md · ws-11-rollback) got dated superseding banners per `documentation-as-code` (history preserved, not rewritten). Intentionally excluded/preserved: LEDGER/BACKLOG + `.ai/runs` historical logs, the general `check-submodule-resolvable` detector (keep-as-is), and 5 cosmetic comments in 3 config-protection-guarded build configs. NOTE: full-chain `pnpm run check` is still blocked by the PRE-EXISTING, unrelated `error-reporter/wrangler.prod.jsonc` ENOENT (own concern, tracked in tasks.md).
**Priority:** medium (no runtime breakage today; misleading advice + latent fleet-logic drift)
**Opened:** 2026-12-29

## Problem

On 2026-12-23 `cloudflare-os/` was consolidated from a **git submodule** into a **git subtree**
(`megabyte.space` is now the single source of truth; `heymegabyte/cloudflare-os` retired, deletion
pending — see `docs/cloudflare-os-vendoring.md`). The vendored content landed, but the repo's
**submodule-era tooling, fleet orchestration logic, and agent-skill docs were not migrated**. There
is no `.gitmodules` and `cloudflare-os` is now a normal tracked tree (mode `100644`, not a `160000`
gitlink), so every "it's a submodule" assumption is stale.

## Evidence (grep, 2026-12-29)

- `scripts/deploy.ts` — `requireSubmodule()` + error "Run git submodule update --init". **FIXED
  this change-set** (renamed `requireVendoredCloudflareOs`, accurate subtree advice; same
  `existsSync("cloudflare-os/package.json")` guard; scripts typecheck GREEN).
- `scripts/check-submodule-resolvable.mjs` — runs in `package.json` `check`; now no-ops
  ("no committed gitlinks — nothing to check", exit 0). Dead but harmless; decide keep-renamed vs retire.
- `scripts/check-fire-committed.mjs:108` — fork-verification LOGIC that reports "submodule not
  initialized — run git submodule update --init before verifying the fork". **Load-bearing fleet
  (run-the-loop) code** — needs diagnosis: is the submodule/gitlink detection now dead, or does it
  misbehave against a vendored tree? **MIGRATED + VERIFIED** (third change-set — retired GUARDs 3/4).
- `scripts/check-deploy-state.mjs` + `scripts/record-deploy.mjs` — **NOT surfaced by this grep (an
  audit gap)**, yet both carried `const SUBMODULE = "cloudflare-os"` + "fork gitlink" prose. **FIXED
  this change-set** (fourth change-set in `tasks.md`): post-subtree `git rev-parse HEAD:cloudflare-os`
  resolves to the vendored TREE OID (non-null) so both scripts still function; removed a REAL
  `record-deploy` `pushMain` bug (the retired `git push origin megabyte-os` fork target that fail-soft
  errored on every `pnpm deploy --push`), renamed the const, fixed stale comments/messages (incl. a
  reference to the removed `check-fire-committed` GUARD 4), and KEPT the `.last-deploy.json`
  `forkSha`/`forkMatches` schema. Verified: 22/22 tests + 10/10 selftest + scripts-types GREEN.
- `scripts/check-fork-workspace.mjs` — fork-workspace preflight premised on a submodule checkout;
  it hard-expected a `160000` gitlink and so broke `pnpm run check` at step 1 post-subtree. **FIXED
  this change-set** (re-expressed as a vendored-subtree presence check; live + test verified).
  Surfaced a **pre-existing, unrelated** downstream failure: `deploy.ts --check` ENOENTs on
  `packages/error-reporter/wrangler.prod.jsonc` (never-tracked; a deploy-subsystem bug, not subtree
  drift) — recorded in `tasks.md`, left for separate diagnosis.
- `.claude/commands/run-the-loop.md:209,222` + `.claude/run-the-loop/README.md:65` — fleet-run
  instructions to `git submodule update --init cloudflare-os` / `git submodule status` the pin.
- `.agents/skills/cloudflare-os-operator/SKILL.md:44,152` + `references/troubleshooting.md:42,49` —
  operator skill still instructs submodule init + gitlink/`--remote` guidance.
- `docs/MIGRATION.md:128` + `docs/deployment-provenance.md:275` — submodule bootstrap/provenance steps.
- `README.md` — stale `git submodule update --init` setup step + "pinned submodule" wording.
  **FIXED this change-set** (dropped the step; cross-linked vendoring; "subtree" wording).

## Improvement

Audit every submodule reference per-file and migrate it to the subtree reality: correct docs/skills to
subtree language + the vendoring workflow; and for the LOGIC files (`check-fire-committed.mjs`,
`check-fork-workspace.mjs`, run-the-loop machinery) decide per-file whether the submodule/fork-pin
detection is now dead code (remove), still needed for an unrelated fork-workspace concept (keep but
re-express against the subtree), or should be replaced by a subtree-integrity check.

## Benefit

- No misleading "run git submodule update --init" recovery advice anywhere (it does nothing now).
- Fleet run-the-loop verification no longer reasons about a non-existent gitlink/pin.
- Terminology across code + docs + skills matches the actual repo shape (`drift-detection`,
  `naming-no-transient-prefixes`, `documentation-as-code`).

## Scope

megabyte.space only. In: the files listed under Evidence (minus the two already FIXED). Out: the
vendored `cloudflare-os/` tree itself; the upstream `cloudflare/cloudflare-os` relationship (still a
real subtree remote); anything outside this repo.

## Dependencies

None blocking. Independent of the gated `heymegabyte/cloudflare-os` GitHub deletion (that deletion
does not change the already-vendored subtree).

## Acceptance

- `grep -rniE 'submodule' . ` (excluding `cloudflare-os/`, `node_modules/`, `.git/`, and preserved
  historical `.ai/runs/` logs) returns only intentional, subtree-accurate references.
- `pnpm run check` subtree steps GREEN (fork-workspace + submodule-resolvable verified); fleet
  run-the-loop preflight no longer emits a false "gitlink missing" for the vendored tree. NOTE:
  full-chain `check` still exits 1 at `deploy.ts --check` on the pre-existing, unrelated
  `error-reporter/wrangler.prod.jsonc` ENOENT (tracked in `tasks.md`) — out of scope for the
  subtree terminology migration.
- Each LOGIC file's submodule branch is explicitly removed, retained-and-re-expressed, or replaced —
  with a one-line rationale — and covered by its existing/added check.
