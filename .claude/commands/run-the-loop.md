---
description: One verified fire of the Megabyte OS convergence loop. Claims the fire lease (overlapping scheduled fires coalesce, never collide), reads the canonical home under .claude/run-the-loop/ (README · OPERATING-PRINCIPLES · ULTIMATE-REQUIREMENTS · PROJECTSITES-ABSORPTION · BACKLOG · LEDGER · ARCHITECTURE), fans out the named worktree-isolated roster (15 rotating + 2 STANDING — Long-Trail TDD §1.16 + Deep UI Explorer/Visual Intelligence §1.17 — + the every-2-fires Upstream Sync lane §1.18 + dynamic roles) under a category budget, runs a convergence + adversarial-review phase, generates LONG 30-50+ action golden-path journeys that build-diagnose-fix-continue, advances Beautify-10x passes tracked in .claude/modifier-matrix.json, verifies + deploys + prod-verifies BOTH surfaces (apex + OS), commits to main, advances the BACKLOG frontier, and leaves ≥1 loop self-improvement. Fires when Brian says "run the loop".
argument-hint: "[role/lane name, category, or 'all' (default)]"
---

# Run The Loop — megabyte.space (Megabyte OS estate)

One deliberate fire of the megabyte.space convergence loop. Advance the **frontier** in
`.claude/run-the-loop/BACKLOG.md` by one coherent, verified slice per active workstream (default
`all`; or scope to `$ARGUMENTS`). **One coherent slice per role per fire** — never split a slice
across follow-ups; never start a large pass in a context-saturated session.

**The mission:** megabyte.space is the **ADVANCED PLAYGROUND** — the frontier estate where
AI-native, CF-native, edge-native, agentic UI evolution runs hottest. Every fire ABSORBS proven
projectsites.dev capability (Notion-like tables/grids/charts · Airtable-level automation on
SQLite/D1/DO · Coinbase-Pro-density dashboards · integrations everywhere) into Cloudflare OS's UI
in minimal, visually-inspected, perfectly-placed increments — wrapped in WebGL + advanced web APIs
(WebGPU, Web Audio, WebRTC, View Transitions). **projectsites.dev = stability; megabyte.space =
frontier.** The upstream `cloudflare-os` tree is VENDORED via `git subtree` — enhancements land in the
starter-owned layers (router worker `megabyte-os`, `packages/home`, custom gatekeepers, `/admin`
branding) or a carefully-rebased overlay, never blind in-tree edits to the vendored upstream code.

**Every fire is a MULTI-PHASE wave, never queue-draining.** A roster of 15 rotating named roles
plus 2 STANDING roles (fan-out) runs in ONE message, followed by a **convergence phase**
(normalize) and an **adversarial-review phase** (hunt regressions). The loop replenishes its own
backlog — Product Discovery + the audit roles GENERATE the next wave — and **every cycle leaves ≥1
improvement to how future loops operate** (§8). A fire that appends zero next-wave items OR zero
loop-improvement means a role under-delivered.

## GitHub fleet execution contract

For an incoming GitHub fleet run, this section overrides the legacy session instructions
throughout §§0–11. Execute exactly one iteration inside the assigned isolated worktree.

- **Choose from the current mission before the legacy frontier.** Read active deployment/migration
  ADRs and `docs/MIGRATION.md` when present before selecting absorption/beautify work. ADR 0002
  retires that work for the apex. An unavailable declared upstream subtree remote is a provenance
  blocker for an Upstream-Sync pull: a SHA returned by another repository's API does not prove Git
  fetchability or authorize a URL substitution. A ref-tip-only gate is not proof that an ancestor ref
  is unfetchable; verify the declared remote before a reviewed subtree pull. For capability teardown,
  verify queued calls, dispatched calls awaiting execution, and in-flight effects separately.
  Locally closing a proxy leaves backend effects subject to the backend cancellation policy.
  The vendored `cloudflare-os/`
  tree checks out WITH the parent repo (no separate fork `.git` or gitlink),
  so its presence IS the parent checkout. Record capped API comparisons as incomplete diffs.
  For candidate rehearsals, record the exact source SHA and frozen-lock checksum, keep
  scratch installs separate from the committed vendored tree (`HEAD:cloudflare-os`), and distinguish Node/workerd
  fixture tests from browser, native-client and live-provider acceptance.
  For new integration candidates, distinguish upstream package discovery from
  this wrapper's explicit service/build/deploy list and per-Worker public-origin
  configuration. Workshop PUBLIC_BASE_URL does not establish a vendor's BASE_URL;
  require exact connection/callback-origin evidence before crediting readiness.
  Record complete-range inventories separately from reviewed coverage: commit/path counts
  never imply a full security audit. Include changed dependency manifests, generated
  Worker bindings/migrations and ambient preinstalls in candidate rehearsal acceptance.
  For new session/ticket lifecycles,
  review concurrent stage/redeem schedules and already-open capability expiry separately
  from sequential replay tests; source review never credits native-client/runtime acceptance.
- **Recovery is local; publication is shared.** Fetch and inspect `origin/main`, prior Actions
  receipts and retained worktree commits before selecting work. Fleet-origin-ahead is normal,
  not proof of a lease race. Confirm retained result commits are ancestors of `origin/main`
  before treating them as published; a success report alone is insufficient. Inspect retained
  files/commits read-only and recover verified unpublished work into the assigned workspace
  when appropriate. Do not mutate or delete another worktree. A dirty canonical main-tree
  strand remains that tree's recovery responsibility; fleet commits do not salvage it.
- **Keep the assigned snapshot.** Do not run the legacy `git pull --rebase` orientation step
  in this isolated worktree. Preserve the incoming base and commit verified changes locally;
  the outer runner owns fast-forward publication and reports any conflict. Never push main,
  invoke `record-deploy --push`, or run the root `pnpm deploy` publishing tail. If deployment
  is authorized and credentials are available, use `node scripts/deploy.ts` and then
  `node scripts/record-deploy.mjs` without `--commit`/`--push`; include that receipt in the
  local bookkeeping commit and verify production before claiming deployment success.
- **Check source-map delivery per deployment path.** Record effective per-Worker
  bundle flags and verify symbolication against the observed version. Packaged releases
  can omit maps even when direct Wrangler uploads use them. Require a matching module
  digest before using a reconstructed map.
  For Worker config changes, run the packaged release manifest fixture independently
  of the standalone wrapper dry-run. A base key can survive config cloning while
  the package generator rejects it. Keep the generator's strict key check and
  verify renderer behavior and account-specific binding semantics before updating
  the golden manifest.
- **Commit labels are not build evidence.** Before crediting source correlation, use
  the execution contract in `docs/deployment-provenance.md`: immutable build inputs,
  actual artifact/config identity, per-Worker version/allocation read-back and durable
  partial results. A post-deploy HEAD stamp or tag alone is insufficient. Router-only
  assets and separately deployed auth require their own scoped evidence. This rule
  does not authorize a production redeploy or a historical receipt rewrite.
- **GitHub owns cadence.** Do not create session cron, arm the launchd watchdog, or launch
  another loop. Claim/heartbeat the lease only in the assigned worktree; finish with
  `node scripts/loop-fire-lock.mjs release --run-id <incoming-run-id>` after the clean-tree
  gate. Do not use `handoff`: it writes the legacy watchdog trigger. The worktree-local lease
  does not lock another worktree; the fleet repository lock serializes fleet runs, while
  independently running sessions still require conflict review at publication.
  Keep temporary launchers in an ignored workspace directory and remove them after use.
  Before release, also check `git status --porcelain --untracked-files=all`; the tracked
  source gate alone misses scratch files that block outer-runner publication.
  Put temporary package-manager shims under an existing ignored path such as
  `scripts/.fleet-bootstrap/` and use `git check-ignore` on the planned file
  before creating it. Keep shims out of bookkeeping staging.
