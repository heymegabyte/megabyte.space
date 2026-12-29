# MIGRATION — relaunch megabyte.space on a fresh official Cloudflare OS

**Governing brief:** `docs/decisions/0002-fresh-cloudflare-os-relaunch.md` (ADR 0002, ACCEPTED 2026-10-09).
**Authoritative execution procedure:** `.agents/skills/cloudflare-os-operator/SKILL.md` (operator skill — the ADR cites it as authoritative; its approval gates govern HOW).
**Status:** Phase 1 CLOSED (audit + git safety net done). Phases 2–5 PENDING a single batched go-ahead (first prod mutation is approval-gated per the operator skill + ADR mutation summary).
**Update (2026-12-23):** the `cloudflare-os` **submodule** mechanism referenced in the plan below — and in the appended per-fire verification log — was consolidated into a git **subtree** (megabyte.space is the single source of truth; the standalone fork repo is retired). The submodule / gitlink / `.gitmodules` references below are PRESERVED as the accurate plan-of-record + historical fire-log — do not rewrite them. For the CURRENT vendoring mechanism and the `git subtree pull` upgrade flow, see `docs/cloudflare-os-vendoring.md`; the subtree-aware fleet doctrine lives in `.claude/commands/run-the-loop.md`.

This is a **deployment / migration / stabilization** project — NOT feature development. No scope expansion, no absorption, no new OS-on-OS. Implement only fixes that improve security/reliability/perf/maintainability/a11y/UX **without changing the native OS product**.

---

## 1. Verified current state (fire-300, 2026-10-09T21:50Z, read-only)

- **Apex `https://megabyte.space`** → HTTP 200, `<title>Sign in · Megabyte OS</title>`. The CURRENT customized app is live: router-inlined Better-Auth force-login gate (BA-5 — no Cloudflare Access in the human path). `server: cloudflare`.
- **`demo.megabyte.space`** → NXDOMAIN (does not resolve). Not created yet.
- **Git safety net (ADR git-strategy steps 1–2) — DONE:**
  - Outer-repo tag `pre-fresh-os-relaunch-20261009` ✅
  - Branch `legacy/megabyte-space-v1` ✅ (local + `origin`)
  - Submodule `cloudflare-os` pinned at the **fork** `heymegabyte/cloudflare-os@megabyte-os` `80b7209e` (tag `pre-fresh-os-relaunch-20261009`).
- **Salvage gate** `scripts/check-fire-committed.mjs` → CLEAN (no stranded deployed-but-uncommitted work).
- **Wrangler auth:** scoped `CLOUDFLARE_API_TOKEN` lacks Workers scopes (code 10000) → global-key fallback: `unset CLOUDFLARE_API_TOKEN; export CLOUDFLARE_API_KEY=$(get-secret CLOUDFLARE_API_KEY) CLOUDFLARE_EMAIL=blzalewski@gmail.com CLOUDFLARE_ACCOUNT_ID=84fa0d1b16ff8086dd958c468ce7fd59`. `scripts/deploy-authed.mjs` injects this.

## 2. Resource / state-identity inventory (from `deployment.jsonc` + CLAUDE.md; re-verify live at execution)

**Account:** `84fa0d1b16ff8086dd958c468ce7fd59`. **AI Gateway:** `megabyte-space` (keyless Workers AI; `providers: ["cloudflare"]`).

**LEGACY workers — KEEP names (renaming strands DO/D1/KV/R2 state per operator skill §5):**

| Worker | Role | State owned |
|---|---|---|
| `megabyte-os` | Router — owns the apex `customDomain: megabyte.space` | none (routing only) |
| `megabyte-os-backend` | Workshop | **DO identity for ALL Workshop DOs** (workspaces/gadgets) |
| `megabyte-os-context` | Context Gatekeeper | Context collection DOs + KV |
| `megabyte-os-scheduler` | Scheduler Gatekeeper | schedule DOs |
| `megabyte-os-custom` | Custom Gatekeeper | — |
| `megabyte-os-errors` | Error Reporter | — |
| `megabyte-auth` | isolated Better-Auth rail (force-login) | D1 `718b44ef-a33a-4aba-8300-8b70a21dbfd1` |

**Config oddity (do not touch casually — `context.sharingDomain` is an approval-gated boundary):** `deployment.jsonc` `context.sharingDomain = "https://os.megabyte.space"` — a literal pointing at the RETIRED `os.` host. It is pinned (not `null`), so it does NOT auto-follow a hostname move. Leave as-is on the legacy branch; the fresh OS gets its own boundary.

**FRESH OS workers — NEW names (fresh auto-provisioned DO/KV/R2; zero collision with legacy state).** Proposed default (confirm in §6): `mbspace-os` / `-backend` / `-context` / `-scheduler` / `-custom` / `-errors`. Fresh OS auth = **Cloudflare Access** (ADR-preferred; the clean official product has NO `megabyte-auth` worker + NO router-inlined login).

**Only shared contention point = the custom domain `megabyte.space` + its DNS.** Everything else is isolated by distinct worker names. This is why the cutover (Phase 4) is the one approval-gated, briefly-contended step.

## 3. Target topology (ADR)

| | Production (apex) | Legacy demo |
|---|---|---|
| Host | `megabyte.space` | `demo.megabyte.space` |
| App | FRESH official Cloudflare OS, upstream pin, minimal branding | CURRENT customized app, unchanged |
| Submodule | `cloudflare-os` @ reviewed **official upstream** | fork `megabyte-os` (as-is) |
| Workers | NEW identities (`mbspace-os*`), fresh state | CURRENT workers, state preserved |
| Auth | Cloudflare Access | Access-protected (not public) |

**State-identity rule:** never let production use legacy state or vice-versa. Current workers keep names+state; fresh OS gets new names+resources.

## 4. Sequencing — zero-downtime refinement of the ADR phases

> **Improvement over ADR Phase 2 as literally written.** The ADR says "move the current workers' custom domain apex→demo." Per the CLAUDE.md gotcha, changing `customDomain` in `deployment.jsonc` + `pnpm deploy` **detaches the apex**, so a literal read dark-outs `megabyte.space` from Phase 2 until Phase 4. Instead we ADD demo as a second custom domain out-of-band and keep the apex attached until the cutover — apex downtime shrinks to the Phase-4 reassignment window only.

**Phase 2 — Stand up demo, apex untouched (reversible):**
1. Add `demo.megabyte.space` as an **additional** custom domain on the live `megabyte-os` router via the Cloudflare API/dashboard (a Worker can hold multiple custom domains). DNS+TLS auto-created; legacy now serves at BOTH apex + demo.
2. **Do NOT `pnpm deploy` the `legacy/megabyte-space-v1` branch during the transition** — its `deployment.jsonc` has a single `customDomain`; a declarative redeploy would detach the manually-added demo domain. Keep that branch's `customDomain = megabyte.space` so an accidental redeploy re-asserts the apex, never demo.
3. Demo-host correctness on the legacy app: add `demo.megabyte.space` to Better-Auth `trustedOrigins` + OAuth `redirect_uri`s (`…/api/auth/callback/{github,google}`), confirm the session cookie is host-scoped (works on demo), fix any absolute apex URLs. (Simpler fallback: front demo with Cloudflare Access and accept reduced in-app auth fidelity — decide in §6.)
4. Protect demo with **Cloudflare Access** (ADR: demo is not public). Narrow policy — operators/admins only.
5. **Verify demo:** loads, auths, renders, existing data intact (display-vs-store). Record screenshots + version IDs. **Do not proceed to cutover until demo is verified.**

**Phase 3 — Prepare fresh OS on an isolated protected eval host (reversible):**
1. On `main`: re-point `cloudflare-os` submodule → a **reviewed official-upstream** ref (never a blind "latest" — review per the operator skill / upgrade reference). Record old→new SHA.
2. Minimal `deployment.jsonc` on `main`: NEW worker names (`mbspace-os*`); route = `workersDev: true` + explicit `publicBaseUrl` for the eval host (operator skill §4 — never public pre-auth); Access app covering the eval host; fresh KV/R2 auto-provision; AI keyless (`providers:["cloudflare"]`, NO OpenAI/Anthropic keys); errorReporting private; Custom Gatekeeper disabled until reviewed.
3. `pnpm check` (validates config + dry-runs every Worker) → `node scripts/deploy.ts` (or `pnpm deploy`) to the eval host → verify behind Access. Apex + demo untouched.
4. Branding via `/admin` post-deploy (Site name "Megabyte Space", cyan accent, dark-first, logo) — NOT by editing upstream UI.