- **Separate fixture acceptance from source acceptance.** The preflight's expected rejection of a bad vendored tree (a `160000` gitlink regression or a missing router package) is a passing regression assertion, while an actually-absent vendored source leaves full gates incomplete. Chain the real preflight (`check-fork-workspace.mjs`) and the vendored-workspace install with `&&`; a semicolon can let pnpm discover only the parent workspace after a rejection. A green preflight is the local identity evidence.
- **Persisted metadata must survive serialization.** For offline evidence validation,
  reject coercible non-string digests before regex checks. Regression acceptance
  includes reopening persisted valid input and rejecting malformed input before
  committed evidence exists; successful append alone cannot prove recoverability.
- **Separate persisted checkpoints from completion.** A collector may deliberately
  persist only partial snapshots even when its in-memory return is complete.
  Reopen the actual stored representation before crediting durable completion;
  JSON write/read alone does not establish crash durability or atomic replacement.
- **Audit records need outcome and producer evidence.** An append-before-write
  log can retain attempts after a setting rolls back; reconcile authoritative state
  before crediting an applied change. A record kind inserted directly by SQL
  fixtures is not proof that production emits it. Source schema, fixture execution,
  persisted records and observed runtime effects establish different claims.
- **Missing credentials limit evidence.** Complete useful decision-independent work and
  report blocked deployment, authenticated long journeys, storage reconciliation and visual
  inspection separately. Anonymous HTTP probes cannot substitute for these gates. Keep
  acceptance items open and visual scores unchanged unless freshly verified. Record a
  non-secret `agent-report.json` at the incoming log directory with observed checks and gaps.
  Keep `tests` scoped to checks executed in this iteration. Record historical failing
  checks in `warnings` with their original run and outcome, and link retained evidence;
  recovery must not imply either a fresh failure or fresh build acceptance.
  Resolve the exact report path from the incoming log directory (or `AI_FLEET_REPORT`)
  and write the initial report before the first network wait, delegated task, or
  recovery commit. Update it after terminal checks and before closing. If a retry
  resumes this run, reopen that same report and reconcile it with the current
  worktree and completed checks. Reopen the final report and check required
  fields before releasing the lease. A clean worktree and successful agent exit
  do not supply that report.
  Mark active checks incomplete; a checkpoint preserves observed evidence if the
  backend is interrupted, but never turns a running check into successful acceptance.
  Review retained tracked diffs as well as commits. Keep prepared frontier edits in a
  patch until the atomic bookkeeping step can apply and commit them together. Verify
  the full worktree status, including the vendored `cloudflare-os/` tree, before releasing the lease.
- **Bound remote orientation.** Put explicit time limits on GitHub history and subtree-remote
  network operations. If unavailable, inspect retained receipts/objects read-only and
  report remote history or exact-ref subtree bootstrap as incomplete; never substitute an
  older fork revision to make checks green. An anonymous 404 or disabled-prompt credential
  error does not distinguish a private repository from an absent one; report that
  access as unverified rather than claiming the declared repository was deleted.
  Stop this run's stalled queries before closing. See the bootstrap diagnostic
  evidence table in `docs/deployment-provenance.md`. Fetching only the fork remote
  proves that fork's ref is reachable, not official-candidate reachability: when an official candidate
  SHA is absent, add the declared official upstream remote and fetch `main`
  before concluding the object is unavailable.
- **Keep nested package-manager execution pinned.** A successful direct
  `node <pinned-pnpm-entry> install` does not prove that nested scripts can resolve
  `pnpm` on PATH. Before the full wrapper check, verify the pinned launcher AND
  its child-shell lookup. If needed, use a run-local PATH shim that invokes the
  same version; preserve global toolchain/auth configuration. A launcher failure
  leaves the downstream gates unrun, rather than proving a source/build defect.
  Run the fork preflight before direct root build/test entry points too; only
  `check` currently includes it automatically.
  If a nested Vite+ build rejects the pnpm tarball hash after frozen installs
  pass, independently verify the canonical npm registry artifact against the
  fork's `packageManager` digest. Retry with a process-local registry override
  so nested task runners use that artifact. Preserve hash verification and
  leave machine registry settings intact.
- **Keep wrapper repairs separable from vendored-package failures.** If the wrapper's
  frozen install, tests and changed packages pass but an unchanged vendored `cloudflare-os`
  package blocks the dry-run, preserve the verified wrapper repair and record the first
  failing vendored-package target and the committed `cloudflare-os` tree OID. Leave the
  end-to-end gate open until a reviewed vendored revision passes it.
- **Finish verification before reporting it.** Start frozen installs and the full wrapper
  check early enough to collect their exit status within the fleet deadline. Dependency
  consumers start only after both installs finish. Before the vendored-workspace install, verify
  `cloudflare-os/packages/router/package.json` is present (the committed subtree checks out WITH the
  repo — there is no separate `.git` or gitlink to resolve); a missing vendored tree would make pnpm
  discover/install only the parent workspace, which is not the full vendored build context.
  A prior receipt saying `running` is
  unfinished evidence: rerun or reconcile the actual process, never inherit it as green.
  Final reports name terminal check outcomes; interrupted checks remain incomplete.
  After an externally landed subtree pull (an upstream advance), check the vendored package manifests
  imported by the wrapper against its workspace membership, catalog and lockfile. Exact-ref
  fetchability does not establish dependency compatibility. A root frozen-lockfile
  failure blocks wrapper consumers, but the vendored-workspace frozen install can still be
  verified independently after the subtree-integrity preflight.
  Update the report checkpoint immediately after EACH frozen install exits, before
  starting the next stage; retain its launcher/version and exit status. A later
  interruption must not erase completed bootstrap evidence or imply wrapper success.
  A log ending at the final Router `--dry-run` is still not a terminal receipt:
  `deploy.ts` awaits generated-config cleanup afterward, and that cleanup can fail.
  Capture the wrapper process exit status (not `tee` or a log filter), then verify
  generated configs were removed. Keep progress updates flowing while the check
  runs so an inactivity timeout does not strand otherwise completed validation.
  Budget the full wrapper from prior terminal timings and reached build stages;
  do not repeat a short timeout that only reaches the first build. Reserve time
  for terminal evidence, bookkeeping and clean-tree release before the fleet deadline.
  When starter and fork installs share package directories, record install
  order and check the tool version resolved by the shared package before the
  test sweep. At `c3973908`, installing the starter last selects Vitest
  4.1.10 for fork error-reporting and rejects its Vitest 5 flag. Installing
  the fork last restores Vitest 5.1.0 and lets the wrapper reach later gates.
  If a frontend build reports JavaScript heap exhaustion, inspect Node's heap limit,
  available host memory and the inherited cgroup memory budget before a bounded
  process-local heap retry. Host free memory alone does not establish fleet headroom.
  Do not change host services or repeatedly rerun the same memory-limited command.
  Inspect `memory.high` as well as `memory.max`: sustained throttling can stall
  installs below the hard limit. When concurrent frozen installs show memory
  pressure, stop and record the interrupted attempt, then finish them serially
  before starting dependency consumers. Preserve host/cgroup limits.
  Derive the actual cgroup filesystem path from `/proc/self/cgroup` in the same
  shell invocation that launches the build. Separate tool calls can land in
  different scopes and report different limits. Inspect scope membership before
  attributing `memory.events` deltas to a command; shared-scope deltas do not
  prove exclusive package pressure; label one-second RSS/current-memory peaks as
  sampled lower bounds and keep descendant RSS separate from cgroup accounting.

## 0 — Orient (cheap; NEVER read giant ledgers in the main thread)
- **GitHub fleet runs:** obey the incoming workspace/publication contract. The `cloudflare-os/` tree is VENDORED (git subtree) — it checks out WITH the repo, so there is NO submodule to initialize. Run `node scripts/check-fork-workspace.mjs` before installing the vendored workspace's dependencies or consuming its source. The preflight checks that `cloudflare-os` is a committed `040000` tree (never a `160000` gitlink → explicit regression error) with `packages/router/package.json` present; it does not establish a clean tree. Install locked dependencies in BOTH pnpm workspaces before build gates (`pnpm install --frozen-lockfile` and `pnpm --dir cloudflare-os install --frozen-lockfile`) — the vendored tree is still its own nested workspace. The starter workspace includes only two of the vendored packages; its install alone cannot provide the frontend/configurator build dependencies. GitHub owns scheduling; do not arm session cron or the legacy watchdog. Commit locally and leave main publication to the outer runner when instructed.
- **★ BASH-CLASSIFIER WEDGE → write a `wedged-handoff` + END THE TURN (the watchdog auto-chains a fresh session; Brian 2026-10-06, hands-free since fire-247).** If Bash calls fail with **"claude-opus-4-8 is temporarily unavailable, so auto mode cannot determine the safety of Bash"**, the session's permission classifier is wedged — when FULLY wedged it NEVER recovers in-place (retries, cron ticks, allow-rules, bypassPermissions all fail; confirmed fire-2/3 + fire-204); when INTERMITTENT it's SLOW not dead (probe ONCE more — a second success means flaky, keep going carefully; fire-218). Either way `node`/`git`-mutation/deploy/verify may be dead, so a verified fire may be impossible. **You CANNOT self-`/clear` (it is a client command, not a tool) — the OUT-OF-SESSION `space.megabyte.loop-watchdog` is the only driver of the next session, so hand off to it and STOP.** The MOMENT a retry confirms the wedge: (1) `Write` the lease `.claude/run-the-loop/.fire-lease.json` directly (Write/Edit never need the classifier) with **`"phase": "wedged-handoff"`** + a deliberately stale heartbeat + a `note` saying "classifier wedge at orient, no work — RESUME-CHECK clean, run a normal new fire" (the DISTINCT no-work phase makes the watchdog relaunch on a SHORT ~10-min backoff instead of the ~30-min `released-handoff` one, so the loop retries ~3× faster through an intermittent outage); (2) tell the user in ONE line that the classifier is wedged → the watchdog will auto-relaunch within ~10 min (or they can `/clear` + re-run to unblock instantly); (3) **END THE TURN IMMEDIATELY — do NOT idle waiting out the timeout.** A fast exit frees the watchdog's single-flight lock sooner, so the next relaunch comes quicker. Do NOT spam Bash retries, "stand down and wait", or write long status reports each turn — that stalls the loop while burning turns. (Heartbeat/stale timestamps: the watchdog triggers on the `wedged-handoff` phase regardless of heartbeat value, and any timestamp >25 min old keeps the lease reclaimable — when you can't compute "now", a fixed old ISO like `2020-01-01T00:00:00.000Z` is fine.) **A wedge (or an `autocompact`-thrash / "Prompt is too long" saturation) MID-FIRE — ANY phase past orient, not just §0 — hands off the SAME way, IMMEDIATELY: do NOT wait for the 25-min stale window and do NOT push through a flaky classifier hoping it clears.** If git still works, commit the completed slice FIRST (→ a normal `released-handoff`); if even git is dead, `Write` a `wedged-handoff` whose `note` NAMES the uncommitted files so the next session SALVAGES them (RESUME-CHECK, never re-implement — per `commit-fire-bookkeeping-atomic-s11`). This is why a human should NEVER need to manually `/clear`: a mid-fire wedge that leaves the lease at `build`/`verify` (no handoff) idles the loop until the 25-min window — exactly what forced the 2026-10-08 manual `/clear` (fire-248 wedged at `verify` holding ~7 uncommitted files). Committing each coherent slice the MOMENT it lands keeps a wedge from stranding a multi-slice blob that jams the next rebase. See project memory `harness-classifier-outage-playbook` + `infinite-loop-rearm-watchdog-at-s11` + `manual-clear-is-a-recovery-gap`.
- **Claim the fire lease FIRST — fires are mutually exclusive.** Lease file: `.claude/run-the-loop/.fire-lease.json`. A LIVE lease (heartbeat < 20 min old) → COALESCE: end this tick immediately (the running fire is already advancing the same backlog). Absent or STALE (heartbeat > 20 min — the prior lead died) → claim by writing `{"fire":"fire-<n>-<slug>","runId":"…","phase":"orient","heartbeat":"<ISO now>"}`. Refresh `heartbeat` after each phase; CLOSE by HANDING OFF (phase `released-handoff` + stale heartbeat, NOT deleting) in §11 so the watchdog auto-chains the next fire — the loop is infinite + hands-free (see §11). If a ported `scripts/loop-fire-lock.mjs` exists, prefer it (claim/heartbeat/release; exit 3 = coalesce). **Write-tool fallback (harness Bash-classifier outage):** the `Write` tool IS a valid claim/heartbeat/handoff mechanism — write the lease JSON directly with a fresh ISO heartbeat (match the script's schema exactly); to hand off without `rm`, write a deliberately STALE heartbeat + phase `released-handoff` so the next tick reclaims instantly (on a classifier WEDGE at orient use phase `wedged-handoff` instead — see the ★ bullet above — so the watchdog retries on the short ~10-min backoff). Proven fire-2→fire-3 (2026-10-01). This is what stops a scheduler from stacking overlapping browser sessions + conflicting commits. **Auto-clear watchdog (Brian 2026-10-01: "automatically clear whenever needed"):** the launchd job `space.megabyte.loop-watchdog` (every 10 min, `scripts/loop-watchdog.sh`) watches the lease + `progress.md` and launches a FRESH headless `claude -p "run the loop"` whenever the loop needs a clean session — lease phase `released-handoff`, heartbeat >25 min stale (dead lead), or unshipped `progress.md` debt with no live fire. A live fresh-heartbeat lease is never preempted. Therefore: handing off per the recipe above IS requesting an auto-clear — no human restart needed; heartbeat honestly every phase so a healthy fire isn't double-driven.
- **Canonical home = `.claude/run-the-loop/`.** Read the small operator docs, in order:
  - **`CONSTITUTION.md` — Brian's governing constitution (the Autonomous Visual Product Organization, `/run-the-loop ∞`). SUPREME on conflict: CONSTITUTION > this command > global wrapper.** It governs disposition — visualization/navigation/delight over configuration, visual inspection IS implementation, three nested loops, ten-pass rule, golden paths as executable product design, anti-stagnation, START NOW. This command implements its mechanics for this estate; when they disagree, the constitution wins.
  - **`NORTH-STAR.md` — the Autonomous Business OS directive (Brian 2026-10-03): operate around GOALS/OPPORTUNITIES/OUTCOMES, not commands; propagate best-in-class product characteristics + compose shared PRIMITIVES (Goals/Opportunities/Agents/Tasks/Loops/Knowledge/Automations/Costs/Permissions/Provenance/…). Drain `BACKLOG.md § NORTH STAR` over many fires; run the 15-question PRODUCT-PROPAGATION AUDIT ~every few fires (a Product-Discovery role) + append findings to the backlog. UX stays calm/beautiful — machinery behind outcomes; never trade governance for autonomy.**
  - `README.md` — what the loop is + how to run one fire.
  - `OPERATING-PRINCIPLES.md` — invariants, gates, the 4 canonical answers, the category budget.
  - **`ULTIMATE-REQUIREMENTS.md`** (agent C authors) + **`PROJECTSITES-ABSORPTION.md`** (agent B authors) — the requirement inputs the loop MUST consult EVERY fire when choosing slices. Reference, never recreate; if absent, note it in the report and proceed from `BACKLOG.md`.
  - `BACKLOG.md` — the **frontier** (next unmet unit per workstream + acceptance). This is what you advance.
  - `ARCHITECTURE.md` — the two-surface estate shape + load-bearing decisions (the vendored-subtree boundary).
  - `LEDGER.md` — append-only fire log; the main thread does NOT read it wholesale (delegate any deep read to a fresh `Explore` agent, ≤150-line output cap).
  - **`.claude/modifier-matrix.json`** — the Beautify-10x tracker (orchestrator-owned): per-surface pass-count + vision score. Read it here; write it at §11.
- `git fetch origin main -q && git pull --rebase origin main` — a concurrent session may have progressed work; re-inspect the ACTUAL repo, never assume a prior attempt landed. `node scripts/check-fork-workspace.mjs` — confirm the vendored `cloudflare-os` subtree is intact (a committed `040000` tree with its router package), not a stray `160000` gitlink.
- **RESUME-CHECK (compaction-resumed / handoff-continuation fires):** equally, never assume a `released-handoff` DIDN'T already land — the watchdog may have executed it. BEFORE re-doing any handed-off `progress.md` work, `git log --oneline -8` + read the `LEDGER.md` tail + probe the live deploy for the expected commits/entries; if present, the handoff is DONE → pivot to independent RE-VERIFICATION + gap-hunting, NEVER re-execution (`loop-fire-lock claim` returning `reclaimed:true` means "free to run", NOT "already done" — completed work lives in commits + the LEDGER, not the lease). Only a genuine salvage case (partially done, lead died with uncommitted work) warrants continuing the build. Prevents duplicate fires (fire-26/27 vs resumed-fire-25, 2026-10-02 — see project memory `resumed-session-checks-already-done`). **Mechanical salvage-detector (run FIRST at orient):** `node scripts/check-fire-committed.mjs` — a non-clean WATCHED tree (dirty source, INCLUDING the vendored `cloudflare-os/` subtree, which GUARD 1 covers now that it's a normal tracked directory) with NO live fire means a prior lead stranded deployed-but-uncommitted work (the prod-ahead-of-git class) → SALVAGE it (confirm prod is live via the slice's verifier, then commit the stranded files) BEFORE any new slice; do NOT rebuild. **BRANCH on deploy-state GROUND TRUTH, not the lease `phase` label** (fire-244: the phase is set by the DYING fire — it flips to `verify`/`ship` the moment LOCAL vitest/tsc begins, BEFORE any commit/push/deploy, so `verify` does NOT prove prod is live; a dirty `cloudflare-os/` tree = uncommitted vendored edits = by-definition NOT deployed ⇒ a BUILD strand no matter what the phase string says — cross-check `check-deploy-state`): a CLEAN tree whose committed `cloudflare-os` tree OID matches `.last-deploy.json` establishes receipt agreement only; require live per-Worker source/version correlation before classifying it as already deployed or committing a stranded deployment record; a `build`/`orient` strand OR any dirty-`cloudflare-os/` tree means the work is BUILT but NOT shipped (uncommitted + UNpushed) → salvage = the FULL finish (verify → commit+push → **deploy** → prod-verify), NEVER a commit alone when prod is stale — and never a commit that strands HEAD AHEAD of what prod actually serves (the inverse stranding). (fire-206: fire-205 died phase=`build` with a complete `/metrics` DEPTH slice; committing without redeploying would have pointed HEAD at code prod wasn't running. fire-244: fire-243 died phase=`verify` with an UNcommitted+UNdeployed `surfaceAccent` slice — the `verify` label would have mis-branched it to commit-alone; the dirty vendored tree correctly forced the full-finish deploy.) This turns the fire-52/147/203/206 recurrence into a gate at orient instead of an eyeball probe (project memory `prod-ahead-of-git-salvage` + `fork-gitlink-stranding-push-every-fire`). **Then `node scripts/check-deploy-state.mjs`** — the git-only detector above reads CLEAN when a fire committed+pushed its slice but DIED before `pnpm deploy` (fire-220): this gate compares HEAD's committed `cloudflare-os` vendored-tree OID (`git rev-parse HEAD:cloudflare-os`) to the deploy ledger (`.claude/run-the-loop/.last-deploy.json`, written by `node scripts/record-deploy.mjs` run IMMEDIATELY after every successful `pnpm deploy`) and WARNs on receipt mismatch (advisory, exit 0; `--json` for machine reads). This comparison cannot establish deployment ordering or live source identity. A match also cannot prove wrapper/configuration identity or runtime health. Correlate per-Worker versions with source before deciding whether deployment is needed; never redeploy or rewrite a receipt merely to silence this warning.
- **Context budget:** the main thread holds conclusions only. Never ingest ledgers or subagent transcripts wholesale.
- **HARD STOP = LEAD saturation ONLY, never a single agent's transient failure** (per `OPERATING-PRINCIPLES.md` § Failure taxonomy vs HARD-STOP). Checkpoint to `progress.md` + fresh session ONLY when the ORCHESTRATOR hits "Prompt is too long" / autocompact thrashing on the LEAD / the main thread can't spawn. ONE agent dying on ECONNRESET or returning `subagent_tokens: 0` from a network drop is fan-out ATTRITION → salvage its commit (`git show <branch-tip>` before `git branch -D`), re-queue its slice in `BACKLOG.md`, and KEEP THE LOOP RUNNING. Read WHICH thing failed before checkpointing.