**Phase 4 — Production cutover (APPROVAL-GATED, DESTRUCTIVE — ADR one-way door #1):**
1. Inventory last-known-good deployment/version IDs for BOTH stacks (rollback anchors): `pnpm exec wrangler deployments list --name <worker>` per worker.
2. Confirm fresh OS green on eval + demo green.
3. **Detach** `megabyte.space` from `megabyte-os` router (API), keeping `demo.megabyte.space` attached (legacy now serves demo only).
4. Switch fresh-OS `deployment.jsonc` route workersDev→`customDomain: megabyte.space`; `pnpm deploy` the fresh stack (Router last — deploy is NOT atomic).
5. **Verify** per operator skill §11: TLS, Router proxy (`/api`→Workshop, `/gatekeeper/<name>`), Access redirect/allow/deny (incognito + admin + non-admin + denied identity), `/admin` gate, no backend has a public route/Preview URL, data persists across reload, model picker non-empty with one low-cost request, schedules fire. Confirm demo still works + state isolated.
6. **Rollback:** re-attach `megabyte.space` to `megabyte-os` router → legacy instantly serves apex; fresh stack stays deployed but unrouted (harmless). Never delete/downgrade storage as rollback.

**Phase 5 — Stabilize & close:** browser acceptance (prod + demo golden paths), fix critical defects, logs+security review, confirm prod/demo state isolation, remove only verified temp artifacts, commit docs (this file + `docs/OPERATIONS.md` + `docs/AI-SUBSCRIPTIONS.md`), final report (operator skill §12 template).

## 5. Mutation summary — needs Brian's explicit go (operator skill hard stop + ADR one-way doors)

Before the FIRST prod mutation (the Phase-2 demo custom-domain add), approve:
- **Account/hostname:** `84fa0d1b16ff8086dd958c468ce7fd59` · `demo.megabyte.space` (new) then `megabyte.space` (cutover).
- **DNS:** create `demo.megabyte.space`; at cutover, reassign the `megabyte.space` custom domain `megabyte-os`→fresh router. *(Zone mutation beyond documented rulesets — ADR #2.)*
- **Fresh resources:** new D1/KV/R2/DO for `mbspace-os*` (cost + account footprint — ADR #3). Scale-to-zero; minimal.
- **Access:** create/extend an Access application for demo + for the fresh apex. *(Trust boundary — operator skill.)*
- **AI billing:** NONE by default — keyless Workers AI via AI Gateway `megabyte-space`; NO OpenAI/Anthropic keys on the fresh OS (ADR #4). Metered inference only with explicit spend authorization (→ `docs/AI-SUBSCRIPTIONS.md`).
- **Submodule pin move:** fork `80b7209e` → reviewed official-upstream ref (provenance change — requires review).
- **Last-known-good IDs + rollback limits:** captured at Phase 4 step 1.
- **`pnpm check` evidence:** attached per deploy.

## 6. Decision batch (operator skill §2 — collect once). Defaults proposed; Brian confirms or vetoes.

1. **Fresh worker names** — default `mbspace-os` / `mbspace-os-backend` / `mbspace-os-context` / `mbspace-os-scheduler` / `mbspace-os-custom` / `mbspace-os-errors`. (Must NOT be `megabyte-os*` — collides + strands legacy state.) → confirm or supply.
2. **Fresh-apex Access** — reuse the existing "Megabyte OS" Access app (AUD `b455c445…e8fa`, issuer `manhattan.cloudflareaccess.com`, already in `deployment.jsonc`) as the human gate, OR create a fresh app? Intended population + admin list (`hey@megabyte.space`, `blzalewski@gmail.com`)?
3. **Demo Access + auth fidelity** — extend the existing app to cover `demo.megabyte.space` vs. a separate app; and invest in full legacy-BA portability to the demo host (trustedOrigins/callbacks/cookie) vs. just Access-gate it and accept reduced in-app sign-in fidelity (demo is a reference, not production)?
4. **Submodule upstream pin** — which reviewed `cloudflare/cloudflare-os` ref (latest release tag vs. a specific audited commit)? Needs a review pass before the gitlink moves.
5. **Fresh resources + AI** — confirm auto-provision NEW KV (Context/Blueprints/Avatars) + R2 (Blueprint content) + DOs; reuse AI Gateway `megabyte-space` keyless; **NO** model API keys. OK?
6. **Branding** — Site name "Megabyte Space", cyan `#00E5FF` accent on `#060610`, dark-first, logo — applied via `/admin` post-deploy. OK?
7. **Cutover approver + rollback tolerance** — Brian approves Phase 4; acceptable apex reassignment window?

## 7. Rollback & recovery (per-phase)

- **Phase 2:** remove the demo custom domain (API) + its Access app. Apex never touched.
- **Phase 3:** fresh stack is isolated on an eval host; delete the eval route / leave unrouted. Revert `main` `deployment.jsonc` + submodule gitlink (git).
- **Phase 4:** re-attach `megabyte.space` to `megabyte-os` router → instant legacy restore. Keep the fresh stack deployed-but-unrouted. Do NOT delete storage.
- **Global:** the immutable tag `pre-fresh-os-relaunch-20261009` + branch `legacy/megabyte-space-v1` reconstruct the entire pre-migration app.

## 8. Acceptance (ADR §16 / operator skill §11)

Done only when: legacy preserved (tag+branch) · demo live + Access-protected + data intact · apex runs a clean official OS (no old custom windows) · native OS tested · auth works on both · state isolated (prod≠legacy) · `pnpm check` green · browser smoke green both hosts · visual defects fixed · AI billing controlled (no keys) · subscription feasibility documented (`docs/AI-SUBSCRIPTIONS.md`) · git/branches/tags/versions/rollback documented · README accurate. Report completed-vs-blocked with evidence; never invent success.

## 9. Upstream readiness inventory — fire-302 (2026-10-10T02:43Z)

This is a read-only migration inventory, not Phase 2–5 completion or an approved pin.
Evidence: [independent research](../.ai/runs/heymegabyte--megabyte.space-38017722001-1/codex-research.md)
and [comparison snapshot](../.ai/runs/heymegabyte--megabyte.space-38017722001-1/upstream-evidence.json).

| Surface | Observed evidence | Decision |
|---|---|---|
| Official upstream | GitHub commit API + `git ls-remote` agree on main `7ec49d8c865917c7be0401938eadc7218ed9d398`; release/tag endpoints return `[]` | Watch immutable commit as a candidate; no reviewed release/tag available in these responses |
| Legacy vs upstream | GitHub compare `80b7209e...7ec49d8c` (legacy base → upstream head): diverged, ahead_by 222 upstream-side / behind_by 207 legacy-side commits; merge base `6478a1448a11524e2f7c2575ad66fab0bc47c433`; returned file list capped at 300 | Reject blind merge/rebase or pin bump; fresh official OS remains ADR target |
| Chat prompt caching (#665) | Upstream commit subject/message describes fixing the gadget list per chat compaction | Backlog focused source/test review for native chat stability; no runtime/performance claim |
| Google creation/approval (#694, #716, #718) | Recent upstream commit subjects describe external creation and approver-account behavior | Backlog authority/OAuth/approval review before evaluating native Google integration; do not port features into legacy |
| Declared fork source | `git submodule update --init` and retry with existing GitHub credential helper both fail `Repository not found`; repository API 404 | Block current-pin bootstrap; restore authorized access or approve exact-source provenance change, never guess deletion vs visibility |
| Legacy SHA in upstream API | Commit API resolves `80b7209e`; retained initialized clones cannot resolve it locally | Watch recovery option; API reachability alone does not prove clone/fetch support or permit changing `.gitmodules` |
| Build and production gates | Source uninitialized; no frozen fork install, `pnpm check`, deploy, authenticated journey or visual inspection | Acceptance stays open; no pointer, deployment receipt or visual-score change |

Availability checks find the Cloudflare global key available, but BA E2E email/password and
DeepSeek key unavailable. No credential value was read or stored. Missing fork access is a
separate provenance blocker; availability of a Cloudflare key does not resolve it.

Next review must retrieve the complete source diff rather than treating the API's 300-file
list as exhaustive, inspect deprecations/binding/migration/auth changes, and validate both
locked workspaces. The existing §6 operator decision batch remains unresolved; this inventory
does not approve resource names, Access policies, evaluation hostname, DNS or apex cutover.

## 10. Exact-source review — fire-303 (2026-10-10)

The source-bootstrap blocker in §9 is **cleared for this run**: the declared fork URL
cloned and checked out the current committed pin `1739f1915af71f12c4bb3802458502c6453ba450`.
This supersedes §9's source-availability observation; it does not establish why access
previously failed. The pin advanced on main before this run; this iteration did not move it.
Official upstream still advertises `7ec49d8c865917c7be0401938eadc7218ed9d398`.

The complete local comparison contains **1,336 changed paths**, 317,084 insertions and
68,043 deletions, with 208 legacy-only / 222 upstream-only commits. The former 300-file
API response was incomplete. Exact refs, uncapped path inventory and independent review:
[research](../.ai/runs/heymegabyte--megabyte.space-38040179110-1/codex-research.md),
[evidence](../.ai/runs/heymegabyte--megabyte.space-38040179110-1/upstream-evidence.json),
[paths](../.ai/runs/heymegabyte--megabyte.space-38040179110-1/source-diff-name-status.txt).

Source review identifies four prerequisites before an approved candidate evaluation:

- Keep legacy Better Auth with legacy workers: official router/backend remove the fork
  auth layer. Prove fresh Access allow/deny/admin behavior independently.
- Review starter compatibility with upstream's scripts workspace, `@gadgets/scripts`,
  generated `cloudflare.config.ts`/Wrangler configuration, release-manifest templates,
  new task-cache syntax and changed dependency catalog. Current-pin builds cannot prove
  candidate compatibility. Mirror catalog and lockfiles together in the approved lane.
- Use new worker/storage identities. Upstream retains PendingLogin and adds UserDirectory at migration v3
  and Overseer schema migrations through version 5, including code-log→Git conversion.
  Never attach legacy state or attempt storage downgrades as rollback.
- Review native per-kind, user-enabled auto-approval and Google approver-account authority;
  upstream lacks the fork's `approvalStore.ts` deploy-only policy. No silent policy port.

Both current-pin frozen installs succeeded with `corepack pnpm` 11.17.0. Plain `pnpm`
was unavailable via Volta; a temporary run-local launcher enabled recursive checks without
host configuration changes. Gate results and limitations are recorded in the run report.
No candidate checkout/build, production mutation, migration acceptance, authenticated
journey or visual score is credited. The existing §6 decision batch remains unresolved.


Deployment evidence remains separate: `check-deploy-state --json` reports the committed
fork `1739f191` differs from receipt `80b7209e` (2026-10-09T21:05:20.999Z). Anonymous
apex HTML returned 200 with `Sign in · Megabyte OS` and the inline login gate. That
probe proves neither the deployed fork SHA nor authenticated model setup. Preserve the
receipt until a verified deployment or version inventory establishes ground truth.


Current-pin verification completed: full `pnpm check` exited 0 (submodule/interconnect,
script types/tests, workspace tests, frontend/worker builds and six Worker dry-runs).
This clears current-pin build-context debt for this run, not official-candidate compatibility.
No generated source, deployment receipt, production configuration or visual score changed.

## 11. Candidate adapter contract — fire-304 (2026-10-10)

Official upstream still advertises `7ec49d8c`; current fork remains `1739f191`.
The [independent review](../.ai/runs/heymegabyte--megabyte.space-38063618188-1/codex-research.md)
and [source contracts](../.ai/runs/heymegabyte--megabyte.space-38063618188-1/candidate-source-contracts.txt)
turn §10's adapter warning into a bounded rehearsal checklist. Concrete blockers:
root catalog lacks candidate workshop-shared workers-types; shared versions and Vite
alias override differ; candidate scripts workspace/config generator must be included
where its dependency closure requires it; fresh configs must omit legacy BA hooks and
preserve candidate routing/migrations. Current-pin tests do not prove this compatibility.

Next: follow the review's rehearsal acceptance before any candidate pin/deploy decision.
Also fix the ref-tip-only source gate with a real reachable-ancestor Git regression;
its failure must not cause an unnecessary pin move. No production receipt, routing,
storage, auth policy, submodule pointer or visual score changed this fire.


## 12. New upstream range review — fire-307 (2026-10-10)

Official HEAD still advertises `33a5b70c`. The uncapped local range from `7ec49d8c`
contains one Slack org-workspace-scoping commit (16 paths). See the
[independent review](../.ai/runs/heymegabyte--megabyte.space-38102997946-1/codex-research.md)
and [path inventory](../.ai/runs/heymegabyte--megabyte.space-38102997946-1/upstream-range-paths.txt).
The delta adds workspace selection and per-credential access checks, lazy `boundTeamId`
persistence, observer scoping and additional conversation/thread metadata scopes requiring
renewed consent. No wrapper/router/backend/explicit Wrangler migration delta occurs in this
range; earlier adapter blockers remain. Candidate tests/builds have not been run here.

Official subscription review identifies two acceptance gaps before adopting the candidate:
legacy reconnect before first upgraded binding use may select a replacement workspace, and
same-token long-lived access proofs do not demonstrate immediate membership revocation.
Reproduce those orders and prove preserved authority or fail-closed behavior. Review the
candidate's mixed Vitest peer versions with frozen installs, tests and configurator/schema
builds. Findings are source-based risks, not claims of observed production defects.

The assigned current fork is `9af3a71d` (advanced on main before this run), while the deploy
receipt still records `80b7209e`. Actual deployed SHA remains unverified. No production
mutation, pin change, visual score, state-isolation or migration acceptance is credited.


## 13. Native-session upstream review — fire-309 (2026-10-11)

Official upstream remains `54d4685d`; the complete local range from `33a5b70c`
contains one install-local native-session handoff commit (#712), 27 changed paths.
See [independent research](../.ai/runs/heymegabyte--megabyte.space-38149953896-1/codex-research.md),
[exact evidence](../.ai/runs/heymegabyte--megabyte.space-38149953896-1/upstream-evidence.json)
and the adjacent uncapped path inventory/patch. No dependency manifest, lockfile or
explicit Wrangler migration delta occurs; user typed storage gains pending transfers
and optional session expiry fields. Backend and Vite add the callback route.

The source uses explicit browser confirmation, current-connection identity, encrypted
P-256 handoff, hashed random tickets, two-minute transfer TTL, pending Workshop sessions
with 30-day expiry, fixed claimed HTTPS callback and Access owner validation. Those
contracts require candidate proof, including concurrent staging/redemption and expiry
of an already-open RPC capability. Sequential upstream fixtures do not establish either.
The external native client must prove key/state/deadline checks, secure storage, claimed
app-link routing and Access binding-cookie fidelity. Findings are source-review risks;
no production defect, runtime test or migration acceptance is asserted.

Declared fork bootstrap and exact-source verifier pass at unchanged `9904d808`.
Production config, deployment receipt, gitlink and visual scores remain unchanged.

Deployment-ledger comparison still reports fork `9904d808` versus receipt `80b7209e`
(2026-10-09T21:05:20.999Z). This is recorded drift, not a verified live version;
keep the receipt unchanged until deployment/version inventory supplies evidence.

[Independent Claude review](../.ai/runs/heymegabyte--megabyte.space-38149953896-1/claude-review.md)
and [convergence](../.ai/runs/heymegabyte--megabyte.space-38149953896-1/review-synthesis.md)
add revocation/password-change semantics, alarm/gatekeeper coverage and app-link web
fallback handling to candidate acceptance. Neither review executed candidate tests.


## 14. Complete upstream inventory — fire-317 (2026-10-25)

Official candidate `bd10b0ec` was fetched directly and proven a descendant of the last
reviewed `54d4685d`. The uncapped local range contains **75 commits / 778 changed paths**.
See [research and acceptance seams](../.ai/runs/heymegabyte--megabyte.space-40181840083-1/codex-research.md)
and [machine-readable inventory](../.ai/runs/heymegabyte--megabyte.space-40181840083-1/upstream-evidence.json).
This is a complete inventory with targeted review, **not a complete source audit**.

New rehearsal requirements: Vitest 5/plugin/browser-toolchain compatibility in both
workspaces; backend version metadata and reconnect; Google AI binding; GitHubHookDriver
migration; Web Search's separate identity/migration, ambient discovery and Gateway
billing/retention; uncertain provider effects after deny. The official release manifest's
new Web Search preinstall does not establish that the custom wrapper deploys it.
Do not silently add it to the legacy estate. Prior acceptance from §§11–13 remains open.

Declared fork `8ccbb45d` remains unchanged and fetchable. No candidate build/runtime,
production mutation or visual acceptance was performed. Receipt `80b7209e` remains
unreconciled until live Worker inventory supplies evidence.


[Independent review and convergence](../.ai/runs/heymegabyte--megabyte.space-40181840083-1/adversarial-review.md)
adds two concrete adapter checks: Web Search lacks the `build:configurator` task the
extras loop assumes, and its Gateway vars belong on its own Worker. Router metadata
requires installer injection too. Preserve legacy Better Auth on the demo; remove its
hooks from the fresh wrapper intentionally under ADR 0002, with negative auth tests.

## 15. Bounded candidate rehearsal — fire-318 (2026-10-25)

Official `bd10b0ec` frozen install passes in a separate archived scratch workspace.
Web Search typecheck + 7 Node tests pass; GitHub configurator build + 48 Node /
189 workerd tests pass; configurator UI 32 Node tests pass. This is local candidate
tooling evidence, not full wrapper compatibility, browser/runtime migration or adoption.
See [research and independent review](../.ai/runs/heymegabyte--megabyte.space-40200009420-1/codex-research.md)
and [exact command results](../.ai/runs/heymegabyte--megabyte.space-40200009420-1/rehearsal-evidence.json).

The root script suite exposes existing fixture drift: 133/135 pass; two deployment
service-array expectations omit the existing 12 integration bindings. Reconcile the
complete intended contract before crediting a green wrapper gate. Candidate Web Search
requires explicit build metadata (`build`, no configurator), Worker-local Gateway vars,
and preserved AI/SQLite bindings. Full candidate builds, browser tests, generated wrapper
configs, ambient provisioning/revocation and live-version inventory remain open.
No pin, production config, receipt, resources or visual scores changed.


## 16. Wrapper fixture reconciliation — fire-319 (2026-10-25)

Recovered fire-318's unpublished evidence commits after checking actual main ancestry
and the retained clean worktree. Its checks remain historical evidence. Fresh reproduction
confirmed that both failed assertions omitted twelve integrations already generated by
the unchanged deployment code. The test-owned expected inventory now asserts every router
HTTP binding and Workshop RPC entrypoint with exact array equality. Focused tests 26/26,
full root script suite 135/135 and scripts typecheck pass; declared fork 8ccbb45d fetches.
This clears the fixture debt in §15, not candidate-wrapper or migration acceptance.
No runtime/configuration/deployment change, authenticated journey or visual pass credited.


## 17. Retained verification recovery — fire-320 (2026-10-25)

Recovered two uncommitted Git-copy framing cases from failed run 40228684435 after
inspecting actual files and main ancestry. Both paths now contain Unicode/tab/newline
characters in parent and fork fixtures. Focused tests 17/17, root script suite 137/137
and scripts typecheck pass following a frozen root install. Independent review found
no blocking issue; nested-Git fixtures do not establish real submodule publication.
See [research](../.ai/runs/heymegabyte--megabyte.space-40250570315-1/codex-research.md).

Unchanged declared fork 0eeb9053 fetches; official HEAD remains bd10b0ec. The old
80b7209e deployment receipt still differs from the pin; live versions remain unverified.
No deployment, migration acceptance, browser journey or visual score is credited.


## 18. Live deployment inventory — fire-321 (2026-10-26)

Read-only Cloudflare deployment-list and latest-returned version-detail GETs succeeded
for **19 Workers**: six configured core Workers, all twelve `EXTRA_GATEKEEPERS`, and
separate `megabyte-auth`. The six core + twelve integration deployment records are dated
2026-10-25; auth is dated 2026-10-03. Each latest returned record allocates 100% to one
version. Router deployment `f176b5bb-be54-453c-a819-cfed49c32656` references version
`b83778c5-fe04-4d2f-b32a-9f42b88c1a83`. These are point-in-time control-plane records,
not authenticated runtime, route ownership, state integrity or live traffic acceptance.

[Sanitized inventory](../.ai/runs/heymegabyte--megabyte.space-40274191991-1/live-deployments.json),
[independent research](../.ai/runs/heymegabyte--megabyte.space-40274191991-1/codex-research.md)
and [review convergence](../.ai/runs/heymegabyte--megabyte.space-40274191991-1/review-synthesis.md).
Ten returned history entries per Worker are bounded, not complete deployment histories.
Version details contain no Git SHA annotations. Newer deployments than the October 9
receipt are confirmed; deployed fork identity is still unknown. Keep the old receipt
unchanged until immutable source correlation is established.

**Operator guard clarification (loop improvement):** `check-deploy-state` compares git
with a local receipt only. A mismatch proves receipt disagreement, not that production
is behind HEAD or that a deploy was skipped. A match does not prove current live source,
wrapper/config equality or deployment success. Do not redeploy or stamp current HEAD
solely to silence this warning. Before modifying the receipt, correlate per-Worker
version IDs with immutable build/source evidence; retain uncertainty if unavailable.

Fresh frozen root install, 137/137 root script tests, scripts typecheck and exact declared
fork fetchability pass. Fork `0eeb9053` and upstream `bd10b0ec` unchanged. No production
mutation, pin adoption, full fork build, candidate runtime, authenticated journey, native
client, data reconciliation or visual acceptance credited; migration gates remain open.


## 19. Receipt guard evidence boundary (fire-322, 2026-10-26)

`node scripts/check-deploy-state.mjs --json` retains its existing statuses and fields:
`ok` means the receipt fork matches the committed gitlink; `drift` means they differ.
Neither establishes live source identity. Outer changes can include deployable wrapper
or configuration changes, even when the fork matches. `--ci` still exits 1 on receipt
fork mismatch; default mode remains advisory. The publication warning compares against
the fetched local `origin/main`, which may be stale; the fleet runner owns publication.
Regression coverage: `node --test scripts/check-deploy-state.test.ts`.
No receipt, Worker version, configuration, submodule pin or visual acceptance changed.

Next evidence task: correlate immutable per-Worker version metadata with both wrapper
and fork source, without inferring a whole-estate deployment from one matching Worker.


## 20. Source-correlation execution contract (fire-326, 2026-10-27)

[Deployment provenance specification](deployment-provenance.md) defines the future
implementation and acceptance tests for immutable build evidence and per-Worker
version/deployment correlation. This completes the specification slice only. No
uploader, recorder, configuration, receipt or deployed Worker changed.

Source inspection establishes that the current recorder reads HEAD/gitlink AFTER
the uploader builds working-tree paths. Router-only uploads reuse existing frontend
assets, and auth deploys separately from the up-to-18-Worker core/integration chain.
A post-command SHA stamp or version tag alone cannot establish exact uploaded bytes.
The contract requires isolated committed inputs, artifact/config digests, durable
partial-rollout evidence and exact version/allocation read-back for each scoped Worker.

Implementation, locked-CLI compatibility, isolated metadata round trip and production
acceptance remain open. Existing receipt and all migration/visual acceptance gates
remain unchanged; do not redeploy or retrofit historical source claims from this spec.


## 21. Offline rollout metadata recovery — fire-327 (2026-10-28 UTC)

Recovered the newer uncommitted assessor/tests from failed run 40595709802 after
comparing them with run 40559567708 and checking fetched main ancestry. The helper
validates supplied invocation/account/manifest identity, exact planned Worker scope,
confirmed version outcomes and observed 100% allocations. It caps complete results
at metadata-only; it does not authenticate observations or establish source identity.
The independent review found no blocker within this trusted-collector boundary.

This advances the offline contract tests in [the specification](deployment-provenance.md),
not the source snapshot, durable journal, remote collector or migration acceptance.
The collector remains responsible for invalidating stale observations after concurrent
changes. No deployment, historical receipt, submodule pin or visual score changed.

## 22. Official upstream refresh — fire-361 (2026-11-06)

Official `2726e932` was fetched directly and proven a descendant of last inventoried
official `bd10b0ec`. The complete incremental range contains **88 commits / 995 changed
paths**. [Inventory and research](../.ai/runs/heymegabyte--megabyte.space-42179968935-1/codex-research.md)
and [independent review](../.ai/runs/heymegabyte--megabyte.space-42179968935-1/adversarial-review.md)
identify candidate acceptance seams, not a complete audit or adoption decision.

Require coordinated observer/subresource and auto-approval negative tests; audit
migration `v4` / `AdminAuditDurableObject` validation; fresh-versus-saved model
settings/default/billing checks; and unread/push unavailable/enrollment behavior.
The current wrapper replaces Workshop vars, so candidate `ADMIN_CONFIG_SEED`,
audit retention floor and notification installation vars have no explicit wrapper
configuration path. Review deliberate defaults/forwarding before adoption. Microsoft
is absent from the fixed extras list; do not silently provision it. Legacy Better Auth,
Worker identities and provider configuration remain inappropriate for the fresh app.

Declared fork `240899ec` remains unchanged and passes local identity preflight.
Existing offline provenance fixtures pass 81/81 and fork/lease fixtures pass 24/24;
these are not candidate tests. The prior failed full-wrapper log ends in heap
exhaustion; this invocation still has a 2-GiB cgroup cap, so no full-wrapper retry
or candidate install/build was credited. No deployment, receipt, production data,
migration, authenticated/native journey or visual acceptance changed.

**Loop improvement:** inventory the last official-to-official range separately from
the active fork pin and the full fork-to-candidate migration diff. Preserve their
different coverage. An empty GitHub releases response does not establish no upstream
changes, and old rehearsal evidence must never be transferred to a newer candidate.


## 23. Admin audit candidate boundaries — fire-362 (2026-11-06)

Targeted [source research](../.ai/runs/heymegabyte--megabyte.space-42241928648-1/codex-research.md)
and [independent subscription review](../.ai/runs/heymegabyte--megabyte.space-42241928648-1/adversarial-review.md)
of official `2726e932` establish acceptance limits, not candidate runtime success.
The log deliberately retains attempted settings changes after a KV mirror failure
rolls back the setting. Its rows/counts cannot attest successful application.
Workspace rows appear in direct-SQL fixtures and reserved schema, but the public
record type and production append path cover settings only. Do not credit an
admin workspace/content access trail from those fixtures.

The retention floor is enforced in source and committed-config reads protect
against in-flight retention rollback; physical pruning is traffic-driven and
batched (1000 rows/call), not proof of an idle-log deletion deadline. Admin
capabilities check authorization at minting; held-handle revocation requires
separate acceptance. v4 adds the audit SQLite DO in both canonical config and
Wrangler source, but generated wrapper configuration, v3 upgrade, persistence,
namespace separation and rollback compatibility require isolated execution.

Next: run the existing candidate audit/access/policy/frontend suites after frozen
installs; inject audit-insert and KV-mirror failures, reconcile committed settings
against attempted rows, exercise raised-floor/batch/concurrency boundaries, and
verify retained-capability expiry/revocation under the intended policy. Review
failure-state wording in a browser without changing upstream UI during this review.
Existing local provenance fixtures passed 81/81 and fork/lease fixtures 24/24;
these are not candidate tests. The pin, historical receipt and visual scores stay
unchanged. No deployment or migration acceptance was advanced.

**Loop improvement:** distinguish audit attempt, committed setting and observed
runtime effect; require a production producer before treating a fixture-populated
audit kind as shipped coverage.


## 24. Candidate generated-configuration preservation — fire-363 (2026-11-06)

Targeted [source review](../.ai/runs/heymegabyte--megabyte.space-42293062320-1/codex-research.md)
finds that the wrapper clones the Workshop base and does not overwrite migrations,
Browser/loader/version bindings or compatibility flags. Candidate `2726e932` declares
v4/AdminAuditDurableObject and exports the class from server.ts. Its DOs use
ctx.exports; absence of an explicit durable_objects binding is intentional.
This is source reasoning, not executed generated-config or namespace acceptance.

Before adoption, generate from the exact candidate bases and reopen serialized output;
compare the full migration history and preserved bindings, then validate built exports
and project-pinned Wrangler dry run. Workshop vars/services/KV/R2 are replaced: compare
those separately against candidate release wiring. Existing scheduler preservation
fixtures and legacy-base tests do not establish candidate Workshop coverage.
Fresh namespace creation, isolated v3-to-v4 persistence, state separation and rollback
remain separate runtime gates. No pin, receipt, production or migration status changed.

**Loop improvement:** distinguish preservation predicted from source, serialized
configuration equality, validated bundle exports and observed namespace migration.
A missing explicit DO binding is not a defect when the upstream uses ctx.exports.


## 25. Executed Workshop configuration preservation — fire-364 (2026-11-07 UTC)

The [offline regression and provenance](../.ai/runs/heymegabyte--megabyte.space-42320764130-1/codex-research.md)
execute `generateConfigs` using the exact retained official `2726e932` Workshop base,
write its output to temporary JSON, reopen it and assert complete v0–v4 migration
history, required runtime fields and input nonmutation. Other Worker bases remain
the pinned legacy fork: this is Workshop preservation, not all-candidate generation.
Deliberate vars/services/KV/R2 replacements match legacy wrapper behavior; that does
not approve legacy auth or release wiring for the fresh apex. Root scripts 253/253
and scripts typechecking pass. Frozen root offline install required `--ignore-scripts`;
fork install, full wrapper, candidate build/exports, Wrangler and namespace/data
migration acceptance remain unverified. No pin, receipt or production state changed.

**Loop improvement:** required-field and explicit ordered-history assertions prevent
missing-on-both-sides preservation passes; mixed-base generation and intentional
replacement equality must remain distinct from whole-release compatibility.


## 26. Candidate core configuration and identity boundary — fire-366 (2026-11-07)

The [regression and research](../.ai/runs/heymegabyte--megabyte.space-42379154221-1/codex-research.md)
now execute generation with exact official `2726e932` Router, Workshop, Context and
Scheduler bases together. Output is serialized and reopened; required runtime fields,
Router assets, migration histories, Scheduler Text rules and all input nonmutation
are checked. Wrapper-owned custom/reporter bases remain. Deployment tests 28/28,
root script suite 254/254 and script typechecking pass. This advances offline core
configuration preservation only; candidate bundles and whole-release compatibility
remain unverified.

Independent source review confirms the candidate Router does not consume legacy
`AUTH`/`BA_GATE`/`BETTER_AUTH`: `/api/auth/*` goes to Workshop and the asset policy
lacks legacy navigation-wide interception. Config injection cannot preserve the
fork's Better Auth behavior. Keep the legacy demo on its functioning fork; review
approved fresh Access/native wiring separately before any pin move. Candidate
release wiring also adds Workers AI and installed Gatekeepers outside base files,
including preinstalled Web Search, which this wrapper omits. Optional Artifacts and
replacement KV/R2 arrays establish neither data continuity nor namespace isolation.

No pin, production, historical receipt or migration/runtime acceptance changed.
Next: review intended release-injected settings/capabilities, validate candidate
exports and pinned Wrangler dry run, then approved isolated state acceptance.

**Loop improvement:** review release-service injection separately from exact base
serialization; neither base equality nor injected legacy auth variables proves
identity behavior or complete ambient capability wiring.


## 27. Recovered candidate auth helper characterization — fire-367 (2026-11-07)

Recovered exact candidate `2726e932` auth helper and six assertions from failed
run 42402339263, verified bytes against its retained upstream Git object, and
registered tests under standard root script discovery. Focused tests 6/6, root
scripts 260/260 and scripts typecheck pass. See this run's
[research](../.ai/runs/heymegabyte--megabyte.space-42420228809-1/codex-research.md).

`DISABLE_PASSWORD_AUTH=true` requires a nonempty allowlist in the helper, but
that parser cannot attest installed/auth-capable providers. Access variables do
not change its return value: actual candidate login/createAccount reject Access
mode before consulting it (source review only). Helper tests prove neither
password bypass nor executable Access/native/provider acceptance. ASCII-only
admin matching and malformed-binding rejection are executed offline.

**Loop improvement:** recovered helper tests now run in the normal suite; review
caller guards separately before interpreting isolated helper output as auth policy.
No pin, auth configuration, deployment, receipt or migration status changed.
All bundle/dry-run, approved isolated state and live identity gates remain open.


## 28. Ambient Web Search authority boundary — fire-368 (2026-11-08 UTC)

Targeted [candidate source review](../.ai/runs/heymegabyte--megabyte.space-42494271453-1/codex-research.md)
traces the exact `2726e932` manifest through the Web Search Worker. The manifest
marks Context/Scheduler/Web Search preinstalled singletons; the wrapper omits
Web Search. Its backend `WORKERS_AI` cannot establish another Worker's `AI`
binding or gateway selection. Candidate search uses that Worker's `CF_AI_GATEWAY`
or `default`, with explicit `ceramic` provider. A registry-only addition would
still need gateway/provider authority review: generic extra-worker generation
applies common settings, not backend gateway vars. No addition is authorized here.

Before approved isolated evaluation, verify generated Worker identity, AI binding,
v1 migration, Text rules, Router HTTP/backend vendor entrypoints and singleton
provisioning. Approve the per-Worker gateway, cost and query privacy policy using
current provider documentation. Candidate comments are not verified provider terms.
Web Search advertises `providesAuth=false`; it cannot substitute for login providers.

The search implementation awaits query observation before sending. A recorded
query can survive a subsequent HTTP, binding or parsing failure. Pair audit evidence
with actual result/failure evidence, including refusal-before-send; do not credit
search success from an audit row. Upstream fixture tests were read, not executed
this fire. See research for exact file hashes and evaluation cases.

This advances targeted source review only. No pin, production, identity, historical
receipt, visual score or migration acceptance changed. Candidate build/dry-run,
actual release provisioning, isolated state and live identity gates remain open.

**Loop improvement:** separate manifest intent, installed binding, per-Worker
gateway configuration, recorded attempt and successful provider execution.


## 29. Recovered legacy wrapper terminal evidence — fire-372 (2026-11-12 UTC)

Failed fleet run `43146093962` retained a terminal wrapper receipt after its
earlier agent report had recorded the check as incomplete. The retained
`wrapper-terminal.json` reports exit 0 for
`NODE_OPTIONS=--max-old-space-size=1280 timeout 1500 pnpm check`, ending
`2026-11-12T03:17:54.404628+00:00`, with no generated configs remaining.
This is recovered historical legacy-wrapper evidence, not a fresh check in
fire-372, candidate adoption, deployment or migration acceptance.

The retained independent fork matches declared gitlink `240899ec`; root lock
checksums match the assigned snapshot. Fresh recovery/bookkeeping tests pass
23/23. A broader fresh test attempt could not import `jsonc-parser` because
the assigned checkout has no installed dependencies. Complete exact-pin
bootstrap and serial frozen installs before current-checkout dependency gates.

**Loop improvement:** reconcile terminal subprocess receipts with stale
checkpoint reports before repeating expensive checks. Fleet failure, a stale
checkpoint and a successful terminal subprocess are separate observations.
Keep the original receipt unchanged and label recovered evidence explicitly.
See [assessment](../.ai/runs/heymegabyte--megabyte.space-43209248048-1/codex-research.md).
Production approval and isolated/live acceptance remain open.


## 30. Memory measurement interpretation recovery — fire-374 (2026-11-13 UTC)

Recovered the retained fire-373 cgroup guidance after inspecting its actual worktree
and failed GitHub receipt. Resolve the cgroup path from process membership, inspect
shared scope membership, keep descendant RSS separate from cgroup accounting, and
label periodic peaks as sampled lower bounds. Shared counter deltas do not establish
exclusive package attribution.

The retained stage log records Router dry-run exit 0, but no outer terminal receipt
or final sampler result exists in the inspected run directory. Full wrapper acceptance
and the memory profile remain incomplete; no successful terminal outcome is inferred.
This is documentation recovery, with fresh narrow loop regression checks recorded in
the run report, not a current wrapper rehearsal or migration acceptance.
See [independent assessment](../.ai/runs/heymegabyte--megabyte.space-43337797577-1/codex-research.md).
No pin, deployment, visual score or approval status changed.


## 31. Current-checkout bootstrap and wrapper result — fire-376 (2026-11-13 UTC)

Exact declared fork `240899ec34e822a0afa695e3c7b48a41c2db9c4c` initialized and
passed workspace preflight. Serial frozen root/fork installs both exited 0 using
Node-hosted pnpm 11.17.0; nested child-shell lookup used the same run-local launcher.
Root script fixtures passed 260/260; focused loop/fork fixtures passed 53/53.

The subsequent full `pnpm check` exited 1 after 261.3 seconds: Workshop frontend
Vite build exhausted the default JavaScript heap (observed Node heap limit
887095296 bytes). Terminal receipt records no remaining generated configs.
Both lockfiles and the fork stayed unchanged. Full wrapper acceptance remains
open. Invocation memory.max is 2 GiB and memory.high is 1.5 GiB, within a shared
scope; parent fleet capacity does not increase these limits. No same-budget retry.

Loop improvement: checkpoint each install's terminal result before the next stage.
Prior run 43384231361's root-install log ends successfully, but its incomplete
report is preserved and no prior wrapper success is inferred. See the
[independent assessment](../.ai/runs/heymegabyte--megabyte.space-43453185793-1/codex-research.md).
No deployment, pin, identity, approval or visual acceptance changed.


## 32. Invocation headroom assessment — fire-379 (2026-11-14 UTC)

Exact declared fork `240899ec` now initializes and passes independent-workspace
preflight. Failed runs `43635937453` and `43611678367` retained no changes to
recover; main contains the preceding recovery commits. Fresh focused fixtures
pass 53/53; full wrapper acceptance remains open.

Actual invocation membership resolves to a 2 GiB hard limit and 1500 MiB
`memory.high`, beneath a 10 GiB fleet hard limit. Node v24.22.2 reports an
887095296-byte default heap limit; a metadata-only 1280 MiB old-space probe
reports a 1442840576-byte heap limit. Neither proves build capacity. The snapshot
contains runtime peers, resident file/cache, reclaimable slab and swap accounting.
Do not treat all current usage as permanently resident, guaranteed reclaimable,
or exclusively owned by the build. Per-process heap limits do not bound the
aggregate pnpm/vp/build tree. Cumulative pressure counters establish no attribution.

**Loop improvement:** before a larger-heap retry, distinguish configured ceilings,
point-in-time accounting and measured workload peaks. Capture temporal scope and
ancestor resident/swap/pressure samples alongside child RSS; reserve terminal
cleanup/reporting time. A metadata-only heap probe is never a successful build.
No full retry or host-limit change was made: safe larger-heap acceptance remains
unestablished. See the [assessment](../.ai/runs/heymegabyte--megabyte.space-43655798370-1/codex-research.md).
No deployment, source pin, visual score or migration approval changed.


## 33. Official upstream resource identity refresh — fire-380 (2026-11-15 UTC)

Direct official fetch proves `ea926546` descends from last inventoried `2726e932`.
The complete incremental Git inventory contains 46 commits / 677 changed paths;
[research and inventory](../.ai/runs/heymegabyte--megabyte.space-43722249898-1/codex-research.md)
distinguish that coverage from targeted source review. No pin moved.

Stable vendor-scoped resource IDs now span policy, grants and connection/creation
selectors. Unresolved legacy restrictions block the vendor; compatibility adapters
may accept exact current patterns even where persisted-ID resolution is strict.
Acceptance must distinguish absent versus empty grants, renamed/unknown IDs,
account versus vendor catalogs and held-capability revocation. The range also adds
Overseer storage v7 freezing workspace-wide use grants to existing permanent gadgets;
require isolated upgrade/rollback and later-gadget noninheritance checks.

Lockfile/manifests, PagerDuty config and native test wiring changed. Prior candidate
receipts do not establish this candidate's install/build/test acceptance. Fresh local
fork/provenance/lease/bookkeeping fixtures pass 57/57; candidate suites were inspected
only. Full range review, wrapper capacity, migration approvals and runtime acceptance
remain open. No deployment or visual verification occurred.

**Loop improvement:** resolve policy identity separately from explicit compatibility
translation; exact-pattern fallback in one adapter does not authorize unknown-ID
fallback elsewhere. Require both account-scoped and vendor-wide catalog cases.


## 34. PagerDuty adoption boundary — fire-381 (2026-11-15 UTC)

Targeted review of official `ea926546` finds PagerDuty absent from the wrapper's
explicit integration list, so candidate adoption alone does not wire it. A
list-only addition would also omit its per-Worker BASE_URL, which defaults to
localhost; Workshop PUBLIC_BASE_URL does not configure this integration Worker.
[Research and source hashes](../.ai/runs/heymegabyte--megabyte.space-43754551155-1/codex-research.md)
record the source seams, v0 DO classes, configurator/test prerequisites, OAuth
write scopes and optional signed-webhook authority.

Before any approved integration evaluation, require explicit callback-origin
proof, generated config/build plus separate Node/workerd acceptance, delayed
action scope checks, and disconnect during in-flight delivery/failed hook cleanup.
Sequential disconnect fixtures do not establish held-capability revocation.
Candidate setup text does not authorize Access exceptions or credential changes.
Fresh wrapper provenance/lease/bookkeeping fixtures pass 57/57; candidate suites
were inspected only. No pin, production or visual score changed.

**Loop improvement:** distinguish vendor discovery, service wiring and per-vendor
origin configuration; each needs its own evidence before crediting integration.


## 35. Frozen sharing grants and rollback reader — fire-382 (2026-11-15 UTC)

Targeted official `ea926546` review confirms v6→v7 freezes workspace-wide use
links to permanent, non-pending gadget IDs. The candidate includes mock-storage
fixtures for empty/single/multiple sets, aliases, inactive grants, later-gadget
exclusion and transaction failure/retry; these were inspected, not executed.

Prior official `2726e932` reads only singular gadgetId and interprets its absence
as workspace-wide use, whereas the candidate may write plural gadgetIds. A
multi-gadget migrated link can therefore be interpreted more broadly by that
older reader. This source mismatch does not prove live downgrade execution;
require isolated acceptance with the exact intended rollback binary and state.
See [research and file digests](../.ai/runs/heymegabyte--megabyte.space-43777328184-1/codex-research.md).

**Loop improvement:** failed-transaction rollback and binary downgrade are separate
acceptance gates. Reopen migrated grants with the rollback reader and a later
created gadget; include redeemed/new keys and inactive-sharer reactivation before
crediting safe rollback. Helper-created aliases count as fixture coverage.
Fresh fork/provenance/lease/bookkeeping fixtures pass 57/57. Full wrapper,
candidate runtime, migration approval and visual acceptance remain open.
No pin, production identity, credential or visual score changed.
## 36. Upstream administrator inspection boundary — fire-383 (2026-11-18 UTC)

The official upstream main fetched at `ad7f4eec0d8e6ee4612748a6d76c8571540ab1ed` descends from `ea926546cc340da28acf0a0c4b10361acedf2ca6`: the incremental inventory is 26 commits / 327 changed paths, not a complete audit. A targeted [review](../.ai/runs/heymegabyte--megabyte.space-44257090773-1/codex-research.md) examined new admin workspace/user inspection and its wrapper boundary.

The candidate defaults a missing inspection cap to metadata; the current wrapper replaces Workshop variables without the candidate's inspection cap or retention floor. This is source evidence, not generated-config or live acceptance. Admin directory listings also remain unrecorded and visible when inspection is off; metadata can include user-authored content. Before adoption, decide the desired policy and prove generated variables across deployment paths, stale-KV and already-open-view behavior, audit failures, directory visibility and rollback. The candidate was not installed or tested and the pin was not moved.

**Loop improvement:** inspect the wrapper's replacement of upstream environment variables against new security defaults; an off inspection switch does not imply an audited or hidden directory. Track configuration, persisted choices and already-issued capabilities as separate acceptance boundaries.

## 37. Official Google integration increment — fire-384 (2026-11-18 UTC)

Official main `bda4de88` descends from the last inventoried `ad7f4eec`; the incremental range is one commit / 24 paths, not a complete security review. Targeted [research](../.ai/runs/heymegabyte--megabyte.space-44417693650-1/codex-research.md) identifies new quoted Chat snapshots and button links, and changes to Google error-body and refresh-failure handling. The wrapper already lists Google, but service listing is not proof of generated configuration or connected OAuth readiness. Candidate fixtures were inspected, not run; no candidate pin, production identity or visual acceptance changed.

**Loop improvement:** treat quoted data returned inside an authorized resource as a separate policy question, and distinguish a provider-code shape filter from evidence that logged values contain no sensitive data. Require fixture, workerd and real-provider acceptance separately before adoption.

## 38. Official upstream administrator writes — fire-385 (2026-11-22 UTC)

Official main `27888f04` descends from `bda4de88`; the complete incremental Git inventory is 19 commits / 235 changed paths, not a complete audit. Targeted [research](../.ai/runs/heymegabyte--megabyte.space-44920406971-1/codex-research.md) found a separate, default-off environment switch for administrative agent stops and workspace restarts. If enabled, an admin can invoke these without a second approval; workspace members receive no attribution. Audit records precede effects and therefore establish attempts, not outcomes. The current wrapper has no explicit setting; generated candidate configuration and runtime behavior remain unverified. Candidate tests were inspected, not executed; no pin or production setting changed.

**Loop improvement:** review write authority separately from inspection access, and reconcile audit attempts with authoritative effects, including interruptions and in-flight revocation. Require an explicit deployment decision and isolated runtime and client acceptance before adoption.

## 39. Official upstream 454584cd increment — fire-388 (2026-11-23 UTC)

Official main advertises `454584cd1cf322a281c02fbf284b897ebef7a700`; the complete
incremental Git inventory from the previously inventoried `27888f04` is 2 commits /
35 changed paths, not a complete audit. `git ls-remote` on heads+tags returned no tag
refs, so no release tag was visible to that query. The declared fork remains
uninitialized-in-gitlink terms at the unchanged pin `240899ec` and passed workspace
preflight; no pin decision follows from this inventory. See the
[research record](../.ai/runs/heymegabyte--megabyte.space-45172081230-1/codex-research.md).

Two source boundaries need isolated checks before adoption:

- **Drive folder shortcuts (#1262).** A folder connection may now follow a live shortcut
  among its direct children to a file or folder living elsewhere. Reads refetch and
  re-validate every saved edge plus each shortcut (root cannot be shortcut-reached; a
  shortcut must target the next folder and be a direct child of the previous one), a
  deleted or retargeted shortcut refuses the location, and writes do not follow shortcuts.
  This is a deliberate read-access widening for shared team folders; acceptance needs a
  shortcut to an unreadable target, revocation during an already-issued capability, and
  loop/repeat behavior separately from the candidate's own fixtures.
- **Google models over the Workers AI binding (#1250).** `HTTPS_ONLY_PROVIDERS`,
  `bindingFor()` and the admin `needsApiToken` signal are removed; every gateway provider
  uses `workers-binding.ai` when the binding transport is active, with only
  `CF_AI_GATEWAY_USE_BINDING=false` as the HTTPS opt-out. AI Gateway does not strip auth
  headers on binding requests, so gateway-routed Google handles set `x-goog-api-key: null`
  and strip the header the SDK appends. Acceptance needs the `x-goog-api-key` stripping on
  both transports, the `pi-ai`/`pi-agent-core` 1.6.0 dependency bump with its lockfile and
  workspace-manifest changes, workerd-level binding transport, and the missing-token case
  that the removed warning used to surface.

Recovery: run `45102702098`'s unpublished research record and its one-hunk loop
clarification on cgroup scope derivation are recovered verbatim and credited to that run.
Candidate fixtures were read, not executed; no candidate install, build, suite, workerd,
provider, browser or visual acceptance ran. No deployment, credential, scheduler or pin
change; migration approvals remain open.

**Loop improvement:** when a run is interrupted, separate recoverable artifacts (research
records, doc corrections) from acceptance claims — recovering the former never advances the
latter, and a recovered record's own limits travel with it.

## 40. Upstream increment `454584cd..aad703ec` (fire-389, source review)

The official compare endpoint reports three commits and 54 changed paths.
Official main advertised `aad703ec123e6b0c2d6ec01cc0d7bfe0f27d554c` with zero
tag refs returned. This inventory and the following focused review establish
candidate rehearsal scope. Runtime acceptance remains open.

| Commit | Candidate acceptance |
| --- | --- |
| `7f20c133` | Context sync queries Artifacts using a bare branch name. Confirm a collection previously emptied by the full-ref lookup is repopulated on the next sync. Cover a same-named branch and tag, a genuinely empty branch, and an ambiguous or unresolved response before accepting deletion behavior. The upstream change leaves the empty-tip branch of the sync logic in place. |
| `aad703ec` | Gadget focus adds a URL anchor and optional gadget-authored context to Workshop messages. Check workspace scoping, forwarded text handling, restoration after reload, and races between URL changes and frame replacement. Review external callers of `newChat()` and `sendChatMessage()` for the new options object. |
| `ba1c6ba8` | Retry adds guidance to the model after resume exhaustion. Check the abandoned-turn retry and ordinary retry separately, including failures before a model request completes. Workspace reset diagnosis remains open. |

Sources: [official comparison](https://github.com/cloudflare/cloudflare-os/compare/454584cd...aad703ec),
[Context sync](https://github.com/cloudflare/cloudflare-os/commit/7f20c133),
[gadget focus](https://github.com/cloudflare/cloudflare-os/commit/aad703ec),
[Retry](https://github.com/cloudflare/cloudflare-os/commit/ba1c6ba8).

## 41. Observer-sharing review at `2ca27fb0` (fire-390)

Official main advanced from `aad703ec` by two commits across 14 paths. No tag refs were advertised. The targeted [source review](../.ai/runs/heymegabyte--megabyte.space-45367954267-1/codex-research.md) covers representative paths through gadget bindings, enabled hooks and historical reads, plus vendor account defaults with per-resource overrides. Frozen dependency inputs are unchanged across this incremental range.

Before candidate adoption, reconcile the sharing composer with persisted view-only and live grants, including when removing a displayed path leaves another in-scope route. Verify path label exposure and lookup cost on shared graphs. Exercise one failed resource within a vendor group and check the per-connection choices and effective access after re-authentication. Candidate fixture execution and protected runtime acceptance remain open.


## 42. Gatekeeper capability teardown at `266dffed` (fire-391)

The official upstream increment from `2ca27fb0` contains four commits and 33
changed paths. Targeted [source review](../.ai/runs/heymegabyte--megabyte.space-45480324267-1/codex-research.md)
covers the Gatekeeper app rate limiter. Disposal rejects queued calls and calls
waiting to enter the underlying capability, refuses new calls and clears the
resume timer. Calls already received can still produce effects and settle.
The resource configurator uses reject mode and does not retain this disposal
callback. Its lifecycle requires separate acceptance.

Before selecting this candidate, verify teardown through the real Gatekeeper
app host, including outstanding calls and timer cleanup. Reconcile effects from
already received calls at the backend and verify the configurator lifecycle
separately. The browser and candidate fixtures remain unverified. The official
fetch policy, chat epoch folding and ambient connector changes remain open review.

## 43. Official upstream attachment and storage increment (fire-392)

The official `266dffed..b355717f` comparison lists six commits and 52 changed
paths. Review covered #1230's attachment admission, model replay and workspace
storage quotas. The other commits cover model catalog visibility, chat epoch
rows and display-row cleanup, pinned worktree reads, and protected-resource
list ordering and deduplication.

Keep candidate adoption on the backlog. A 100 MiB attachment can be stored
while exceeding the image/PDF replay budgets or the client history inline budget.
Rehearse streaming, download, history paging, compaction and provider refusal
separately. Near quota, reconcile concurrent and interrupted large-file writes
against SQLite usage, then confirm a refused agent turn still persists its error.
See the [source review](../.ai/runs/heymegabyte--megabyte.space-45541749036-1/codex-research.md)
for thresholds and outstanding review coverage.

## 44. Chat epoch and model replay at `b355717f` (fire-393)

Official HEAD is unchanged from §43. The [source review](../.ai/runs/heymegabyte--megabyte.space-45625166022-1/codex-research.md)
covers the two-stage epoch optimization and the release of display rows after
model context construction.

Reopen state after a merge and verify that the stored epoch points to the
persisted boundary row. Compare content and declared pins across the boundary,
including historical reads, migrated chats without epoch metadata, and a
restored snapshot. Exercise explicit compaction and model-pass retry separately
so clearing the in-memory array is tested against actual history reload and
durable prompts, tool steps and catalog events. Measure memory during those
passes before crediting the optimization. Candidate fixtures and protected
runtime acceptance remain open.

## 45. Worker bundle and source-map acceptance at `73919572` (fire-394)

The official comparison from `b355717f` reports seven commits and a capped
300-path listing. The [source review](../.ai/runs/heymegabyte--megabyte.space-45716432561-1/codex-research.md)
covers #1284. Its official release builder minifies ESM, checks for wide source
characters, and excludes source maps from release modules. Wrangler's direct
upload path can deliver maps using its own configuration.

For the candidate, inspect every generated Worker config, including the
starter-owned Workers. Rehearse uploads on an approved isolated identity and
verify symbolication for a known error against the observed Worker version.
For packaged releases, reconstruct the map with the exact build inputs and
require the rebuilt module SHA-256 to match the release manifest before using
it. The candidate pin and map delivery remain unverified.

## 46. Published fork pin `c3973908` (fire-395)

The declared fork served the exact wrapper gitlink, and the pinned checkout
passed workspace identity preflight. The [source review](../.ai/runs/heymegabyte--megabyte.space-45758093849-1/codex-research.md)
records a root frozen-install failure caused by the added workspace tooling
dependency. Reconcile the wrapper workspace and catalog with the pinned fork
before regenerating the root lockfile and running the wrapper dry-run.

For rolling backend upgrades, verify subscription recovery in a mounted
client after the backend gains the missing RPCs. Distinguish genuinely
unsupported methods from supported methods that reject with a matching
`TypeError`. The previous official candidate remains at `73919572`.
Production changes remain subject to ADR 0002.

## 47. Official Google Gatekeeper increment at `062d82c4` (fire-397)

An exact fetch from official upstream confirms two commits and 11 changed paths
after `73919572`, all in the Google Gatekeeper. The changes add selective Docs
run decoding and make waits for a Google token or retry pause interruptible.
Candidate rehearsal should cover Docs positional and list context as well as
cancellation during a shared mint, before certifying the Gmail and BigQuery
deadline behavior. See the [source review](../.ai/runs/heymegabyte--megabyte.space-46083970333-1/codex-research.md)
for the boundaries and test cases. The candidate has source evidence only.

## 48. Legacy fork packaged-release check (fire-398)

The pinned fork `c3973908` passes the exact-checkout preflight and both
frozen installs. Its release manifest suite exits 1 with 5 of 15 tests
passing. The manifest generator rejects the legacy Router's `flagship` key
before it can render the manifest. The standalone wrapper clones the Router
configuration and preserves that binding, so this fixture result applies
specifically to the packaged-release path.

Before selecting this fork for packaged releases, verify customer-account
Flagship provisioning or the Router's defaults without the binding, then
exercise the deploy-side renderer and golden fixture. See the
[fire-398 evidence](../.ai/runs/heymegabyte--megabyte.space-46110064266-1/codex-research.md).
The official candidate remains `062d82c4`; its acceptance is still open.

The retained fire-398 standalone wrapper log also reached a terminal failure.
The Workshop frontend build reported TypeScript errors, including callers
that still use the removed `listGadgets` method. This is a separate gate from
the packaged-release manifest. Both must pass independently before using a
reviewed fork revision for the legacy demo.

Fire 399 reproduced the packaged-release result after a fresh exact-pin
checkout and frozen fork install with pnpm 11.17.0. The source preflight
passed. The manifest suite again passed 5 of 15 tests and rejected the
Router's `flagship` key in the remaining 10.

## 49. Official Drive export increment at `c09a7f9a` (fire-400)

An exact upstream fetch found one commit across ten Google Gatekeeper paths
since `062d82c4`. It adds streaming native document exports and requires
explicit download permission for existing binary reads. Rehearse real
provider exports alongside delayed headers, stalled bodies, consumer
cancellation and binary-range regression. Check same-file approval in flight
against the returned revision metadata. See the
[fire-400 review](../.ai/runs/heymegabyte--megabyte.space-46193331391-1/codex-research.md).
The candidate remains under review. The legacy fork's manifest failure was
reproduced in a fresh exact-pin checkout with its locked parser dependency.

## 50. Official upstream `c09a7f9a..7b28386c` (fire-401)

An exact bounded fetch of the declared official remote resolves six commits
across 74 paths since the candidate `c09a7f9a`. The declared fork serves the
exact `c3973908` gitlink; the fork-only clone does not carry official candidate
SHAs until the `upstream` remote is added and fetched.

- `79084bb6` makes discarding a Doc edit or Chat action a no-op when the
  gatekeeper no longer holds the record, because an apply may already have
  reached Google and lost its reply. Rehearse apply → lost reply → reject: the
  overseer must not infer "nothing was written", and in-flight applies must
  still refuse rejection.
- `98a8ccec` adds approval-backed Drive renames behind a new `canRename`
  capability, reusing `oneLineFileName` with creation (256 UTF-16 units, no
  control or line separators), and reads `name` only for the one rename target.
  A rename is not fenced on the queuing account (like comments and edits);
  sharing and moves remain fenced. Rehearse an absent `canRename`, shortcut
  targets, and the minimized name read.
- `7b28386c` gates GitLab observer reads by project visibility, feature
  availability and confidential items: issues now carry `confidential`, notes
  `internal`/`confidential`, `isReadable` treats 403/404 as false, the test
  report moves to GraphQL `pipeline.testSuite(buildIds:)`, and `includeRetried`
  is removed from job lists. Rehearse confidential issue/note exclusion,
  disabled-feature 403 and private-project 404.
- `f192c360` refreshes auto-provisioned account metadata during app discovery,
  coalescing concurrent refreshes and re-reading admin config; failures log
  without response bodies. Disabled gatekeepers are filtered from the app list
  but not from the singleton reconciliation list.
- `1da0761d` suggests GPT-6.2 Sol and hides GPT-6.1 Sol; `99289cc7` stops
  re-attaching the focus chip to follow-up messages (frontend only).

Fresh in this fire: the pinned fork initialized at `c3973908`, the workspace
preflight matched the gitlink, `check-submodule-resolvable` fetched the pin
from its declared remote, and the focused script suite passed 141/141. No pin
move and no deployment; the full wrapper dry-run and protected acceptance
remain open. See the [fire-401 review](../.ai/runs/heymegabyte--megabyte.space-46539308147-1/codex-research.md).