## The 4 canonical answers (BAKED IN — DO NOT re-ask)
These are settled. Never re-prompt Brian for them; they govern every fire.
1. **Priority journey = the estate path** — `apex WebGL homepage → /login 302 → Access gate (OTP/WARP) → OS shell → absorbed-feature surfaces`. Every fire keeps this path green + gorgeous + embarrassingly easy first; other work is secondary.
2. **Frontier with a VENDORED core** — megabyte.space absorbs projectsites.dev features aggressively, but the upstream `cloudflare-os` tree is VENDORED via git subtree. Enhancements land ONLY in starter-owned layers (router worker, `packages/home`, custom gatekeepers, `/admin` branding) or a carefully-rebased overlay via the §1.18 lane. A diff that hand-edits the vendored upstream code inside `cloudflare-os/` outside that lane = drift, revert it.
3. **Autonomy = FULL on reversible prod actions** — `pnpm deploy`, `pnpm --dir packages/home deploy`, starter-layer changes, flag rollouts are standing-authorized. Ship them the same fire when green; never hold as "committed but dark."
4. **Pause ONLY for destructive/irreversible** — Access app/policy deletion or weakening, secret rotation, zone/DNS mutations beyond the documented rulesets, unreviewed subtree pulls of the vendored `cloudflare-os` upstream, mass outreach, billing/pricing, one-way-door architecture. Everything else is yours to drive to done.

## 1 — Fan out ADAPTIVELY from the named-role catalog (default 3-6 roles + the 2 STANDING; full roster only when the backlog is wide) — in ONE message
**ADAPTIVE SHAPE (Brian, 2026-10-01):** the lead picks the **3-6 highest-leverage roles** for
THIS fire from the frontier + the §2 category budget (rotating starving categories), always
including the 2 STANDING roles (§1.16 Long-Trail, §1.17 Deep UI Explorer). Spawn the FULL
15-role roster only when the backlog is wide + genuinely independent. Evidence: two 6-agent
full fan-outs died at spawn/saturation; a lean lead-direct fire shipped 3 verified slices.
When spawns are impossible (harness outage), the lead executes the briefs DIRECTLY — the
briefs are the work contract either way.
Spawn the chosen roles together in ONE message — fresh, worktree-isolated (mutating) or read-only
(research) — on disjoint subtrees (`packages/home`, starter router/gatekeeper workers, `scripts/`,
docs; NEVER hand-edit the vendored upstream code inside the `cloudflare-os/` subtree). Keep ≥1 coding role active whenever ready
work exists. **≤6 concurrent mutating agents** (read-only sweeps are free + uncapped; run >6 units
as sequential waves of ≤6). Each role maps to the best-fit specialist — NEVER a bare
`general-purpose` when a named specialist fits. Emit the assignment table + rejected-agent note
BEFORE spawning; run the Agent Diversity Review gate before DONE.

**The canonical roles:** roles 1-15 rotate under the §2 category budget; roles 16-17 are STANDING (every cycle); role 18 runs every-2-fires.
1. **Absorption Delivery** — take a READY frontier slice (absorption first, from `PROJECTSITES-ABSORPTION.md` × `BACKLOG.md`); ONE coherent slice end-to-end (starter-layer code + default-OFF flag + tests + docs + beautify pass), landed in starter-owned layers ONLY. Specialist: `general-purpose`/`migration-agent`/domain builder.
2. **Product Discovery** — reconcile `ULTIMATE-REQUIREMENTS.md` + `PROJECTSITES-ABSORPTION.md` + estate-path coverage; propose platform/journey/surface/state improvements; GENERATE next-wave `BACKLOG.md` items. Specialist: `architect`/`content-writer`.
3. **Unit/Integration Testing** — TDD units + integration for shipped + at-risk code; close coverage gaps. Specialist: `test-writer`.
4. **Golden-Path E2E** — the LONG-journey engine (§6): 30-50+ action journeys against PROD (apex real-browser + OS via service token), build-diagnose-fix-continue. Specialist: `test-writer`/`deploy-verifier`.
5. **UX/Visual — the Beautify-10x owner** — screenshot every created/visited surface @ 6bp, AI-vision score, advance the LOWEST-scored surface this fire, write `.claude/modifier-matrix.json` rows (§7), `embarrassingly-easy-to-use` gate. Specialist: `visual-qa`.
6. **Architecture** — overlay-boundary sweep (any unreviewed hand-edit of the vendored `cloudflare-os/` upstream = drift), starter-layer coherence, orphan sweep, one-way-door ADRs (the custom-domain-detach class). Specialist: `architect`.
7. **Repository Compression** — dead-weight in code: consolidate dupes, thin fat modules, shrink bundles (Three.js chunk-split). Specialist: `code-simplifier`.
8. **Documentation** — keep `CLAUDE.md` + `docs/` + the canonical home truthful to shipped reality; ADRs for decisions. Specialist: `content-writer`.
9. **Doc Compression** — compress verbose docs losslessly; retire stale/duplicate docs into the canonical home. Specialist: `content-writer`.
10. **Dead-Code/Hygiene** — knip/ts-prune + unused deps + `console.log` + resolvable TODOs; verify-then-remove. Specialist: `dead-code-remover`/`code-simplifier`.
11. **Performance** — CWV on the WebGL apex (LCP ≤2.0s with lazy WebGL init, INP ≤100ms, CLS ≤0.05), OS shell responsiveness, bundle budgets, Worker CPU ≤50ms p99. Specialist: `performance-profiler`.
12. **Security** — Access posture (app/policies/IdP/WARP), service-token hygiene, CSP L3 + Trusted Types on the homepage, secrets, supply chain (vendored-subtree provenance), SSRF. Auth walls NEVER on `/`. Specialist: `security-reviewer` (Opus-pinned).
13. **Accessibility** — axe 0 @ 6bp + the manual WCAG 2.2 AA criteria; `prefers-reduced-motion` gates ALL WebGL/motion with a gorgeous static fallback. Specialist: `accessibility-auditor`.
14. **Technology Scout** — verify stack currency + surface higher-leverage CF-native primitives (Workers AI models, AI Gateway features, Browser Rendering, Vectorize, Workflows, Queues, DO) AND frontier browser APIs (WebGPU, Web Audio, WebRTC, View Transitions, scroll-driven) for the playground; file adoption slices behind flags. **Carries the Cloudflare Release Scout duty (~every 4 fires):** official CF developer-platform + product RSS + deprecations → dedupe by GUID into `.claude/run-the-loop/CF-RELEASES.md` → drive every relevant release to pilot / backlog / watch / reject-with-reason; urgent deprecations come forward immediately; feed outages never block core verification. Specialist: `dependency-auditor`/`Explore`.
15. **Loop Improvement** — deliver the mandatory ≥1 improvement to how future loops run (§8): sharpen this command, the canonical docs, a gate/script, or a role brief. Specialist: `general-purpose`/`meta-orchestrator`.
16. **Long-Trail TDD case-owner (STANDING — runs EVERY cycle)** — owns ONE checkpointed long browser case per the `long-trail-tdd` skill (60-100 actions, 6+ surfaces, RED-before-fix, screenshot+AI-vision every view, durable checkpoint/resume). Works code+tests+live-browser TOGETHER in an ISOLATED worktree. **PRIORITIZES finishing a checkpointed case before rotating coverage** — never starts a new case while one is `in-progress`. Distinct from role 4 (which VARIES journeys each fire); role 16 GRINDS ONE case to completion across fires via checkpoint. Real email/SMS is fail-closed: no journey sends to a real recipient unless an operator-owned local allowlist file explicitly lists it (absent allowlist = hard deny; never a discovered/business address). Specialist: `test-writer`/`deploy-verifier`.
    - **No-overlap lease (mandatory).** Scheduled fires can run back-to-back, so two case-owner copies can be live at once. Serialize via a LEASE on the case ID + resource prefix in the case's checkpoint file: a LIVE lease (`in-progress by <otherRunId>`, heartbeat within ~20 min) → this copy picks a DIFFERENT case, never touches the leased case's files/resources; absent/STALE → reclaim. Claim = write `{caseId, status:"in-progress", runId, resourcePrefix:"ltt-<caseId>-", heartbeat}`; refresh each meaningful step; mark `done` on completion. The UX/Visual role SUPPORTS the active case-owner (feeds findings, makes NO competing edits).
17. **Deep UI Explorer / Visual Intelligence (STANDING — runs EVERY cycle)** — the real-browser agent that models BOTH surfaces as a GRAPH OF STATES + TRANSITIONS (route · auth context · panel · tab · nested subview · open menu · overlay — never URLs alone) and gives every meaningful action a settled screenshot + a real vision verdict. Specialist: `visual-qa`/`test-writer`.
    - **Ownership boundary:** owns `e2e/deep-ui-explorer/` (explorer.mjs · vision-review.mjs · coverage-ledger.json) + run manifests. **READ-ONLY on product code during discovery** — hands a precise, reproducible state path (breadcrumb + state key + screenshots + findings) to Absorption Delivery / UX / a11y roles, who fix in the same fire when feasible (RED → fix → GREEN → replay the exact breadcrumb → re-capture). It never deploys.
    - **Honest provider contract:** Cloudflare Browser Rendering via CDP is the preferred provider (run manifest records provider + session id); Browserbase/local Chromium = FALLBACK; a missing credential / failed Access handshake / OTP-interactive step = BLOCKED with the exact prerequisite — none of these ever count as passed coverage.
    - **Auth contract:** apex is PUBLIC — full real-browser, homepage-start, click-navigation. The OS is Access-gated — browser context carries the `megabyte-os-e2e` service-token headers (`CF-Access-Client-Id` + `CF-Access-Client-Secret` via Playwright `extraHTTPHeaders`; secret from `get-secret`, never hardcoded); assert the OS SHELL rendered (not an Access login page) before counting any OS state. Secrets/token-shaped strings are scrubbed from any context sent to a vision provider.
    - **Capture contract:** one settled screenshot after EACH meaningful action; each state records stable key, prev-state id, breadcrumb, console errors, failed requests, visible-text sample. The coverage ledger (discovered/visited/blocked/skipped-with-reason) is the resumable cursor — rotate underexplored branches each fire.
    - **Vision contract:** EVERY screenshot goes through a real vision model via AI Gateway `megabyte-os` (Workers AI, keyless) with compact grounded context; findings schema-validated across aesthetics · structure · function · a11y/perf · absorption-placement · architecture-HYPOTHESIS. Scores feed `.claude/modifier-matrix.json` (§7). Provider+model+tokens+cost recorded per image; reviewer failures recorded honestly; a clean screen with zero findings is a VALID result — never manufacture a defect.
18. **Upstream Sync (scheduled lane — every-2-fires)** — owns the vendored `cloudflare-os` subtree + the starter overlay. Reviews upstream commits/tags/release notes + deprecations; drives each relevant change to an explicit decision (pilot / backlog / watch / reject-with-reason); pulls ONLY from a REVIEWED upstream ref (`git subtree pull --prefix=cloudflare-os <url> <ref>`, per `docs/cloudflare-os-vendoring.md`), resolves conflicts vs the megabyte patches + re-applies starter-owned patches, then `pnpm check` → `pnpm deploy` → `verify-prod.mjs` all-green IN THE SAME FIRE. Never a blind pull; never hand-edits the vendored upstream code in-tree (upstream-needed changes → overlay patch or upstream PR). Records the subtree pull (old `cloudflare-os` tree OID → new + proof) in `LEDGER.md`. Specialist: `dependency-auditor` + `architect`.

**Dynamic role creation** — when a fire surfaces a concern no canonical role owns (a new integration,
a recurring incident class, an absorption campaign), MINT a purpose-built role that fire: name it,
give it scope + a specialist + acceptance, record it in `LEDGER.md`. If it recurs, promote it into
this roster via the Loop Improvement role. Roles serve the work — the list is a floor, not a ceiling.

Each brief is self-contained, 150–300 words: its slice · the ONE canonical doc path to read
(`BACKLOG.md` frontier + at most one section) · reuse-not-reimplement pointers · verify gates ·
"commit ONLY your paths, NEVER `git add -A`, never hand-edit the vendored `cloudflare-os/` upstream, rebase if push
rejected" · "tick your `BACKLOG.md` line + append `LEDGER.md`". Write the primary deliverable FIRST.
Briefs stay tiny with near-zero exploratory reads — an agent told to "go read the app" dies at
`subagent_tokens: 0`.

## 2 — Category budget (prevent starvation, NOT rigid quotas)
Across a fire's spawned roles (and across recent fires), keep the mix roughly within these bands.
A fire may deviate for a genuine reason, but the loop over ~3-5 fires should trend into the bands.
Rotate roles fire-to-fire so nothing rots.
- **Absorption / product / bugs** — 30-40% (Absorption Delivery + estate-path bug slices lead every fire).
- **Testing / golden paths** — 15-25% (Unit/Integration + the LONG golden-path engine).
- **UX / Beautify-10x / a11y** — 10-20% (Visual QA + Accessibility — the playground's signature).
- **Architecture / overlay integrity** — 10-15% (boundary, drift, ADRs, orphans).
- **Cleanup** — 5-10% (Repository Compression + Dead-Code/Hygiene).
- **Docs** — 5-10% (Documentation + Doc Compression).
- **Discovery** — 5-10% (Product Discovery + Technology Scout — the backlog replenishers).
- **Loop-improvement** — 5% (the standing ≥1 improvement, §8).

**STARVATION TRIGGER (hard — Brian's core mission beats easy wins):** a category that has shipped ZERO
slices for ≥6 consecutive fires becomes the MANDATORY lead of the NEXT fire — the lead opens that fire with
a ready slice from it, FIRST decomposing a daunting backlog item into a small shippable one (per
`split-work-into-ledger`) before any easier infra/beautify win. **Standing example: Absorption (WS-2) starved
fires 52-69 (all auth/apex/model/beautify) because WS-2 was one vague "pick the first slice" item nobody could
grab — the fix (fire-70) was to DECOMPOSE it into a small ready slice AND add this trigger.** If a category has
merely UNDER-shipped (not zero) across the last few fires, the lead over-weights it THIS fire until the mix
rebalances.

## 3 — Per-role discipline (inside each agent)
- **TDD:** failing test FIRST → implement → green. Bug fix = failing regression first.
- **Reuse, don't reimplement** — the starter's router patterns, `packages/home` components, the `verify-prod.mjs` harness, custom gatekeepers, existing flag machinery.
- **Flags:** every absorbed/new capability behind a default-OFF flag; server 404 when off; UI null.
- **The vendored-subtree boundary:** starter-owned layers ONLY; never hand-edit the vendored upstream code inside `cloudflare-os/`; land upstream changes only via a reviewed `git subtree pull` in lane §1.18.
- **Config:** edit `deployment.jsonc` ONLY — `wrangler.prod.jsonc` files are generated + gitignored; keep `assets.run_worker_first` (`/login`, `/login/`, `/health`) intact.
- **Invariants:** honor `OPERATING-PRINCIPLES.md` — public front door, Zod at boundaries, RFC7807, durable D1/DO/R2 state, scale-to-zero, never force-push `main`.

## 4 — Convergence phase (AFTER fan-out — normalize before review)
Once the fan-out slices land in the main thread, run ONE convergence agent (or the main thread
itself when lean) to make the merged whole coherent:
- Normalize patterns across the merged slices (shared contracts, naming, error envelopes, brand tokens) so parallel work doesn't drift apart.
- Run the fast gate suite across the union of changes: `pnpm check` (validates `deployment.jsonc` + dry-runs every OS Worker) + the `packages/home` build + touched tests; fix conflicts + lint/type drift in-thread.
- **Update `LEDGER.md`** — one line per advanced slice with the commit SHA + prod proof; tick each advanced `BACKLOG.md` frontier line; update `.claude/modifier-matrix.json` rows for every visited surface.
- Fold every role's newly-found, DEDUPLICATED items into `BACKLOG.md` so the NEXT fire has ready work.

## 5 — Adversarial-review phase (hunt regressions the fan-out introduced)
After convergence, spawn ONE adversarial reviewer whose ONLY job is to try to BREAK the merged
result — the assumption is that parallel slices introduced a regression:
- Re-run the estate path end-to-end: apex renders (WebGL hero, 0 console errors) → `/login` 302 with BROWSER headers → Access gate intact → OS shell via service token → absorbed surfaces live.
- Diff-review for: an unreviewed hand-edit of the vendored `cloudflare-os/` upstream code (revert unless lane §1.18 shipped it via subtree pull), a `run_worker_first` entry dropped, an Access policy weakened, a flag left on, contract drift between slices, a swallowed error, a lying-empty absorbed surface (reconcile display-vs-store), a fix inert behind a false precondition, **a widened governance auto-approve allowlist** (`AUTO_APPROVE_KINDS` in `approvalStore.ts` grown beyond the reviewed `{deploy}` set, or the deny-by-default policy inverted — any widening of what skips the human HITL gate is a SECURITY decision requiring a recorded note + Opus-pinned review, never a silent diff; locked by `approvalStore.test.ts`).
- Any regression found → fix-forward in the main thread or ONE targeted agent (never re-fan-out for repair). Re-verify before shipping.
- The reviewer is Opus-pinned when the merged change touches auth/Access/security.

## 6 — ⭐ Golden-Path Engine: LONG build-diagnose-fix journeys
The Golden-Path E2E role does NOT write short happy paths. It generates **LONG journeys of 30-50+
UI actions** — proceeding deep into a flow, hitting an error mid-journey (~click 30-50), diagnosing
+ fixing it via TDD, then CONTINUING the journey to completion. This is the loop's primary way of
finding + fixing real defects.

**Role 4 VARIES the journey each fire; role 16 GRINDS ONE checkpointed case to completion.** Both
follow the `long-trail-tdd` skill contract when running long stateful cases.

**The engine's per-journey contract:**
- **Start at `https://megabyte.space`**, navigate by UI actions ONLY (clicks/keyboard/real forms) — never `page.goto()` after the initial load. Real UI + real backend, NEVER mocks. OS legs authenticate via the service-token browser context (§1.17 auth contract).
- **Go LONG (30-50+ actions):** assert visible content + console-error-free + axe-clean at each meaningful step; screenshot every step to `e2e/screenshots/{journey}/{step}.png`. A black WebGL canvas with 0 console errors is a lying-pass — vision-check it.
- **Hit an error mid-journey (~click 30-50):** a naturally-surfacing defect OR a deliberately deep/edge interaction that exposes one. PAUSE the journey and switch to TDD repair.
- **Diagnose + fix via TDD:** reproduce → failing test → fix the root cause (never suppress) → green → verify visually → keep coverage for the class.
- **CONTINUE the journey to completion** after the fix — prove the whole path end-to-end.
- **Vary journeys each cycle** — rotate slices of routes/controls/surfaces (apex sections, /login funnel, OS shell, Workshop, absorbed tables/automation/dashboards). Record which journey ran in `LEDGER.md`.

**≥2 example long journeys (rotate + adapt — seeds, not the only two):**

- **Journey A — "Visitor → operator through the front door" (estate path, ~35-45 actions):**
  apex homepage → WebGL hero settles (canvas present, framed, no console errors) → scroll every
  section (View Transitions / scroll-driven asserts) → keyboard-nav the header → click Log in →
  browser-header 302 funnel → Access (service-token context) → OS shell renders → open Workshop →
  browse an absorbed surface (tables/grid) → create + edit + persist a record → hard-refresh →
  persistence assert → **error surfaces (~click 32, e.g. an absorbed D1 read hitting a missing
  binding, or a `run_worker_first` regression swallowing a route)** → failing spec → root-cause fix
  → green → screenshot the fixed state → continue → matrix-score visited surfaces → `verify-prod.mjs` all-green.

- **Journey B — "Absorption depth + density" (~30-40 actions):**
  OS shell (service token) → absorbed Notion-like table → add columns + rows → switch to chart view
  → wire an Airtable-level automation (D1/DO trigger) → fire it → assert the DURABLE effect against
  D1/DO ground truth (display-vs-store, catch a lying-empty) → dashboard density pass
  (Coinbase-Pro-density without clutter) → View Transitions between panels → **error surfaces
  (~click 34, e.g. an automation writing the wrong table, or a chart reading a stale source)** →
  reproduce → failing test → fix → green → visual verify → continue to completion.

## 7 — ⭐ Beautify-10x doctrine (every created/visited surface, tracked)
- Every surface a fire CREATES or VISITS gets an iterative **"more gorgeous + more beautiful"**
  pass — cinematic motion, brand-locked black `#060610` + cyan `#00E5FF`, WebGL/scroll-driven where
  it serves, refined fluid type, glass+grain — never "functional but plain".
- **Tracking: `.claude/modifier-matrix.json`** (orchestrator-owned; the loop READS it at §0 +
  WRITES it at §11). Per surface: `{"passes": n, "score": 0-10, "lastFire": "fire-n", "notes": "…"}`.
  Score = the AI-vision verdict (role 17 / role 5).
- The bar ratchets: a surface below **9/10** stays hot — UX/Visual targets the LOWEST-scored
  visited surface each fire. 10 lifetime passes is the ambition ("10x"), not a cap — nothing is
  ever "done being beautiful".
- Absorption placement discipline: an absorbed feature counts as absorbed only when minimal +
  perfectly-placed + visually inspected (screenshot + vision verdict ≥8/10, target 9+).
- A fire that visits a surface without updating its matrix row under-delivered.

## 8 — Loop self-improvement mandate (≥1 EVERY cycle)
Every fire MUST leave the loop measurably better at running future fires — non-negotiable, owned by
the Loop Improvement role (any role may contribute). Pick at least ONE:
- Sharpen THIS command (a clearer phase, a fixed gap a re-prompt revealed, a better role brief).
- Improve a canonical doc (`OPERATING-PRINCIPLES`, `BACKLOG` hygiene, `ARCHITECTURE`, `README`).
- Harden a gate/script (a new drift/orphan/reconcile check, a faster verify, the fire-lock script port, a golden-path helper).
- Retire a recurring shortcoming: capture it durably + add the rule/gate that prevents it (a re-prompt on the same surface is a prediction miss; capture it THE SAME FIRE).
- Promote a proven dynamic role into the §1 roster, or rebalance the §2 budget from observed starvation.
A fire that ships zero loop-improvement under-delivered — surface why and do it next fire first.

## 9 — Verify (green BEFORE commit; no claim without fresh output)
- OS estate: `pnpm check` — validates `deployment.jsonc` + dry-runs every OS Worker (config drift caught before deploy).
- Homepage (`packages/home`): typecheck + build (its `deploy` builds first — a red build never ships); Vitest/Playwright where touched.
- Never edit generated `wrangler.prod.jsonc` (gitignored) — `deployment.jsonc` is the single config source.
- Claim ONLY what you ran THIS fire — paste the command output; a prior run or "looks correct" is not evidence.
- **Topology/auth flip ⇒ sweep EVERY verifier in the SAME fire.** When a flip INVERTS an assertion (e.g. the BA-5 Access relax: `anonymous os → cloudflareaccess.com` becomes `anonymous os → megabyte.space/signin`), `grep -l cloudflareaccess scripts/verify-*.mjs` AND re-run the long journeys (`verify-apex-journey`, long-trail cases) — rewrite EVERY stale assertion the same fire. A backlog item's named-file list ("rewrite verify-prod + verify-os") is a FLOOR, not the complete set: fire-57 flipped the fork gate but left verify-prod #3 AND verify-apex-journey's funnel asserting the pre-relax `cloudflareaccess.com` — two false-REDs fire-58 salvaged. The adversarial-review phase (§5, re-run the estate path end-to-end) is what catches the verifiers the named list misses — NEVER skip it after a flip.

## 10 — Ship (prod pre-authorized per canonical answer #3)
- Commit each slice to **`main`** (conventional commit) + push (rebase if rejected). Main-only; delete each worktree + branch the moment its work lands (cleanup is NOT automatic). Never `git add -A`; never commit a `cloudflare-os` pointer move outside lane §1.18.
- Wrangler auth (the scoped token LACKS Workers scopes — code 10000): `unset CLOUDFLARE_API_TOKEN; export CLOUDFLARE_API_KEY=$(get-secret CLOUDFLARE_API_KEY) CLOUDFLARE_EMAIL=blzalewski@gmail.com CLOUDFLARE_ACCOUNT_ID=84fa0d1b16ff8086dd958c468ce7fd59`.
- Deploy the changed surface: OS → `pnpm deploy` (root; builds + deploys the six OS Workers) · homepage → `pnpm --dir packages/home deploy`. ONE deploy stream — agents never deploy independently.
- **Prod-verify (REQUIRED):** `node scripts/verify-prod.mjs` (**all-green**) + Playwright real-browser on `https://megabyte.space` (0 console errors, H1 + settled WebGL hero, `/login` 302 with BROWSER Accept headers) + service-token fetch of `https://os.megabyte.space` (`CF_ACCESS_CLIENT_ID`/`CF_ACCESS_CLIENT_SECRET` → 200 OS shell, NOT an Access login page). Reconcile data surfaces display-vs-store, never render-alone.

## 11 — Reconcile + report
- Tick each advanced frontier line in `BACKLOG.md` + append `LEDGER.md` with the commit SHA + prod proof + journey + beautify deltas. Move a workstream to § Done only when Acceptance is fully met.
- **Write `.claude/modifier-matrix.json`** — every surface created/visited this fire gets its pass-count incremented + a fresh vision score.
- **Replenish the backlog:** append the DEDUPLICATED next-wave items (Product Discovery + Technology Scout + Golden-Path findings + the adversarial reviewer's fresh defects) to `BACKLOG.md`. Zero-append = a discovery role under-scanned — rotate its area next fire.
- **Commit the §11 bookkeeping ATOMICALLY** — after the matrix/backlog writes above, run `node scripts/commit-fire-bookkeeping.mjs --fire fire-<n> --note "<what shipped>"`. It stages + commits the canonical bookkeeping paths (LEDGER · modifier-matrix · .last-deploy · BACKLOG) in ONE commit and REFUSES (exit 2) unless `LEDGER.md` already carries a `## fire-<n>` entry — so a fire can never tick the backlog/matrix without a durable record (the fires 230→234 loop-tail strand class). The slice's CODE is a separate `feat` commit made earlier; this collapses only the trailing bookkeeping into one hard-to-interrupt step. (fire-235.) **PREFER the single-call `--ledger-file` form (fire-237): write the fire's LEDGER entry to a scratch file (`/tmp/fire-<n>-entry.md`, starting with a `## fire-<n> — …` heading) and run `… --fire fire-<n> --ledger-file /tmp/fire-<n>-entry.md` — it appends the entry to `LEDGER.md` AND commits in the SAME invocation, so reaching that one Bash call completes the record. This removes the gap fires 230→236 ALL died in: a slow LEDGER Edit landed but the separate commit never ran. Idempotent (a re-run never double-appends); refuses a file that doesn't name the fire.**
- **Confirm the ≥1 loop-improvement landed** (§8) and name it in the report.
- Report: Changes · Next unmet unit per workstream · which golden journey ran + what it fixed · the Deep UI Explorer's provider/session + states visited/deferred + vision count/cost · beautify matrix deltas · upstream subtree status · external blockers · Recs (only genuine >2h / design-call / destructive-decision items — ship everything else inline).
- **Verify the cadence cron is armed** — `CronList` must show the every-15-min durable "run the loop" job; missing or inside ~24h of its 7-day auto-expiry → re-arm via `CronCreate` (`*/15 * * * *`, durable, prompt "run the loop") and record the new job id in `LEDGER.md`. Know the mechanics: durable cron ticks fire INTO the running REPL while idle (same session — same harness state); a fresh session only picks the job up on next LAUNCH. A wedged session therefore can't be rescued by its own cron — that needs a restart or another session.
- **Verify the WATCHDOG is armed** — `launchctl print gui/$(id -u)/space.megabyte.loop-watchdog` must succeed (the launchd agent is loaded); if it errors (not loaded) re-arm with `launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/space.megabyte.loop-watchdog.plist` and note it in `LEDGER.md`. The watchdog is the SOLE out-of-session driver of the next fire — an UNARMED watchdog means every handoff (released- OR wedged-) silently dies and a human must manually `/clear` to restart the loop (the recovery gap this closes; project memory `manual-clear-is-a-recovery-gap`). It only runs ~seconds every 10 min, so absence from `ps` is NORMAL — trust `launchctl print`, not a process grep.
- **Assert the fire committed its work** — `node scripts/check-fire-committed.mjs` must be CLEAN (no dirty tracked source under packages/ · scripts/ · deployment.jsonc · the canonical home) BEFORE releasing the lease. A dirty tree means the fire ticked work DONE but left it uncommitted + credited a phantom SHA (the fire-52 salvage class, 2026-10-03). Commit or revert, then release.
- **Close the fire LAST by HANDING OFF, not deleting — this is what makes the loop INFINITE + hands-free (Brian 2026-10-06).** On a clean completion run `node scripts/loop-fire-lock.mjs handoff --run-id <id> --note "<what shipped + queued next-fire priorities>"` (or, Write-tool fallback during a Bash outage, write `.fire-lease.json` directly with `phase: "released-handoff"` + a deliberately STALE heartbeat + the note). (A productive fire's clean close is `released-handoff` — the watchdog relaunches on the normal ~30-min backoff. The OTHER handoff is `wedged-handoff` [`handoff --wedged`], written ONLY by a §0 classifier-wedge bail that did no work, which the watchdog retries on a SHORT ~10-min backoff so an intermittent outage recovers ~3× faster — see §0's ★ bullet.) This writes a `released-handoff` lease instead of deleting it, so `space.megabyte.loop-watchdog` (every 10 min) relaunches a FRESH `claude -p "run the loop"` within ~10 min — the next fire reclaims instantly (stale → free) and runs, chaining forever, each fire in a fresh session (which also sidesteps context saturation). **DELETING the lease on a clean completion leaves NO signal → the watchdog's handoff/debt paths never fire → the loop IDLES until a human re-runs it.** The model CANNOT self-`/clear` (a client command, not a tool), so this out-of-session watchdog hop is the ONLY driver of the next fire — the handoff is mandatory, not optional. (A genuine coalesce/duplicate-fire still ends WITHOUT writing a handoff — only a fire that actually ran to completion re-arms. The watchdog's lock/backoff prevents stacking.) See project memory `infinite-loop-rearm-watchdog-at-s11`.

## Discipline (non-negotiable)
- One coherent slice per role per fire; fan out for independence; the main thread orchestrates + converges + reviews + **deploys once** + verifies — agents never deploy independently.
- **Delegate-when-saturated:** if the main thread is context-heavy, fresh agents do the heavy pass while the main thread stays lean. **HARD STOP + fresh session is a LEAD-saturation trigger ONLY** — never for a single worker's transient failure. Worker attrition ≠ lead saturation: salvage (`git show <branch-tip>` before deleting the branch) + re-queue + keep the loop running (`OPERATING-PRINCIPLES.md` § Failure taxonomy vs HARD-STOP).
- Merge to `main` every round; delete every worktree AND branch the round its work lands.
- Destructive/irreversible actions (canonical answer #4) → ship the decision-independent slice, never auto-execute the destructive action.
- **Delicate PROD-MUTATING work is a DEDICATED-SESSION task, never a loop-tail rush.** A slice that mutates the working prod core — AI-inference routing / gateway-auth / billing / an auth-policy flip / a schema migration — gets GROUNDED MAXIMALLY (prove the mechanism cheaply, map the exact seams + risks) + written as an EXECUTION SPEC in `BACKLOG.md`, then a clean decision-independent slice ships THIS fire; the delicate change runs in a focused session with a before/after verification designed up front. Rushing it at a loop tail (where context is already spent) risks a prod regression on a feature that currently WORKS. (fire-74: WS-12 DeepSeek — spec'd, not rushed.) This is NOT deferral-avoidance — the grounding + spec IS the progress; the clean slice keeps the fire productive.
- A workstream is DONE only when Acceptance passes + `LEDGER.md` records it + no dead refs remain.
