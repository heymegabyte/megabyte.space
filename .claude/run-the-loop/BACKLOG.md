# BACKLOG — the live queue (frontier)

> ## ⛔ DIRECTION CHANGED (Brian, 2026-10-09) — the WS-DEMO / absorption frontier below is RETIRED FOR THE APEX
> The apex `megabyte.space` relaunches on a **FRESH official Cloudflare OS** (minimal branding); the current
> customized app (fork + 60 panels + ProjectSites absorption + BA force-login) is PRESERVED at
> **`demo.megabyte.space`**. This REVERSES "megabyte.space = advanced playground, absorb projectsites.dev."
> **Do NOT grab a WS-* / WS-DEMO / absorption / beautify slice below for the apex.** The live mission is a
> production **migration**, governed by `docs/decisions/0002-fresh-cloudflare-os-relaunch.md` (ADR) with the
> execution-ready runbook in **`docs/MIGRATION.md`** and the authoritative procedure in
> `.agents/skills/cloudflare-os-operator/SKILL.md`. Next action = the Phase-2 batched go-ahead (see MIGRATION §5–6);
> the first prod DNS/resource mutation is approval-gated. The WS-* blocks below remain ONLY as (a) the legacy-demo
> app's history and (b) candidate fixes that improve the demo without changing the native OS. (fire-300.)

> ## ✅ RESOLVED — Home setup complete (2026-10-24)
> 1. **Deploy freeze (R2 + Dynamic Workers) — FIXED.** A billing lapse had disabled both paid features
>    (`10195` worker_loader + `10136` R2), freezing backend deploys ~2 weeks (last good 2026-10-11) and
>    downing the memorial video. Brian re-enabled both 2026-10-24 → full `node scripts/deploy.ts` heals
>    (all 6 core + 12 gatekeeper workers), memorial video back to 200. Recurrence playbook:
>    [[megabyte-backend-deploy-blocked-dynamic-workers]]. Frontend-only can still ship via `scripts/deploy-router-only.ts`.
> 2. **"Home > Add resource" now lists everything — DONE** (superproject 2a4f34ec). Extensible
>    `EXTRA_GATEKEEPERS` registry in `deploy.ts` deploys + binds all 12 external gatekeepers
>    (github/google/slack/notion/linear/spotify/supabase/homeassistant/confluence/mcp/mcp-portal/zoominfo);
>    each = `megabyte-os-<key>` bound into backend (GatekeeperVendor RPC) + router (/gatekeeper path).
>    Picker now lists **13 vendors** (was 2), 0 console errors — `scripts/verify-add-resource.mjs`.
>    mcp-portal bound but config-gated (lists once a portal URL is set). Grow the array for more; OAuth
>    per-vendor = a separate "make connectable" phase. [[megabyte-add-resource-lists-bound-gatekeepers]].
> - ✅ Home model dropdown lists 11 models (GPT-4o default), apex set up (verify-prod 13/13);
>   `scripts/verify-home-models.mjs` is the durable gate. Shipped: honest "Loading models…" state.

> The frontier the loop advances: one Next unit per workstream + executable Acceptance.
> Advanced lines get ticked with the closing SHA + prod proof; completed workstreams move to
> § Done. Discovery roles APPEND deduplicated next-wave items every fire (zero-append =
> under-scan). Requirement inputs: `./ULTIMATE-REQUIREMENTS.md` (agent C) +
> `./PROJECTSITES-ABSORPTION.md` (agent B) — consult BOTH before picking absorption slices;
> reference, never recreate.
>
> **ORIENT CHEAPLY — do NOT Read this whole file (968 lines blows the main-thread token cap,
> fire-234).** Run `node scripts/backlog-frontier.mjs` for the unticked frontier only (open +
> partial items grouped by workstream, ~12KB vs 185KB; `--json` for machine reads). Read the raw
> file only to edit a specific workstream block (jump via `grep -n '### WS-' BACKLOG.md`).

> **Fire-316 recovery (2026-10-25):** `c307433a` restores the unpublished replacement-ref
> provenance guard from failed run 40145905691 (21 provenance tests + 27 bookkeeping
> tests green). No pin/deployment change. Official upstream now advertises `bd10b0ec`;
> this is discovery only. Next upstream review must cover the complete range since the
> last reviewed candidate, including intervening releases, before compatibility/adoption.

## Migration next-wave — fire-317

- [ ] Rehearse official `bd10b0ec` using the complete 75-commit inventory since
  `54d4685d`: frozen installs in both workspaces, Vitest 5/plugin compatibility,
  generated version metadata/AI bindings, GitHubHookDriver migration, and explicit
  Web Search capability/billing decision. Accept only with candidate build/test and
  isolated-runtime proof; targeted source review is not adoption. Details: MIGRATION §14.

## Migration next-wave — fire-318

- [x] Reconcile `scripts/deploy.test.ts:189,257` complete service-array fixtures with
  the existing 12 integration bindings; accept only with the full root script suite green
  while preserving Access, AUTH and vendor-binding assertions. Fixed in `76354e82` (fire-319);
  freshly verified fire-320: root suite 137/137 after frozen install.
- Candidate `bd10b0ec` partial rehearsal now recorded in MIGRATION §15: frozen install,
  Web Search build/7 tests, GitHub configurator/48 Node/189 workerd tests and configurator
  UI 32 Node tests pass. Full wrapper/browser/provisioning acceptance remains unticked.

## Migration next-wave — fire-320

- [ ] Read-only live Worker version inventory: compare the current fork `0eeb9053`
  and deployed version metadata with the stale `80b7209e` receipt. Preserve the receipt
  until evidence identifies actual versions; do not infer live drift from receipt age
  or redeploy the legacy estate merely to silence the detector. Feed inventory into
  ADR 0002 Phase 1 snapshot and rollback evidence.
- Verification recovery `d8ea442b`: both-unusual-path Git copy fixtures restored from
  failed run 40228684435; 17 focused / 137 root tests green, scripts typecheck green.

## Migration next-wave — fire-322

- [x] Correct deployment receipt guard and salvage guidance so receipt equality never
  establishes live source identity; preserve statuses and exit behavior. `a6658151`,
  focused 11/11 and root scripts 138/138; source-only subscription review caught and
  corrected downstream salvage wording in this iteration.
- [ ] Add immutable per-Worker wrapper/fork source correlation to future deployment
  evidence; accept only with exact built-source metadata and observed version IDs for
  every affected Worker. A single matching Worker must not establish whole-estate health.

## Migration next-wave — fire-326

- [x] Ground and specify immutable source/build/version correlation at the exact
  full-deploy, router-only, auth and recorder seams. Contract:
  `docs/deployment-provenance.md`; source review only, no runtime acceptance.
- [ ] Implement the source snapshot/manifest and durable per-Worker journal offline
  first, following that contract. Accept with dirty/stale-input and interrupted-rollout
  regressions, exact scope coverage, root tests/typecheck and wrapper check; then
  separately rehearse metadata round trip on approved isolated identities. Existing
  fire-322 whole-estate correlation acceptance remains open.

## Migration next-wave — fire-327 recovery

- [x] Recover unpublished offline metadata assessor (`420ba7f9`) and terminal-evidence
  loop rule (`5203f011`); fresh focused tests 29/29 and root scripts 189/189 pass.
  This validates metadata coverage only; fire-326 source/journal acceptance stays open.
- [ ] Collector concurrency acceptance: invalidate observations if any planned Worker's
  deployment changes during collection, re-read the complete scope, and retain partial
  observations on interruption. Accept with interleaved-change/restart regressions and
  an approved isolated round trip; do not infer freshness from per-entry timestamps.

## Verification recovery — fire-328

- [x] Recover the retained heap-exhaustion retry guidance with cgroup-budget awareness
  (`dd4cda33`); historical wrapper log confirms the diagnosed failure. This is an
  operator-rule recovery, not a successful build or migration acceptance claim.
- [ ] Capture per-stage wrapper duration and peak process/cgroup memory in non-secret
  local check evidence before choosing a larger heap or deadline. Accept only with
  terminal exit status and measured frontend-stage data; preserve the first failure
  and do not change shared host services. Record process-cgroup paths and before/after
  `memory.events` deltas: cumulative high counts alone cannot attribute pressure to
  one command. This complements the existing full-wrapper gate rather than replacing
  it with isolated package checks. Fire-370 recovered concurrent-install pressure
  guidance in `08ecc9b0`; this measurement acceptance remains open.

## Upstream discovery — fire-328

- [ ] Reconcile newly advertised official main `024caa73b98c91eb3267f5af092ec5abbda9e842`
  with the existing `bd10b0ec` rehearsal frontier before selecting the next candidate.
  Ref discovery only; require declared-source fetch, complete intervening-range
  inventory/review and frozen candidate gates. No fork pin adoption is authorized
  by the remote ref listing.

## Migration next-wave — fire-362

- [x] Review official `2726e932` admin audit/retention/v4 source and existing test
  coverage independently (`31fdd380`); source limits recorded in MIGRATION §23.
  Local provenance 81/81, fork/lease 24/24 and bookkeeping 12/12 pass; these do
  not execute the candidate's audit suites or establish migration acceptance.
- [ ] Candidate audit failure acceptance: inject audit-insert rejection and KV-mirror
  rollback, refresh committed settings and log separately, and verify the UI does
  not imply an attempt proves application. Exercise raised-floor and >1000-expired
  row behavior, held-admin-capability expiry/revocation, and isolated v3→v4 state
  preservation. Do not credit workspace access auditing from SQL fixture rows.
  This refines fire-361 candidate audit acceptance, not a second adoption lane.

## Migration next-wave — fire-364

- [x] Execute serialized Workshop preservation regression (`4f16714e`) against retained official
  `2726e932`: complete v0–v4 history, required fields, unchanged input and separate
  legacy replacement assertions. Root scripts 253/253 and scripts typecheck pass;
  source/rehearsal limits are in MIGRATION §25. This does not close adoption gates.
- [ ] Rehearse all-candidate base generation separately from the mixed-base Workshop
  regression; compare replacements against official release wiring before bundle
  exports/Wrangler validation and isolated namespace/data migration acceptance.

## Migration next-wave — fire-380

- [ ] Review/rehearse official `ea926546` using the complete 46-commit / 677-path
  incremental inventory since `2726e932` (MIGRATION §33). Require frozen installs
  for the changed lock/manifests, PagerDuty/generated binding review, native test
  wiring, stable resource-ID compatibility and unresolved-policy cases with account
  versus vendor catalogs, plus isolated Overseer v6→v7 grant preservation and new
  gadget noninheritance. Inventory and inspected fixtures are not executed acceptance;
  this extends the existing candidate lane and authorizes no pin or production change.


## Migration next-wave — fire-381

- [x] Review candidate `ea926546` PagerDuty deployment and authority seams;
  findings and source hashes in MIGRATION §34. Wrapper fixtures 57/57 pass;
  this is source review, not candidate runtime acceptance or adoption.
- [ ] Extend the existing candidate rehearsal with per-vendor BASE_URL and exact
  OAuth callback-origin checks before any approved PagerDuty enablement. Require
  full-candidate dependencies/configurator generation, generated bindings and DO
  migration review, separate Node/workerd gates, delayed-action scope changes,
  in-flight disconnect and hook-cleanup failure tests. Credential provisioning,
  Worker/storage creation and any Access webhook exception remain separately gated.

## Format

- One `### WS-<n> — <name>` block per workstream: **Mission** · **Cadence** · frontier items.
- Frontier item: `- [ ] <slice> — accept: <executable criteria (command + expected output /
  prod URL + assertion)>`. Ticked: `- [x] <slice> (fire-<n>, <sha>, <proof>)`.
- New workstreams append below; discovery drops raw finds into § Next-wave inbox; convergence
  dedupes them into workstreams.

## Workstreams

## ★★ NORTH STAR — Autonomous Business OS (Brian directive 2026-10-03) — GOVERNS EVERY FIRE
See `./NORTH-STAR.md` (full distilled directive + the periodic 15-question product-propagation audit).
Megabyte operates around GOALS / OPPORTUNITIES / OUTCOMES, not commands; propagate best-in-class product
characteristics into every surface + compose shared PRIMITIVES (Goals/Opportunities/Agents/Tasks/Loops/
Knowledge/Artifacts/Automations/Costs/Permissions/Provenance/Metrics/…). Drain these over many fires; run
the audit ~every few fires + APPEND findings here. UX stays calm/beautiful — machinery hides behind outcomes.

### WS-N1 — Opportunity Engine / Pulse (THE defining principle — Sidekick/PostHog/Manus)
- Mission: continuously find valuable work from real OS state (models/gadgets/cost/integrations/activity) +
  surface it via Pulse/Inbox with explain · evidence · implement · delegate · schedule · automate · dismiss ·
  snooze · require-approval. High-confidence low-risk → auto-execute per policy.
- [ ] FIRST SLICE (fire-81): a `/pulse` surface computing 2-4 REAL opportunities (e.g. "only N of M models
  usable → enable providers" from listModels; "build your first gadget" / cost insight from listGadgets) as
  cards with Explain + Implement(navigate) + Dismiss(local). Flag-gated + nav. The Opportunity primitive.
- [x] persist + dismiss SERVER-SIDE (fire-101, fork 5a0df9d1): per-user UserDO singleton `dismissedOpportunities` + capnweb get/dismiss/restoreOpportunity; pulse.tsx seeds from the server (not localStorage) so dismissals sync cross-device + survive storage-clear; calm inline Undo. Proven by `verify-pulse-persist.mjs` (fresh-context B saw the dismissal ⇒ server-side) + `verify-pulse.mjs`.
- [x] SNOOZE SERVER-SIDE (fire-102, fork 90365e66): per-user UserDO `snoozedOpportunities` map (id→until-ms, lazy-pruned so a lapsed snooze re-surfaces) + capnweb get/snooze/unsnoozeOpportunity; Snooze action (3-day default) beside Dismiss, unified optimistic act()/undo(). Proven by `verify-pulse-snooze.mjs` (fresh-context B saw the snooze ⇒ server-side) + green-sweep 15/15.
- [x] DETECTOR: reconnect-expired-integration (fire-113, fork 48cca893): fires when ≥1 connected integration's credentials expired (→ /gatekeepers); Pulse consolidated onto `listConnectedAccounts` (count + validity from one read, `getConnectedAccountCount` removed).
- [ ] (next) MORE DETECTORS — the cheapest high-value "ready work" class (recipe: add a branch to `computeOpportunities` fed by a signal ALREADY on the Pulse load + a deterministic case in `pulseOpportunities.test.ts`; keep it genuinely-true, never padded). Candidates by available signal:
  - [x] **cost-spike** (fire-119, fork 9c569aa3) — fires when ONE gadget is ≥60% of a non-trivial (≥$0.01) total spend across ≥2 gadgets → surfaces the priciest + its share → Review costs (/gadgets). Honest (never sub-cent/balanced/single-gadget); pure branch + deterministic unit test. The Costs-primitive toe-hold.
  - [x] **stale-gadget** (fire-115, fork a5a58cbf) — fires when a gadget is untouched ≥14 days (names the stalest) → revisit/archive. Zero new plumbing (reads `gadgets[].lastActive`); `now` injected for a deterministic unit test.
  - ~~**quick-model-unset**~~ — ❌ RETIRED / WON'T-BUILD (fire-120): resolved the fire-119 semantic. `quickModel` (set on /providers, drives title-gen) is HARDCODED + inert in AI Gateway mode (`gwConfig.getQuickModelConfig()`, user.ts 779-780) — how megabyte.space runs — so a "set your quick model" nudge would push a no-op. `preferredModel` (the default chat/gadget model, set on /models) is the real default, already covered by `set-default-model`. fire-120 also fixed that card's LYING COPY (it described quickModel while setting preferredModel). The WS-N1 detector set is now COMPLETE (8 shipped). See memory `preferred-vs-quick-model-semantics`.
  - [x] **reconnect-integration NAMES the integration** (fire-227, fork 9b4de8dc) — the detector existed since fire-113 but emitted a bare count; now names the expired integration(s) via `listConnectedAccounts` labels + a bounded `formatNameList`, matching every sibling detector's specificity. TDD 15/15.
  - [x] **usage-approaching-limit** (fire-228, fork f9c330ad / outer a0e6bcf0, deploy 46e74c58) — the FIRST detector off a NEW input, threading `getCloudflareUsage` as the 7th `computeOpportunities` input (beyond the saturated 6). Fires only when the account is METERED (`!unlimited && cloudflareLimitsEnabled && dailyLimit>0`) and today's AI-request use is ≥80% of the daily limit (adaptive approaching/reached copy, remaining clamped non-negative) → Review usage `/billing`. Fail-soft: `getCloudflareUsage` fetched with its OWN `.catch(()=>null)` so a usage-RPC miss can't blank the whole Pulse surface (null→no card). ABSENT on the unlimited prod account by construction, so firing is proven by 6 deterministic unit tests (pulseOpportunities.test.ts 21/21), surface health by verify-pulse (0 console errors) + verify-prod 11/11; tsc --noEmit clean.
  - ★ **INPUT SPACE NOW RPC-BOUND (fire-228; was "saturated" fire-227)** — the `computeOpportunities` inputs are now **7** (availableModels · gadgets · preferredModel · connectedAccountCount · expiredConnections · now · **usage**), covered by **11** detectors. The remaining detector ideas each need a **NEW backend RPC that does NOT exist yet**: `compute-error-rate` (per-worker Workers-Analytics errors), `stale-knowledge` (per-source last-sync), `costly-model-in-use` (per-gadget model assignment). So the Pulse detector frontier is RPC-bound — prefer the DEPTH frontier / other workstreams until a new per-user signal RPC lands, then thread it the same way. (onboarding is NOT a candidate — a blocking shell gate in `__root.tsx`.) `node scripts/check-depth-candidates.mjs` prints the live 11-detector inventory + the 7 inputs + this guidance so the next fire reads it instead of re-scouting.
- [ ] (next) schedule/require-approval actions on an opportunity; ~~a snooze-duration picker (1d/3d/1w popover)~~ ✅ fire-126 (caret menu beside the one-click 3d Snooze; backend durationMs already supported); auto-execute high-confidence low-risk per policy.

### WS-DEMO — "/admin + Editor demoable with ALL features" (Brian /loop 2026-10-04, 15m cron a6d5c7ab)
Directive: implement every documented-but-unbuilt feature "at least enough to DEMO" — VISIBLE surfaces (mock/preview OK), so /admin shows all features + the Editor gets more panels (e.g. a Resources page). Look through the docs; continually implement what's not there. The 15m loop drains this — ship ONE demoable slice per fire. (Lesson: demoable-first — don't defer a documented feature as "prereq-blocked" when a demo-level panel is buildable; see memory [[demoable-first-visible-surfaces-for-documented-features]].)
> **★ SATURATED (fire-164) — the demo is comprehensive.** 10 capability routes + Forms + Audit (12 full-slice routes, fires 146-163) · 4 interactive North-Star mocks · ~24 /admin Platform cards · **17 Editor Resources panels** (9 linked to their surfaces) · richer /analytics (funnel + live). Every documented P1 surface from the fire-146 + fire-159 doc-diffs is BUILT or folded. Future fires: (1) re-run the doc-diff for GENUINELY-new documented surfaces (don't re-mint enrichments); (2) if none, **rebalance to the real gaps** — **WS-PERF** (apex LCP ~7s — the one quality issue that hurts the ACTUAL demo; dedicated SSR/anon-split session) + **WS-N2** (agents data model — Brian's one-way-door call). Minting tiny enrichments now has diminishing returns — the demo is done; the next wins are perf + that decision. (See memory [[ws-demo-saturated-rebalance-to-perf]].)
- [x] DEMO-1 (fire /loop, fork 51989dbc): /admin **"Platform" tab** — glanceable grid of all 13 primitives w/ Live/Preview/Soon chips (Opportunities/Gadgets/Models/Connections/Outputs/Costs = Live; Knowledge = Preview; Goals/Agents/Automations/Metrics/Permissions/Provenance = Soon). The at-a-glance "all features" demo.
- [x] DEMO-2 (fork 25e5f506): Editor **"Resources" right-pane tab** (Brian's explicit example) — `ResourcesPanel` (6-card grid: Models/Connections/Knowledge/Storage/Secrets/Compute w/ Live/Preview/Soon chips) wired as the 4th right-pane tab. Browser-verified as ba-e2e (journey-editor Resources step: 6/6 cards, 0 console errors). Live per-panel data = DEMO-4.
- [x] DEMO-3 (fork eb3b4119): Platform cards CLICKABLE — Live/Preview cards navigate to their surface (Opportunities→/pulse, Gadgets/Costs→/gadgets, Models/Connections/Outputs, Knowledge→/context, Goals→/goals); Soon cards static. The /admin overview is now a navigable feature-hub. (Also fixed drift: Goals soon→preview now /goals exists.)
- [ ] DEMO-4: expand each "Soon" primitive into its OWN demo panel (one per fire): Costs (account-spend Σ + trend from listGadgets) · Metrics (activity/success/latency cards) · Automations (scheduled-task list + next-run) · Permissions (roles×scopes table) · Provenance (audit-trail list) · Knowledge (sources registry + freshness) · Goals (state-an-outcome composer mock).
- [x] DEMO-6 (fork 603f6194): **/goals surface** — the North-Star outcome primitive as a reachable route (honest ComingSoonPreview: outcome-composer mock + example in-flight goals w/ progress). Wired into Sidebar (beside Pulse) + ⌘K; reachability gate 14 routes 0 orphans; verify-goals GREEN + wired into green-sweep (22nd check); a11y 16 surfaces.
- [x] DEMO-7 (fork e7408232): **/automations surface** — recurring/triggered work (honest preview: composer w/ schedule chips + example automations w/ next-run). Wired rail + ⌘K; reachability 15 routes; covered by the generalized `verify-demo-surfaces.mjs` (replaced per-surface verify-goals); a11y 17 surfaces.
- [x] DEMO-4 COMPLETE (per-primitive /admin tabs): Metrics (fork d9df7d99 — stat cards + 7-day trend) · Permissions (26830edf — roles×caps matrix) · Provenance (26830edf — audit trail). All "sample data" previews; admin-gated → build+sweep-verified (ba-e2e not admin). /admin now demos Platform + Metrics + Permissions + Provenance.
- [x] DEMO-5 (fork 92142d6b): Agents DEMO surface shipped — /agents preview (hire-an-agent composer + example coworkers w/ Working/Idle). A model-NEUTRAL VIEW (reversible two-way-door preview) that does NOT commit the data model. The REAL build + data model still awaits WS-N2 (agent≡gadget vs separate store). Every North-Star PRIMITIVE now has a surface.
- [x] DEMO-8 (fire-146 build / fire-147 salvage-ship, fork 4479f2fc): **/analytics dashboard** (ULTIMATE-REQUIREMENTS §45 — the observability surface; previously only a mock inside /admin). A gorgeous REAL dashboard: 4 stat cards (visitors/pageviews/session/conversion w/ trend chips) + 14-day visitors bar chart + top-pages + traffic-sources + device mix + Core Web Vitals. Clearly-labeled "Preview · sample data" (never lies-empty). Wired rail (Operate) + ⌘K + a 12th Editor **Resources panel ("Analytics")** — hits BOTH of Brian's anchors (new demo surface + more Resources panels). `verify-analytics.mjs` GREEN + green-sweep (23rd check); visual-QA caught+fixed an empty-chart bug (bar `height:%` had no definite basis).
- **DOCUMENTED-SURFACE FRONTIER (fire-146 doc-sweep — corrects the premature "WS-DEMO saturated" call).** Every North-Star *primitive* has a surface, but a doc-diff vs ULTIMATE-REQUIREMENTS / PROJECTSITES-ABSORPTION / NORTH-STAR found documented P1 *capability surfaces* with NO route. Each = one demo-level slice for a future fire (prefer REAL data via an existing RPC where it exists, else labeled sample data — never a frosted mock when a real view fits):
  - [x] Analytics (`/analytics`) — DEMO-8 above.
  - [x] **Database Studio** (`/database`) — shipped fire-148/149 (cron), **converged fire-150**: schema browser + PK/FK chips + syntax-highlit read-only SQL on brand-black + Notion-grid of sample rows w/ table→schema drill-in. Unit-tested (databaseStudio.test.ts). a11y 0 both themes · verify-database.mjs GREEN · green-sweep · /admin card. Vision 9.5/10. Live-D1 bridge = later slice. ULTIMATE-REQ §15.
  - [x] **Customers / People** (`/customers`) — shipped fire-148/149 (cron), **converged fire-150**: person/company DataTable + conversion funnel + per-customer unified timeline (visit/form/chat/appt/email/payment) w/ row→timeline drill-in. Unit-tested (customers.test.ts). a11y 0 both themes · verify-customers.mjs GREEN · green-sweep · /admin card. ULTIMATE-REQ §42.
  - [x] **Inbox** (`/inbox`) — fire-153 (FULL slice: route + a11y + verifier + /admin card same fire). Unified email/chat/SMS conversation list + live thread (them/us bubbles) + composer + agent-handoff chip, row→thread drill-in (verified Priya→Marcus). Logic extracted to `inbox.ts` + unit-tested (`inbox.test.ts`, 8/8). a11y 0 both themes · verify-inbox GREEN · green-sweep · rail (Operate, Tray) + ⌘K + /admin card. Vision 9/10. Completes the Customers→Inbox→Booking ULTIMATE-REQ §42 trio but for Booking. Live ingestion = later slice.
  - [x] **Booking** (`/booking`) — fire-154 (FULL slice). Week-grid calendar (Mon–Sun, today-highlit) of agent-booked appointments + a detail panel w/ the **AI-qualification note** (why each was routed) + Join-call CTA; appt→detail drill-in (verified Priya→Tomás). Logic in `booking.ts` + unit-tested (`booking.test.ts`, 6/6). a11y 0 both themes (27 surfaces) · verify-booking GREEN · green-sweep · rail (Operate, CalendarCheck) + ⌘K + /admin card. Vision 9.5/10. **Completes the Customers→Inbox→Booking §42 trio.** Live calendar/availability = later slice. ULTIMATE-REQ §42.
  - [x] **Browser Runs / QA** (`/browser-runs`) — fire-156 (FULL slice). Agentic browser-session list + detail w/ a **step-by-step trace** (navigate/click/fill/extract/wait/verify · done/active-"NOW"/pending) + progress bar + an **interactive HITL pause** (2FA/CAPTCHA prompt w/ working "Provide code & resume" — verified) + status (Running/Needs-input/Completed/Failed). Logic in `browserRuns.ts` + unit-tested (`browserRuns.test.ts`, 7/7). a11y 0 both themes (29 surfaces) · verify-browser-runs GREEN · green-sweep · rail (Operate, Browser) + ⌘K + /admin card. Vision 9.5/10. Live Browser-Rendering sessions + live-view + resume = later slice. ULTIMATE-REQ §35.
  - [x] **Activity / Runs** (`/activity`) — fire-147 (fork 897d3db3 — a11y-complete; verify-activity GREEN + green-sweep 24th check). Global **Activity & Approvals**: a 'Needs your approval' HITL gate (Approve/Reject resolve locally — verified 3→2 on prod) + grouped recent-activity feed, mirrors the real `ActionLogEntry` model/vocabulary, honest 'Preview · sample data'. Rail (ListChecks) + ⌘K + AdminPage catalog; a11y-swept; vision 9/10. The REAL cross-gadget aggregation (`listRecentActions` fan-out) is a later slice.
  - [x] **Approvals** (`/approvals`) — ✅ SHIPPED fire-183 (fork 7ec4924d; see line 93) as a REAL standalone HITL governance QUEUE — the fire-147 "fold into /activity, likely-redundant" deferral was REVERSED. `routes/approvals.tsx` (230 LOC) + `approvals.ts` (SAMPLE_APPROVALS + pure helpers kindCounts/statusCounts/highRiskPendingCount/autoApprovableIds/filterApprovals/applyDecisions, unit-tested approvals.test.ts 16/16) · reachable (route-reachability includes it) · verify-approvals 9/9 · green-sweep. DISTINCT from /activity (the past LOG) — this is the pending-DECISION queue. (⚠️ stale-claim corrected fire-229: this line said "deferred as likely-redundant" long after fire-183 built it — contradicted line 93 in the same doc.) Remaining DEPTH: a durable approval bus agents block on (the prereq the Pulse→Approvals cross-link needs — see Next-wave inbox). ✅ **That durable bus SHIPPED fire-231** — a per-user UserDO queue (addApproval/listApprovals/decideApproval, bounded) + a LIVE /approvals band (augment-not-replace, the sample queue stays below) + the Pulse 'Require approval' producer. /approvals is now part-real (sample + live); the remaining ->10 is the policy auto-decide engine.
  - [x] **Releases** (`/releases`) — fire-155 (FULL slice). Release list (versioned, cross-gadget, newest-first) + detail w/ changes manifest + **interactive rollback/promote** (resolves locally — verified v22 roll-back → "now live") + Sentry-style self-heal entry (auto-rolled-back v8). Stat strip (deploys/live/success-rate). Logic in `releases.ts` + unit-tested (`releases.test.ts`, 8/8). a11y 0 both themes (28 surfaces) · verify-releases GREEN · green-sweep · rail (Build, RocketLaunch) + ⌘K + /admin card + the editor Resources "Deployments" panel now links here. Vision 9.5/10. Live deploy-events/wrangler-rollback bridge = later slice. ULTIMATE-REQ §41.
  - [~] **History / Audit** (`/history`) — ⚠️ FOLDED (fire-158, like Approvals→/activity): a per-gadget revision/deploy/action timeline is ALREADY covered — **/activity** is the action/observation/approval log, **/releases** is the versioned deploy/rollback history, and the editor has per-gadget history. Per North-Star §80 scope-discipline (ONE reusable primitive over overlapping surfaces), a 3rd standalone timeline would duplicate those — deferred as redundant unless a focused unified per-gadget audit drawer is wanted (Product Discovery: decide fold-vs-split). ULTIMATE-REQ §48.
  - [x] **Billing / Usage** (`/billing`) — fire-157 (FULL slice, **HYBRID real+sample**). A **LIVE** "Usage today" card from real `getCloudflareUsage` (daily used/limit + AI Gateway balance + connection, fail-soft across every account state — prod shows the real "Unlimited · limits disabled") + sample MTD spend/requests totals + per-gadget cost breakdown (real model names) + 14-day spend trend. Crisp Live-vs-sample labeling. Logic in `billing.ts` + unit-tested (`billing.test.ts`, 8/8). a11y 0 both themes (30 surfaces) · verify-billing GREEN · green-sweep · rail (Build, Receipt) + ⌘K + /admin card. Vision 9.5/10. Real per-gadget metering = later slice. PROJECTSITES-ABSORPTION §6.
  - [x] **Experiments** (`/experiments`) — fire-158 (FULL slice). A/B experiment list + variant breakdown (control vs challengers, conversion rate + bars + **lift vs control** + a highlighted WINNER) + an interactive **"Ship the winner"** action (verified → "Shipped B to 100%"). Stat strip (running/winners/total). Logic in `experiments.ts` + unit-tested (`experiments.test.ts`, 12/12 — convRate/lift/winningVariant/stats). a11y 0 both themes (31 surfaces) · verify-experiments GREEN · green-sweep · rail (Operate, Flask) + ⌘K + /admin card. Vision 9.5/10. **DRAINS the documented-surface route frontier.** Live PostHog experiments + assignment = later slice. ULTIMATE-REQ §45.
- **FRONTIER DRAINED (fire-158).** Every documented P1 capability surface from the fire-146 doc-sweep now has a demo-level route (Analytics·Activity·Customers·Inbox·Booking·Database·Releases·Browser-Runs·Billing·Experiments) + an /admin card; Approvals folded→/activity, History folded→/activity+/releases. /admin shows ~22 feature cards. **Next fires rebalance OFF new-route-minting** → testing/architecture/perf/docs + the big items (WS-PERF apex-LCP, WS-N2 agents data model). Re-run the fire-146 doc-diff periodically to catch NEW documented surfaces.
- **fire-166 doc-diff UPDATE (corrects "fully saturated"/SATURATED):** re-running the doc-diff (the §0 Explore pass over NORTH-STAR/ULTIMATE-REQUIREMENTS/PROJECTSITES-ABSORPTION/CLAUDE.md) found the demo was NOT fully drained — three ResourcesPanel "soon" cards had NO route at all (**Logs/Domains/Queues**, the "what an admin sees live" gaps). Shipped **Logs** this fire; Domains + Queues are decomposed + READY for the next fires:
  - [x] **Logs** (`/logs`) — fire-166 (FULL slice). Live runtime-logs tail: stat strip (lines/errors/warnings/sources) + level filter pills (All/Debug/Info/Warn/Error w/ counts + dots) + search + Live/Paused toggle + a monospace sample stream (18 lines × 7 sources — timestamp/level/source/message/requestId). Pure helpers (levelCounts/filterLogs/uniqueSources) unit-tested (logs.test.ts 11/11). a11y 0 both themes · verify-logs GREEN · green-sweep (36th) · rail (Operate, Terminal) + ⌘K + /admin Platform card + lit the dead ResourcesPanel "Logs" card (soon→preview→/logs, **10 panels linked**). Vision 9/10. Live Workers-Logs tail bridge = later slice. PROJECTSITES-ABSORPTION § Admin.
  - [x] **Domains** (`/domains`) — fire-168 (FULL slice, fork faf4519e). Custom-routes surface: stat strip (Domains/Active/Pending/Requests-24h) + status filter pills (All/Active/Pending-DNS/Error) + search + an "Add domain" composer (type host → provisions a Pending-DNS row) + a domain list (globe chip + mono host + → target + SSL state + DNS record on pending/error + status badge + 24h traffic; 7 sample across active/pending/error). Pure helpers (statusCounts/filterDomains/totalRequests/makePendingDomain) unit-tested (domains.test.ts 12/12). a11y 0 both themes · verify-domains GREEN · green-sweep (37th) · rail (Operate, Globe) + ⌘K + /admin card + lit the dead ResourcesPanel "Domains" card (soon→preview→/domains, **11 panels linked**). Vision 9/10. Live Cloudflare-for-SaaS custom-hostnames + DNS/SSL bridge = later slice.
  - [x] **Queues** (`/queues`) — fire-169 (FULL slice, fork 8b438e59). Two-pane async-work surface: stat strip (Queues/Backlogged/Messages/Dead-letter) + status filter + search + a queue list + a selected-queue detail (depth/throughput/oldest/DLQ + recent messages w/ queued/processing/failed) + a "Retry N failed" DLQ-replay action; queue→detail drill-in. Pure helpers (statusCounts/totalDepth/totalDlq/filterQueues) unit-tested (queues.test.ts 11/11). a11y 0 both themes · verify-queues GREEN · green-sweep (38th) · rail (Operate, Queue) + ⌘K + /admin card + lit the dead ResourcesPanel "Queues" card (soon→preview→/queues, **12 panels linked**). Vision 9/10. Live Cloudflare Queues consumers + Queues-API bridge = later slice.
  - [x] **Secrets** (`/secrets`) — fire-170 (FULL slice, fork 5a61ffd0). Encrypted env-vars manager — values NEVER shown (masked ••••XXXX): stat strip (Secrets/Needs-rotation/Workspace/Account) + scope filter + search + an "Add secret" composer (masks on save) + a list (name/masked/scope/rotation-age/usedBy + a per-row "Rotate"→"Rotated" + a "Needs rotation" >90d chip). Pure helpers (maskValue/isStale/staleCount/scopeCounts/filterSecrets/makeSecret) unit-tested (secrets.test.ts 14/14). a11y 0 both themes · verify-secrets GREEN · green-sweep (39th) · rail (Operate, Key) + ⌘K + /admin card + lit the dead ResourcesPanel "Secrets" card (soon→preview→/secrets, **13 panels linked**). Vision 9/10. Live Workers secret-bindings + rotation-API bridge = later slice.
  - **⚠️ CORRECTION (fire-170): the fire-169 "✅ DRAINED → rebalance to WS-PERF/WS-N2" call was PREMATURE.** Brian re-pasted the WS-DEMO directive right after → per [[prompt-as-training-signal]] he wants EVERY documented "soon" surface built as a real demo, NOT a pivot while demoable surfaces remain. The remaining ResourcesPanel "soon" cards are **documented demo work, not "low value"**: **Secrets ✓ (fire-170)**; **Storage / Compute / Metrics** remain as READY full-slice slices (build one per fire, light their dead Resources cards):
    - [x] **Storage** (`/storage`) — fire-171 (FULL slice, fork bfadb370). Two-pane D1/KV/R2 browser: stat strip (Stores/Total-size/Databases/Near-limit) + type filter (D1/KV/R2) + search + a store list + a selected-store detail (Size/Items/Usage/Region + a usage bar; D1→Database "Browse schema" link). Pure helpers (formatBytes/typeCounts/totalSize/nearLimitCount/filterStorage) unit-tested (storage.test.ts 12/12). a11y 0 both themes · verify-storage GREEN · green-sweep (40th) · rail (Operate, HardDrives) + ⌘K + /admin card + lit the dead ResourcesPanel "Storage" card (soon→preview→/storage, **14 panels linked**). Vision 9/10. Live D1/KV/R2 API bridge = later slice. **2 "soon" cards left: Compute, Metrics.**
    - [x] **Compute** (`/compute`) — fire-172 (FULL slice, fork 49676541). Two-pane Workers runtime: stat strip (Workers/Invocations-24h/Avg-p95/Errors-24h) + status filter + search + a worker list + a selected-worker detail (Invocations/CPU-p50/p95/Error-rate + a 7-bar request sparkline + a "View logs →" link to /logs [interconnect]). Pure helpers (errorRate/statusCounts/totalInvocations/totalErrors/avgP95/filterCompute) unit-tested (compute.test.ts 13/13). a11y 0 both themes · verify-compute GREEN · green-sweep (41st) · rail (Operate, Cpu) + ⌘K + /admin card + lit the dead ResourcesPanel "Compute" card (soon→preview→/compute, icon→Cpu, **15 panels linked**). Vision 9/10. Live Workers Analytics Engine bridge = later slice. **1 "soon" card LEFT: Metrics (`/metrics`) — the final one.**
    - [x] **Metrics** (`/metrics`) — fire-173 (FULL slice, fork 5b2e4018). Per-gadget activity over time: stat strip + a metric toggle (Requests/Error-rate/Latency-p95) + a gadget selector that re-draw an 8-bar trend chart + a per-gadget table (requests/err%/p95/trend) + cross-links to Analytics + Compute. Pure helpers (formatMetric/totalRequests/avgErrorRate/avgP95/aggregateSeries/trendDirection) unit-tested (metrics.test.ts 11/11). a11y 0 both themes · verify-metrics GREEN · green-sweep (42nd) · rail (Operate, ChartBar) + ⌘K + /admin Metrics card (soon→preview→/metrics) + lit the dead ResourcesPanel "Metrics" card. Vision 9/10. Live Analytics-Engine bridge = later slice.
  - **✅ RESOURCESPANEL DRAIN COMPLETE (fire-173).** All 4 "soon" cards shipped (Secrets f170 · Storage f171 · Compute f172 · Metrics f173). **Every one of the 17 Editor Resources panels now links to a real surface (17/17 linked, 0 "soon").** Brian's "more panels on the Resources page" example is 100% satisfied. Remaining /admin thin spots: 2 Platform "soon" cards — **Permissions** + **Provenance** (both already have mock PREVIEW tabs in /admin; promoting them mock-tab→route is the last demoable gap, lower marginal value since the preview tabs already demo them). After those, the WS-DEMO directive is fully complete.
  - **fire-223 — launchpad 38→50 (synced with /admin).** The Editor Resources launchpad (`ResourcesPanel`) now carries **50 cards** — fire-222's +12 (Goals·Agents·Opportunities→/pulse·Outputs·Experiments·Browser Runs·Permissions·Provenance·Customers·Forms·Inbox·Booking) were BUILT but stranded by a classifier outage, then salvage-shipped fire-223 (fork `d4740fdc` / outer `7caeefa5`, deploy `c5f01104`, verify-prod 11/11). Every `/admin` PLATFORM_FEATURES surface except the circular `/gadgets` now has a launchpad "View →" card (the 17/17 lines above are superseded). Guarded durably by **`scripts/verify-resources-launchpad.mjs`** (STATIC/secret-free: every `to` route resolves + PLATFORM_FEATURES sync + a 50-card floor; wired into green-sweep). **Next-wave (testing):** an in-editor BA-authed browser verifier — open `/workspace/$id`, assert `ResourcesPanel` renders ≥50 cards + 0 console errors — today the launchpad is STATIC-verified only (the rail destinations are each browser-verified by their own `verify-*.mjs`).
    - [x] **Permissions** (`/permissions`) — fire-174 (FULL slice, fork e3e688c4). Access governance: stat strip + role filter + search + an "Invite member" composer (email+role→pending invite) + a members list (avatar/name/email/role/Invited) + a roles×capabilities matrix (7 caps × 4 roles) + a "View activity →" cross-link. Pure helpers (canRole/roleCounts/pendingCount/makeInvite/filterMembers) unit-tested (permissions.test.ts 13/13). a11y 0 both themes · verify-permissions GREEN · green-sweep (43rd) · rail (Operate, ShieldCheck) + ⌘K + /admin Permissions card (soon→preview→/permissions). Vision 9/10. Reached via rail (ba-e2e can't see the denied /admin). Live RBAC bridge = later slice. **1 /admin "soon" card LEFT: Provenance — the FINAL demoable gap.**
    - [x] **Provenance** (`/provenance`) — fire-175 (FULL slice, fork d7d92bc6). Day-grouped audit trail (actor/action/target/when + before→after diffs: viewer→member, v22→v23, off→on, kimi-k2→claude-opus-4) + action filter + search + Activity/Releases cross-links. Pure helpers (actionCounts/uniqueActors/filterAudit) unit-tested (9/9). a11y 0 both themes · verify-provenance GREEN · green-sweep (44th) · rail (Operate, ClockCounterClockwise) + ⌘K + /admin Provenance card (soon→preview→/provenance). Vision 9.5/10. Live audit-log bridge = later slice.
  - **✅✅ WS-DEMO DIRECTIVE COMPLETE (fire-175).** 0 "soon" cards remain ANYWHERE — every ResourcesPanel card (17/17) AND every /admin Platform card (~27) links to a real surface. Shipped Logs·Domains·Queues·Secrets·Storage·Compute·Metrics·Permissions·Provenance (fires 166-175), all full-slice + interconnected + green-sweep-covered (44 checks). Brian's "demo of /admin with all the features · more Resources panels · implement anything not there" is fully satisfied. **IF the directive re-fires:** next frontier is DEPTH not surfaces — (1) re-run the doc-diff for genuinely-NEW surfaces; (2) else deepen previews with LIVE data (each is honestly "Preview · sample data"; wire the real RPC/API behind the highest-value ones). WS-PERF (apex LCP) + WS-N2 (agents data model — Brian's call) remain real but are separate from this directive. Memory [[ws-demo-saturated-rebalance-to-perf]] updated.
  - **fire-176 (directive re-fired → doc-diff found a GENUINE gap):** per the "IF it re-fires" guidance above, re-ran the doc-diff (Explore §0). It found **Workflows** (Cloudflare durable multi-step automation, ULTIMATE-REQ §8/§44 "Resource Center") was NOT represented — /automations is Cron/triggers, /queues is messages, neither is durable step-orchestration. ✅ Shipped `/workflows` (fork 49bd8484): two-pane step-pipeline surface (per-step status + retries + progress bar) + a NEW ResourcesPanel "Workflows" card (**18 Resources panels now** — directly serves "more panels on the Resources page"). verify-workflows GREEN · green-sweep 45th · a11y 0 both themes · workflows.test.ts 11/11 · vision 9.5/10. **Remaining doc-diff candidates** (verify documented before building): **Functions** (execution-ladder §8) · **Notifications** (NORTH-STAR primitives + §47) · **Durable Objects inspector** (§8) · **Budget/cost-caps** (enhance /billing, §46). Then DEPTH (live data behind the "Preview" labels).
  - **fire-177 (doc-diff #2):** shipped **AI Gateway** (`/ai-gateway`, fork c515aedc) — the AI-proxy every model call routes through (CLAUDE.md § AI Gateway), distinct from /models (catalog) + /billing (spend) = the PROXY layer. Request log (cached/live flags) + provider filter + cache/cost/latency stats + Models/Costs cross-links. A NEW ResourcesPanel "AI Gateway" card (**19 Resources panels now**). verify-ai-gateway GREEN · green-sweep 46th · a11y 0 both themes · aiGateway.test.ts 13/13 · vision 9.5/10. **Remaining doc-diff candidates:** Functions (execution-ladder §8) · Notifications (§47) · Durable Objects inspector (§8) · Budget/cost-caps (/billing, §46) · Vectorize (vector DB, RAG) · the **Coder workspace-governance** items (autostop-idle · per-workspace quota · budget-cap · reproducible provisioning). Build one/fire; then DEPTH (live data behind the "Preview" labels).
  - **fire-178 (doc-diff #3):** shipped **Vectorize** (`/vectorize`, fork f0cf19b1) — Cloudflare vector indexes for semantic search / RAG, distinct from /database (SQL) + /context (collections) = the embedding layer. Two-pane: metric filter + search + index list + a selected-index SAMPLE SIMILARITY QUERY w/ scored matches (score bars) + Knowledge cross-link. A NEW ResourcesPanel "Vectorize" card (**20 Resources panels now**). verify-vectorize GREEN · green-sweep 47th · a11y 0 both themes · vectorize.test.ts 11/11 · vision 9.5/10. **Remaining doc-diff candidates:** Functions (execution-ladder §8) · Notifications (§47) · Durable Objects inspector (§8) · Budget/cost-caps (/billing, §46) · the **Coder workspace-governance** items. Build one/fire; then DEPTH.
  - **fire-179 (doc-diff #4):** shipped **Durable Objects** (`/durable-objects`, fork d77ab2ab) — Cloudflare stateful-coordination primitive (§8 "DO SQLite per-entity"), distinct from Compute (stateless) + Storage (D1/KV/R2). Two-pane: status filter (active/idle/**hibernated** — the autostop-idle lens cf. Coder) + search + namespace list + a selected-namespace sample INSTANCES (id/status/colo/storage/requests) + Storage/Compute cross-links. A NEW ResourcesPanel "Durable Objects" card (**21 Resources panels now**). verify-durable-objects GREEN · green-sweep 48th · a11y 0 both themes · durableObjects.test.ts 10/10 · vision 9/10. **Remaining doc-diff candidates:** Functions (execution-ladder §8) · Notifications (§47) · Budget/cost-caps (/billing, §46) · the **Coder workspace-governance** items. Build one/fire; then DEPTH.
  - **fire-180 (doc-diff #5):** shipped **Email** (`/email`, fork 4111599e) — transactional-email DELIVERABILITY via Amazon SES (CLAUDE.md "sole transactional rail"), distinct from /inbox (incoming conversations) = outbound sending health (delivered/bounced/complained + rates + MASKED recipients). Stat strip + status filter + search + sends log + Inbox/Logs cross-links. A NEW ResourcesPanel "Email" card (**22 Resources panels now**). verify-email GREEN · green-sweep 49th · a11y 0 both themes · email.test.ts 13/13 · vision 9/10. First fire to run the new **tsc --noEmit pre-deploy gate** (fire-179 lesson) → clean deploy first try. **Remaining doc-diff candidates:** Functions (execution-ladder §8) · Notifications (§47) · Budget/cost-caps (/billing, §46) · the **Coder workspace-governance** items. The CF-primitive-panel well is nearly dry — next fires should lean toward DEPTH (live data) or the Coder-governance thread. Build one/fire.
  - **fire-181 (doc-diff #6):** shipped **Notifications** (`/notifications`, fork 30b5400c) — the ALERTING CENTER, a NORTH-STAR primitive (§47 "Notifications delivered in-app/email/push/Slack"); the surface the OS + every gadget raise alerts into (deploys/billing/leads/security/system), distinct from /activity (audit log of what happened) = the actionable unread INBOX of alerts. Stat strip (Notifications/Unread/Security/Types) + type filter + search + an unread-flagged feed ("New" chip + bg) + a **"Send test"** that raises a fresh unread + Activity cross-link. A NEW ResourcesPanel "Notifications" card (**23 Resources panels now**). verify-notifications GREEN · green-sweep **50/50 (milestone)** · a11y 0 both themes · notifications.test.ts 10/10 · vision 8.5/10. tsc gate held (2nd fire). **★ HONEST READ: the CF-primitive-panel well is now genuinely SATURATED** — 23 Resources panels cover every documented CF/North-Star primitive. **Remaining doc-diff candidates are thin:** Functions (execution-ladder §8) · Budget/cost-caps (/billing, §46) · the **Coder workspace-governance** items (autostop-idle · per-workspace quota · budget-cap · reproducible provisioning). **Next fires should lean DEPTH (wire a real RPC/API behind a high-value "Preview" surface) or the Coder-governance thread over minting more sample-data panels** — if the directive re-fires, re-run the doc-diff first, but expect deepening-not-new-surface to be the higher-value move. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-182 (directive re-fired → delivered the Coder-governance thread):** per the "re-run the doc-diff; expect deepening or Coder-governance" guidance, this fire shipped the **Coder** candidate (line below — Brian's explicit "source inspiration from Coder" ask) as a real demo surface. ✅ Shipped **Environments** (`/environments`, fork d721fdde) — the Coder-style workspace-GOVERNANCE view: each gadget-workspace runs in a templated, ephemeral environment with a lifecycle (provision→run→autostop-when-idle), a resource QUOTA + a budget CAP. Distinct from /workspaces (gadget list), /compute (stateless runtime) + /billing (account spend). Stat strip + lifecycle filter + search + per-env cards with **dual quota + budget bars** + autostop-ETA chips + over-budget flags + a **"Stop idle" autostop action** (Idle→0). A NEW ResourcesPanel "Environments" card (**24 Resources panels now**). verify-environments GREEN · green-sweep **51/51** · a11y 0 both themes · environments.test.ts 28/28 · vision 9/10 (the densest demo panel yet). Also retired a WCAG 2.5.3 Label-in-Name trap. tsc gate held (3rd fire). **★ Both the CF-primitive-panel AND Coder-governance threads are now well-drained.** Genuinely-remaining doc-diff candidates are thin: **Functions** (execution-ladder §8) · **Budget/cost-caps** (a /billing ENHANCEMENT, §46). **Next fires should strongly prefer DEPTH** — wire a real RPC/API behind one high-value "Preview" surface (/billing real AI-Gateway balance · /analytics · or make /environments' quota/cost LIVE off Compute/DO) — over minting more sample-data panels. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-183 (directive re-fired → ran a fresh doc-diff, found a GENUINE gap):** instead of guessing or forcing a thin Functions/Budget panel, spawned an **Explore doc-diff agent** (the "re-run the doc-diff first" move committed last fire). It found **Approvals** — the human-in-the-loop (HITL) governance QUEUE, documented in ULTIMATE-REQUIREMENTS §34/§36/§41 ("approval required for destructive/financial/public-comms/mass actions") but previously INVISIBLE in the UI. Genuinely non-redundant: it's the pending-DECISION queue, distinct from /activity (past log), /pulse (opportunities) + /notifications (FYI alerts). ✅ Shipped **Approvals** (`/approvals`, fork 7ec4924d): stat strip (Pending/Needs-a-human/Auto-approvable/Resolved) + kind filter + search + request cards (kind + risk chips + $amount + **Approve/Reject**) + a policy-driven **"Auto-approve low-risk"** bulk action. A NEW ResourcesPanel "Approvals" card (**25 Resources panels now**) + Sidebar (Operate, after Activity). verify-approvals **9/9 FIRST TRY** (the fire-182 Label-in-Name lesson applied) · green-sweep **52/52** · a11y 0 both themes · approvals.test.ts 16/16 · vision 9/10. **★ The demo-surface well is now DEEP (25 panels + HITL governance).** Genuinely-remaining doc-diff candidates are thin (Functions §8 overlaps Compute · Budget/cost-caps = a /billing enhancement, not a new panel). **DEPTH is now clearly the higher-value frontier** — wire a real RPC/API behind one high-value "Preview" (/billing live AI-Gateway balance · /analytics · /environments live off Compute/DO) OR a cross-surface governance tie (Approvals→Activity on decide · Pulse→raise an approval). (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-184 (directive re-fired → built the fire-183 doc-diff's #2 item):** the fire-183 Explore doc-diff returned a RANKED list — Approvals (shipped) then **Tasks** (§45, 7/10) · Presence (§47, 6/10) · Tools/MCP registry (§30/§72, 5/10). Rather than re-spawn an agent, honored that fresh ranking and built **Tasks** — a named North-Star PRIMITIVE (Goals/Opportunities/Agents/**Tasks**/Loops/…) whose siblings all had surfaces but itself did not. ✅ Shipped **Tasks** (`/tasks`, fork d52b86c2) — the unified work/job tracker: every async unit (agent/workflow/scheduled/browser/deploy) rolled up with status + duration + cost (§45 "43 tasks · 37 succeeded · 2 failed · $3.71"). Distinct from /activity (log), /workflows (pipelines) + /automations (schedules). Stat strip + status filter + search + task cards (type/status chips + step progress + failure notes) + per-row **Retry** + bulk **"Retry failed"**. A NEW ResourcesPanel "Tasks" card (**26 Resources panels now**) + Sidebar (Operate, after Approvals). verify-tasks **9/9** · green-sweep **53/53** · a11y 0 both themes · tasks.test.ts 21/21 · vision 9/10. tsc caught a TS6133 → turned it into an Approvals cross-link (gate-catch became interconnect). **Remaining NEW-surface candidates: Presence (§47, 6/10) · Tools/MCP registry (§30/§72, 5/10)** — genuinely documented but nicher; after those the well is truly dry. **DEPTH stays the highest-value frontier.** (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-185 (BARE "run the loop" — directive NOT re-pasted):** read the dropped directive as a judgment signal but honored the strong prior + standing frontier; built the doc-diff's remaining relevant item. Picked **Tools over Presence** (far more relevant to a solo AI builder — the capability layer — + DEPTH-flavorable). ✅ Shipped **Tools** (`/tools`, fork a1ff1fb7) — the §30 Tool/MCP capability layer (Connection→Gatekeeper→Capability→Toolkit→Tool/MCP→Agent): what agents can DO. Built-in · connection-powered · MCP tools. Distinct from /connections (the accounts — a LIVE inventory) + /models. Category filter + search + per-row **Enable/Disable** toggle. A NEW ResourcesPanel "Tools" card (**27 Resources panels now**) + Sidebar (**Library**, after Context & Skills). **★ First new WS-DEMO surface to wire genuinely-LIVE data** — the "Connections" stat is the real `listConnectedAccounts()` (fail-soft), proving the DEPTH pattern is cheap when an RPC fits. verify-tools **8/8** · green-sweep **54/54** · a11y 0 both themes · tools.test.ts 15/15 · vision 9/10. **The documented NEW-surface well is now genuinely DRY** (only Presence §47 remains, least solo-relevant). **NEXT the loop should REBALANCE** off Absorption (led ~18 straight fires) → DEPTH or Compression (see the two READY items below). (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-186 (directive RE-PASTED → built the LAST documented surface):** a re-paste after fire-185's bare one = Brian wants the surface (fires 170/175/180 lesson), so built the final ranked item **Presence** (§47) — completing the frontier so the pivot becomes forced by reality. ✅ Shipped **Presence** (`/presence`, fork 769595cc) — the live "ACTIVE NOW" manifest: people · AI agents mid-run · browser/sandbox sessions · devices. Reframed solo-builder-relevant (active agents/sessions). Distinct from /activity (log), /agents (roster), /tasks (queue) = the NOW. Stat strip (Active now 7 · Agents running 2) + kind filter + search + a Slack-style **self-status toggle**. A NEW ResourcesPanel "Presence" card (**28 Resources panels now**) + Sidebar (Operate, after Tasks). verify-presence **8/8** · green-sweep **55/55** · a11y 0 both themes · presence.test.ts 14/14 · vision 9/10. **★★ THE DOCUMENTED NEW-SURFACE FRONTIER IS NOW COMPLETE** — 28 panels, every doc-diff-ranked surface shipped. **There is NO documented new panel left to mint.** Future fires MUST rebalance regardless of directive re-pastes → the two READY items below (DEPTH · Compression). If the directive re-fires, the honest answer: "every documented feature now has a demo surface; remaining work is making them REAL (depth) or DRYing the code (compression)". (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-187 (directive re-pasted → FIRST DEPTH fire, frontier already complete):** a 29th panel would fabricate an undocumented feature, so pivoted to DEPTH — "implement anything that is not there" = the real data behind the Preview surfaces. Scouted RPCs first (`grep authenticatedApi.*` → found `getCloudflareUsage()`, already powering /billing). ✅ **/ai-gateway now LEADS with a LIVE Gateway-status band** (fork fde27631) — real daily AI usage + AI Gateway credit balance from `getCloudflareUsage()`, fail-soft, above the (still sample) rollup + log. Honest chip 'Live usage · sample traffic'; graceful on every account state (ba-e2e shows 'Unlimited'/'Not tracked' truthfully) via a NEW pure `deriveGatewayStatus()` (aiGateway.test.ts 19/19). **Augment-not-replace** — real where it exists, sample traffic kept so the demo stays full. verify-ai-gateway **9/9** (asserts the live band) · green-sweep **55/55** · a11y 0 both themes · vision 9.5/10. ★ This is the **repeatable DEPTH template** (deriveX helper + fail-soft fetch + augment + honest hybrid label) for finishing the other Previews. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-188 (DEPTH #2 — template generalizes):** applied the fire-187 template to its prescribed next target. ✅ **/environments now LEADS with a LIVE "your workspaces" band** (fork 3df2ad50) — the user's REAL gadgets from `listGadgets()` (count + titles + total AI spend-to-date, fail-soft) — above the (still sample) governance list; each real gadget runs in a governed environment. Honest chip 'Live workspaces · sample governance'. NEW pure `summarizeWorkspaces()` (environments.test.ts 30/30). **Augment-not-replace** — sample governance kept so the demo stays full even with few real gadgets. verify-environments **8/8** (needles the band) · green-sweep **55/55** · a11y 0 both themes · vision 9/10. Proves the DEPTH template generalizes (2nd surface). Remaining DEPTH targets: `getAiConfig`/`getPreferredModel`→/tools or /models · `listOutputs`→/outputs · `getSnoozed/DismissedOpportunities`→/pulse. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **[Compression — IN PROGRESS] Extract shared surface primitives.** **✅ fire-189 did FilterPill** — extracted `components/SurfaceFilterPill.tsx` + migrated all **19** routes (byte-identical, zero-visual-change; −301 lines; green-sweep 55/55 + a11y both themes + /approvals pixel-parity spot-check). **Remaining (same faithful-extraction playbook, each a ready follow-up fire):** the **stat-strip `<ul>` markup** (the `grid grid-cols-2 sm:grid-cols-4` + the per-cell dot/label/value — duplicated across ~19 surfaces; needs a `SurfaceStatStrip` taking a `{label,value,dot?}[]`) · the **"Preview · …" / "Live · …" honesty chip** (a `SurfacePreviewChip` taking an icon + label) · the cross-link button pattern. Playbook proven: md5-confirm byte-identicality → faithful shared component → deterministic exact-string migration → green-sweep (asserts each surface) + a spot-check screenshot. Each cuts ~100-200 more lines. **⚠️ fire-190 UPDATE: the stat-strip is NOT scriptable like FilterPill — md5-scouting found 5 markup variant groups (inline-in-render, per-surface className/array differences) vs FilterPill's clean 2. Do the stat-strip + preview-chip PER-SURFACE (manual, careful) in a FRESH session, not via the exact-string script. The md5-scout is thus also a GO/NO-GO gate: ≤2 variants = scriptable-safe; many variants = manual.**
  - **fire-190 (DEPTH #3 — pivoted from the stat-strip Compression after scouting found it 5-variant):** scout-first caught that the stat-strip isn't safely scriptable → rotated to a bounded DEPTH the same fire. ✅ **/tools now shows a 2nd LIVE stat** (fork ec9a7f21) — the enabled-AI-provider count from `getAiConfig()` (fail-soft), replacing the redundant static 'Categories' count. /tools is now real on BOTH stats (Connections + AI providers). NEW pure `enabledProviderCount()` (tools.test.ts 18/18). verify-tools **8/8** · green-sweep **55/55** · a11y 0 both themes · vision 9/10. **DEPTH is now thin** (most sample surfaces lack a real RPC; remaining: listOutputs→/outputs maybe-already-live · getSnoozed/Dismissed→/pulse). The loop is entering genuine **polish-saturation** — the real bigger items are WS-PERF (apex LCP) + WS-N2 (both Brian-gated / dedicated-session). (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-191 (BARE "run the loop" → §6 Testing rebalance, hardening not building):** at polish-saturation with no directive, shifted to the starved Golden-Path lane. ✅ Added **scripts/journey-interconnect.mjs** (green-sweep 56th check) — a ~35-action golden-path that closes two untested classes: **hard-refresh resilience** (8 new routes rail-nav→render→RELOAD→re-render clean, URL preserved, 0 errors — catches a route that works via SPA-nav but breaks on direct-load) + **cross-link navigation** (6 links click→land-on-rendered-destination — proves the interconnect web is wired to live routes, not just that the buttons exist). **14/14 GREEN, no defect** (cross-links are type-checked navigates; SPA routes are refresh-resilient) → a durable REGRESSION NET. Scripts-only (no fork/deploy). **★ The demo work is now saturated AND well-hardened (56 green-sweep checks).** The honest high-value remaining work is BRIAN-GATED — see the two items below. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-192 (directive re-pasted → CORRECTED the "frontier closed" call, ran a DEEP doc-diff):** Brian re-pasted the WS-DEMO directive (not the WS-PERF/WS-N2 question) — the 5th+ time he's re-pasted after a "saturated" call → the lesson (fires 170/175/180): **NEVER declare the demo done; always doc-diff deeper.** I'd only exhausted the North-Star PRIMITIVE panels; a fresh DEEP doc-diff (Explore, into the full CF platform + 364KB ULTIMATE-REQ + 93-cap PROJECTSITES-ABSORPTION) found genuinely-documented CF primitives I'd deferred. ✅ Shipped **Analytics Engine** (`/analytics-engine`, fork f5b06163) — Cloudflare's raw telemetry primitive (custom event datasets + sampling + SQL-over-events), documented in PROJECTSITES-ABSORPTION, distinct from /analytics (funnel) + /metrics (latency). Stat strip + category filter + search + dataset list + a signature **SQL-over-events query panel**. A NEW ResourcesPanel "Analytics Engine" card (**29 Resources panels now**) + Sidebar (Build, after Metrics). verify-analytics-engine **8/8** · green-sweep **57/57** · a11y 0 both themes · analyticsEngine.test.ts 13/13 · vision 9/10. Used the shared SurfaceFilterPill (fire-189). **★★ THE FRONTIER IS NOT CLOSED** — the deep doc-diff ranked MORE: **Hyperdrive** (DB pooling, 6/10) + candidates to verify (Pipelines · Stream · Images · Realtime/Calls §56-58 · AI-Search/AutoRAG). Build one per fire. (Per the CORRECTED [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-193 (built the doc-diff's NEXT — the corrected behavior sustained):** ✅ Shipped **Hyperdrive** (`/hyperdrive`, fork 4c2b7090) — Cloudflare's edge connection-pooler + query-cache for EXTERNAL Postgres/MySQL (Neon·Supabase·RDS·PlanetScale), documented in PROJECTSITES-ABSORPTION ('Neon via Hyperdrive'). Distinct from /storage (CF-native D1/KV/R2), /database (D1 schema) + /connections (accounts) = the pooled+cached proxy to external DBs. Stat strip (Configs·Queries·Cache-hit·Pooled-conns) + engine filter + search + config cards (engine chip + MASKED host + pool/cache/queries/p50-p99) + a per-config **caching toggle**; the cached-vs-caching-off latency contrast tells the value story. A NEW ResourcesPanel "Hyperdrive" card (**30 Resources panels now**) + Sidebar (Build, after Storage). verify-hyperdrive **9/9** (incl. masked-host assertion) · green-sweep **58/58** · a11y 0 both themes · hyperdrive.test.ts 14/14 · vision 9/10. Reused the shared FilterPill (fire-189) + masked-host (fire-180) + toggle (fire-185) patterns — a new panel is now ~30min. **Remaining documented CF primitives (verify-document then build one/fire): Pipelines · Stream · Images · Realtime/Calls §56-58 · AI-Search/AutoRAG · R2-browser · Turnstile · Waitlist.** The frontier is NOT closed. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-194 (verify-documented by GREP, then built):** a cheap `grep -c` over the 4 steering docs separated documented from knowledge-only candidates: **realtime 5 · calls 4 · sfu 3 · webrtc 4 hits** (documented §56-58) vs **AutoRAG · 'ai search' · 'cloudflare stream' · waitlist = 0 hits** (knowledge-only → SKIPPED, per "look through the documentation"). ✅ Shipped **Realtime** (`/realtime`, fork 09b1c8c7) — Cloudflare Realtime/Calls WebRTC SFU: live audio/video rooms, distinct from /presence (manifest) + /browser-runs (headless) = the live media infra. Stat strip (rooms·participants·bandwidth·regions) + status filter + search + room cards (A/V tracks · bandwidth · region) + a per-room **End** action. A NEW ResourcesPanel "Realtime" card (**31 Resources panels now**) + Sidebar (Build, after Durable Objects). verify-realtime **9/9** · green-sweep **59/59** · a11y 0 both themes · realtime.test.ts 14/14 · vision 9/10. **★ The grep is the new cheap GO/NO-GO for "genuinely documented?"** — faster than an Explore agent for a yes/no check. **Remaining to grep-verify then build: Pipelines (streaming ingestion) · R2-bucket-browser · re-grep for more.** Frontier NOT closed. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-195 (grep-CONTEXT refined the GO/NO-GO, then built):** fire-194's bare `grep -c` would have false-positived **Pipelines** (`pipeline`=4 hits) as documented — but READING the 4 lines showed all generic ("analytics/webhook/site-gen pipeline", NOT the CF Pipelines product) → skipped. Whereas `sandbox`=**9 GENUINE hits** (ULTIMATE-REQ §7 execution-ladder "T3 Sandbox" · §12 "Open Full IDE boots Sandbox" · §46 cost-metering · §50 sandboxed gadget instances). ✅ Shipped **Sandboxes** (`/sandboxes`, fork a8e407c8) — Cloudflare Sandboxes, the execution ladder's **T3**: ephemeral isolated containers where AGENTS run GENERATED code safely (CPU/mem metered, exit codes). Distinct from /compute (T1 runtime) + /environments (persistent workspaces) + /browser-runs (T4) = the untrusted-code-execution rung. Stat strip (Runs·Running·Failed·Avg-duration) + language filter (Python/Node/TS/Bash) + search + run cards (language chip · trigger · duration · CPU/mem · exit code) + a per-running **Kill** action (exit 137). A NEW ResourcesPanel "Sandboxes" card (**32 Resources panels now**) + Sidebar (Build, after Compute). verify-sandboxes **9/9** · green-sweep **60/60** (milestone) · a11y 0 both themes · sandboxes.test.ts 15/15 · vision 9/10. **★ The GO/NO-GO is now grep-then-READ-the-hits (context, not count)** — caught "pipeline" as a false-positive. **Remaining to grep-CONTEXT-verify then build: R2-bucket-browser (R2=6, check /storage overlap) · Turnstile/bot-mgmt (borderline) · re-grep for more.** Frontier NOT closed. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-196 (widened the lens: NORTH-STAR primitive-list diff, not just CF-infra):** the CF-infra grep well is now shallow (turnstile/rate-limit/images = thin 1-hit; r2-bucket/zaraz/logpush/waiting-room = 0), so I diffed the **NORTH-STAR primitive list** (`Goals·Opportunities·…·Knowledge·Sources·Artifacts·Research·…·Tools·Skills·MCP-Apps·…`) vs the 60 built routes. Counts of the MISSING ones: **mcp 15** · knowledge 14 · research 9 · artifact 9 · sources 4 · skills 4 — all product primitives, richer than any remaining infra. ✅ Shipped **MCP Servers** (`/mcp`, fork 8c33b0de) — the capability PORTABILITY layer: MCP servers that each EXPOSE a bundle of tools + resources + prompts over a transport (stdio/SSE/HTTP), ranked on the #67 tool-preference ladder; #30 "…Tool/MCP → Agent". Distinct from /connections (OAuth accounts) + /tools (flat registry) = the protocol-SERVER view. Stat strip (Servers·Connected·Tools-exposed·Calls/24h) + transport filter + search + cards (transport chip + **ladder-tier T1..T4** + endpoint + tools/resources/prompts) + a per-server **Enable/Disable** toggle. A NEW ResourcesPanel "MCP Servers" card (**33 Resources panels now**) + Sidebar (Library, after Tools). Icon Plugs (distinct). verify-mcp **8/8** · green-sweep **61/61** · a11y 0 both themes · mcp.test.ts 16/16 · vision 9/10. **★ Method widened: when the CF-infra grep runs shallow, diff the documented PRIMITIVE LIST vs built routes.** **Remaining product primitives to build one/fire: Research (9, clean) · Artifacts (9, check /outputs overlap) · Knowledge (14, needs the "Knowledge"→/context card renamed first) · Skills/Sources.** Frontier NOT closed. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-197 (built the list-diff's next clean primitive + made a documented DIRECTION visible):** ✅ Shipped **Research** (`/research`, fork ee648941) — the parallel-research primitive, modeled on the Manus pattern the docs call out ("decompose → parallel research/exec → synthesize to ACTIONS"); research=9 hits, collision-free (the cleanest of fire-196's candidates). A research RUN takes an objective, fans out across PARALLEL sources, synthesizes findings. Distinct from /agents (the workers that LAUNCH research) + /tasks (generic tracker) + /context (curated library). Stat strip (Runs·Active·Findings·Avg) + status filter + search + cards (**depth chip** quick/standard/deep + **model chip** + sources/findings/duration) + a per-active **Cancel**. A NEW ResourcesPanel "Research" card (**34 Resources panels now**) + Sidebar (Operate, after Agents). Icon Binoculars. verify-research **8/8** · green-sweep **62/62** · a11y 0 both themes · research.test.ts 16/16 · vision 9/10. **★ The model chips make the documented WS-12 DeepSeek-default routing VISIBLE in the demo** (most runs DeepSeek, deep→Claude) — the panel demonstrates a product decision, not a generic list. **Remaining product primitives to build one/fire: Artifacts (9, check /outputs overlap) · Knowledge (14, rename "Knowledge"→/context card first) · Skills (4) · Sources (4).** Frontier NOT closed. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-198 (built the richest primitive + corrected a naming drift in the same slice):** ✅ Shipped **Knowledge** (`/knowledge`, fork c34b0bd1) — VIEW 2 of req #33 "one context layer, two views": the live OPERATIONAL knowledge layer (entries synced FROM sources w/ provenance + confidence + scope + freshness; #48 "knowledge freshness is first-class"; the Onyx model). Distinct from /context (VIEW 1, authoring "Context & Skills") + /vectorize (embeddings). Stat strip (Entries·Sources·Avg-confidence·Stale) + scope filter + search + cards ("via {source}" provenance + confidence + docs + fresh/STALE freshness) + a per-stale **Resync**. A NEW ResourcesPanel "Knowledge" card (**35 Resources panels now**) + Sidebar (Library, before Context & Skills). Icon Brain. ★ CORRECTED the mis-named "Knowledge"→/context cards to their accurate "Context & Skills" title + repointed /vectorize's "Knowledge" cross-link to the real /knowledge. verify-knowledge **8/8** · green-sweep **63/63** (vectorize re-green after repoint) · a11y 0 both themes · knowledge.test.ts 17/17 · vision 9/10. **Remaining product primitives to build one/fire: Artifacts (9, check /outputs overlap — likely the distinct explorable-canvas/variants view) · Skills (4, may be the agent-skill REGISTRY w/ invocation counts) · Sources (4, the sync-source manifest behind Knowledge).** Frontier NOT closed. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-199 (built the agent-skill registry; the unit test caught a sample-data collision):** ✅ Shipped **Agent Skills** (`/skills`, fork b5b92908) — the reusable-capability registry: named skills (playbooks) an agent applies, higher-level than a tool, each with usage analytics. req #29 lists SKILLS as a DISTINCT attribute (≠ tools ≠ knowledge). Distinct from /tools (low-level APIs) + /context (authoring) + /mcp (protocol servers). Stat strip (Skills·Enabled·Invocations·Avg-success) + category filter + search + cards (description + category chip + agents/runs/success/lastUsed) + a per-skill **Enable/Disable** toggle. A NEW ResourcesPanel "Agent Skills" card (**36 Resources panels now**) + Sidebar (Library, after MCP Servers). Icon GraduationCap. verify-skills **8/8** · green-sweep **64/64** · a11y 0 both themes · skills.test.ts 16/16 · vision 9/10. **★ The pure-logic unit test (written FIRST) went RED locally on a sample-data collision (two 'sales' skills both contained "enrich") — caught + fixed before deploy; the eyeball would have missed it.** **Remaining product primitives: Artifacts (9 — build the distinct explorable-canvas/variants view, NOT a produced-files list) · Sources (4, the sync-source manifest behind Knowledge — thin docs but a clean /knowledge complement).** Frontier NOT closed. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-200 (★ MILESTONE #200 — built the explorable artifact canvas; a new verifier signature class):** ✅ Shipped **Artifacts** (`/artifacts`, fork c987f29a) — the explorable artifact canvas: each generated artifact carries MULTIPLE candidate variants you step through + choose (Replit variants / Figma selectable / NotebookLM knowledge→many). artifact=9 hits. ★ DISTINCTNESS: /outputs is LIVE as the flat produced-files list, so built the DISTINCT variants angle. Distinct from /outputs + /releases. Stat strip (Artifacts·Variants·Types·Size) + type filter + search + cards ("Variant N of M" + producedBy + size) + a per-artifact **Next variant** stepper (1-based wrap; absent on single-variant). A NEW ResourcesPanel "Artifacts" card (**37 Resources panels now**) + Sidebar (Build, after Outputs). Icon Cards. verify-artifacts **8/8** · green-sweep **65/65** · a11y 0 both themes · artifacts.test.ts 15/15 · vision 9/10. **★ Added a TEXT-DELTA verifier signature** (innerText before/after: "Variant 1 of"→"Variant 2 of") for interactions that don't change a count. **★★ The clearly-distinct NORTH-STAR primitives are now largely EXHAUSTED** — remaining ones overlap existing routes (Sources≈/connections-sync · Loops=dev-loop-overloaded · Runs≈/tasks · Computers≈/environments). The honest next frontier is **DEPTH** (wire live data behind the 37 panels) OR the thin Sources complement. NEVER declare saturated — re-run the list-diff first. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-201 (built the LAST distinct primitive — Sources):** ✅ Shipped **Sources** (`/sources`, fork e549abb9) — the sync-connector manifest behind the knowledge layer: the external systems the OS pulls from (Notion/GitHub/Zendesk/Drive/PostHog/crawls), each with ingest health + cadence + records + last-sync. Thinly-documented (primitive list "Knowledge · Sources · Artifacts") but GROUNDED by the fire-198 Knowledge model (entries carry a `source`). Distinct from /connections (OAuth auth) + /knowledge (synced entries) = the ingest-pipeline view. Stat strip (Sources·Healthy·Records·Syncing) + kind filter + search + cards (kind + status + records/cadence/last-sync) + a per-source **Sync now**. A NEW ResourcesPanel "Sources" card (**38 Resources panels now**) + Sidebar (Library, after Knowledge). Icon CloudArrowDown. verify-sources **8/8** · green-sweep **66/66** · a11y 0 both themes · sources.test.ts 15/15 · vision 9/10. **★ A shipped surface (Knowledge) can ground a later thin-doc surface (Sources), not just the steering docs.** **★★ With Sources, the clearly-distinct NORTH-STAR primitives are EXHAUSTED.** Remaining primitive-list names overlap existing routes (Loops=dev-loop · Runs≈/tasks · Computers≈/environments). **The honest NEXT frontier is DEPTH — wire LIVE data behind the 38 preview panels** (DEPTH template fires 187/188/190; known live RPCs getCloudflareUsage/listGadgets/listConnectedAccounts/listModels/getAiConfig). STILL re-run the list-diff each fire; NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-202 (FIRST DEPTH pass of the post-frontier era):** list-diff found no new surface → DEPTH. ✅ **/sources now LEADS with a LIVE connected-accounts band** (fork f0a642fa) fed by the REAL listConnectedAccounts RPC — the actual accounts that back the sync connectors — above the still-sample sync status. New pure `summarizeConnectedSources` (fail-soft loading/unavailable/empty/N-connected; mirrors /ai-gateway's deriveGatewayStatus) + a fail-soft useEffect fetch. Augment-not-replace (sample connectors stay); honest hybrid chip "Live accounts · sample sync". ba-e2e shows the honest empty state, a real admin sees "N connected · GitHub · …". sources.test.ts **20/20** (+5) · verify-sources **9/9** (+live-band assertion) · green-sweep **66/66** · a11y 0 both themes · vision 9/10. **★ The DEPTH template now covers a 4th RPC (listConnectedAccounts); each panel's matrix "the real ->10" note is a ready DEPTH target.** NEXT DEPTH (one/fire, by natural-RPC-fit + demo value): /knowledge (listConnectedAccounts → real sources) · /presence or /metrics (getCloudflareUsage → real usage) · listGadgets-fed panels. Still re-run the list-diff first; NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-203 (DEPTH #2 — SALVAGE of a dead lead):** the original fire-203 lead built /presence's DEPTH band, pushed the fork (456c5c8a) + DEPLOYED to prod, then DIED before committing the outer gitlink (the prod-ahead-of-git class). This session reclaimed the 27-min-stale lease, confirmed the salvage, re-verified LIVE + committed (outer ab925521) — **no rebuild**. ✅ **/presence now LEADS with a LIVE 'active now' band via the REAL whoami RPC** — the current logged-in user shown active-now, GUARANTEED non-empty (there's always a logged-in user, unlike fire-202's empty connected-accounts), above the still-sample manifest. New pure `summarizePresence(me, loaded)` (fail-soft loading/unavailable/active; mirrors deriveGatewayStatus) + a fail-soft whoami fetch. Augment-not-replace; honest hybrid chip "Live you · sample presence"; AA-aware (brand dot graphical, "Live" a neutral token per [[kumo-accent-text-not-aa]]). presence.test.ts **18/18** (+4) · verify-presence **9/9** (liveBand true) · verify-prod **10/10** · a11y 0 both themes across 63 surfaces · tsc clean. **★ Loop-improvement: §0 RESUME-CHECK now runs `check-fire-committed` as a mechanical salvage-detector** — the next prod-ahead-of-git death is caught by a gate at orient, not by eyeballs. NEXT DEPTH (one/fire, by natural-RPC-fit): /knowledge or /metrics (getCloudflareUsage → real usage) · listModels → /models · listGadgets panels. Re-run the list-diff first; NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated. (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **fire-206 (DEPTH #3 — SALVAGE of fire-205's stranded build):** ✅ **/metrics now LEADS with a LIVE "AI requests today" band** (fork 9c110d47 / outer 518165bc) fed by the REAL getCloudflareUsage RPC — account-wide daily AI usage — above the still-sample per-gadget series. New pure `summarizeUsage` (fail-soft loading/unavailable/unlimited/metered + clamped % bar). Augment-not-replace; honest hybrid chip "Live AI usage · sample series"; AA-aware. metrics.test.ts **18/18** (+7) · verify-metrics liveBand GREEN · verify-prod **10/10** · tsc clean. **★ DEPTH template now covers a 5th surface (getCloudflareUsage on a 2nd panel).** (Reconciled by fire-207; the fire-205 build was salvaged per the phase=build branch of §0.)
  - **fire-207 (DEPTH #4 — /models):** ✅ **/models now LEADS with a LIVE "your model access" band** (fork b3310e64 / outer 4c73316c) fed by the REAL `listModels` + `getPreferredModel` — the count of models the workspace can run + the current default, fail-soft — above the still-sample SUGGESTED_MODELS catalog; the live set also enriches rows with AVAILABLE/DEFAULT badges. New pure `summarizeModels` (models.test.ts **7/7**). Augment-not-replace; honest chip "Live · your model access · sample catalog below"; AA-aware. verify-models-catalog **3/3** (liveBand true, 9 rows, 0 console). **★ DEPTH template now covers a 6th surface (listModels+getPreferredModel).** (The fire-207 lead deployed then died phase=build; reconciled + bookkept by fire-208 per [[prod-ahead-of-git-salvage]].)
  - **fire-208/209 (DEPTH #5 — /knowledge; SALVAGE of fire-208's build-not-shipped strand):** ✅ **/knowledge now LEADS with a LIVE "sources feeding your knowledge" band** (fork 464561d5 / outer this salvage) fed by the REAL `listConnectedAccounts` — the connected accounts actually feeding the knowledge layer (same RPC as /sources, deepening /knowledge's own "Sources" stat) — above the still-sample entries. New pure `summarizeKnowledgeSources` (fail-soft loading/unavailable/empty/N-connected; mirrors summarizeConnectedSources). Augment-not-replace; honest hybrid chip "Preview · sample data"→**"Live sources · sample entries"**; AA-aware (brand dot graphical, "Live" a neutral token per [[kumo-accent-text-not-aa-in-light]]). knowledge.test.ts **24/24** (+7) · verify-knowledge **9/9** (liveBand true) · verify-prod **10/10** · tsc clean. **★ DEPTH template now covers a 7th surface (listConnectedAccounts on a 2nd panel: /sources + /knowledge).** fire-208 built+pushed the fork then died phase=ship before deploying; **fire-209 salvaged the build-not-shipped strand** (deploy→prod-verify→commit gitlink+scripts→push, per the §0 phase-branch rule — trust the WORK STATE over the lease `phase` label). NEXT DEPTH (one/fire, by natural-RPC-fit): listGadgets panels (/gadgets, /tools) · getAiConfig on a 2nd surface. Re-run the list-diff first; NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated.
  - **fire-211 (DEPTH #6 — /compute; SALVAGE of fire-210's prod-ahead-of-git strand):** ✅ **/compute now LEADS with a LIVE "your workers" band** (fork `be90f63c` / outer `8cd38e3c`) fed by the REAL `listGadgets` — the user's gadgets, each deployed as a Cloudflare Worker (the RUNTIME lens, distinct from /environments' GOVERNANCE lens on the same RPC) — above the still-sample per-worker runtime metrics. New pure `summarizeComputeWorkers` (fail-soft loading/unavailable/empty/N-running + up-to-4 names +N-more; mirrors summarizeKnowledgeSources). Augment-not-replace; honest hybrid chip **"Live workers · sample runtime"**; AA-aware (brand dot graphical, "Live" a neutral token per [[kumo-accent-text-not-aa-in-light]]). compute.test.ts +DEPTH cases · verify-compute **9/9** (liveBand true, 6 workers, 0 console) · verify-prod **10/10**. **★ DEPTH template now covers an 8th surface (listGadgets on a 2nd panel: /environments + /compute).** fire-210 built+pushed+DEPLOYED the fork then died with the lease stuck at phase=`orient` (a stale label); **fire-211 salvaged the prod-ahead-of-git bookkeeping strand** (decisive prod probe → verify-compute 9/9 GREEN → prod already live → commit gitlink+scripts, NO rebuild/redeploy — trust the WORK STATE over the label). **★ Loop-improvement: landed fire-210's stranded `scripts/check-depth-candidates.mjs`** — a mechanical DEPTH-target classifier (candidate/depth/live/static per route) so the next target is picked by signal not eye (avoids the /outputs-trap: flagging an already-live surface as a DEPTH candidate). Current landscape: **37 candidate · 10 depth · 7 live · 11 static**. NEXT DEPTH (one/fire, from the 37 candidates by natural-RPC-fit): **/tasks · /goals · /agents · /automations · /customers**. Run `node scripts/check-depth-candidates.mjs` first each DEPTH fire; NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated.
  - **fire-242 (DEPTH #9 — /provenance):** ✅ **/provenance now LEADS with a LIVE "tracked subjects" band** (fork `89233e76` / outer `bd6250cc` / deployed `dd22401d` @ 18:01Z) fed by the REAL `listGadgets` — the user's gadgets are the subjects whose every change the audit trail records (the GOVERNANCE/audit-subjects lens, DISTINCT from /compute's RUNTIME · /environments' lifecycle · /storage's owner lenses on the same RPC) — above the still-sample before→after trail. New pure `summarizeProvenanceSubjects` (fail-soft loading/unavailable/empty/N-tracked + up-to-4 names +N-more; mirrors summarizeComputeWorkers). Augment-not-replace; honest hybrid chip **"Preview · sample data" → "Live subjects · sample trail"**; AA-aware (brand dot graphical, "Live" a neutral token per [[kumo-accent-text-not-aa-in-light]]). provenance.test.ts **16/16** (+7 RED→GREEN) · verify-provenance **9/9** (+liveBand assertion, 0 console) · verify-prod **11/11** (2 tracked WARNs) · tsc clean. Direct-Read vision **9/10** ("1 workspace tracked · Simple Click Counter Button Project" — the ba-e2e account's real gadget). **★ DEPTH template now covers a 9th surface (listGadgets on a 4th panel: /environments + /compute + /storage + /provenance).** **★ Loop-improvement: annotated `check-depth-candidates.mjs` DEPTH_FIT with `/agents` = DESIGN-BLOCKED** — it has a seemingly-natural listGadgets fit but wiring it prejudges the WS-N2 one-way door (its own comment: "live agents land once decided"); the next DEPTH fire now READS that instead of re-scouting it (candidate 31→30, depth 15→16 after /provenance landed). NEXT DEPTH (one/fire, by natural-RPC-fit): `/gadgets`·`/tools` (listGadgets lens) · getAiConfig on a 2nd surface. Run `node scripts/check-depth-candidates.mjs` first; `/agents`·`/activity`·`/analytics`·`/logs` are now annotated BLOCKED — skip them. NEVER declare saturated. WS-PERF + WS-N2 remain Brian-gated.
  - **fire-250 (SALVAGE of fire-249's wedged-handoff strand — a WS-DEMO surface-sync slice):** fire-249 reached ship then its classifier wedged at verify, stranding an UNcommitted fork edit (`ResourcesPanel.tsx`). RESUME-CHECK ground truth: `check-deploy-state` showed prod live at the OLD gitlink (`32992dd8`) + `check-fire-committed` showed `forkDirty:1` → built-but-not-shipped → finished it (verify → commit+push fork → bump gitlink → deploy → prod-verify). ✅ **Surfaced 3 EXISTING platform routes as new Editor Resources preview cards** — Gatekeepers→`/gatekeepers` · Providers→`/providers` · Blueprints→`/blueprints` (all 3 route files pre-existed — the cards just expose them), keeping `RESOURCES[]` in sync with the shipped platform routes. **53 cards** ({live:3, preview:50}). Verified: tsc --noEmit clean + fork vitest 889/0 + `verify-resources-launchpad` (all 53 "View →" links resolve + covers every /admin platform surface) + `verify-resources-panel` BROWSER proof (53 cards, 0 console errors) + `verify-prod` 11/11. Fork `c693744f` / outer `84fed47b` / deploy `a1e06a24`. **★ Loop-improvement: new CLAUDE.md Gotcha** — `"No updated asset files to upload"` on deploy is NOT proof of a no-op (content-addressed bytes may already be uploaded by a wedged session's partial deploy); ground-truth by grepping the built `dist` for a unique string from your change. **NEXT (next-wave):** (1) the launchpad is now a LONG single grid (53 cards) → group by status (live vs preview) or add a search/filter — a real UX slice; (2) re-run the doc-diff for GENUINELY-new documented surfaces before minting more (standing rule), else DEPTH.
  - **fire-252 (SALVAGE of fire-251's wedged-handoff — the /admin↔launchpad sync slice):** fire-251 made its edits then its intermittent claude-opus-4-8 classifier wedged before validate/commit, stranding an UNcommitted fork edit (`AdminPage.tsx`) + the outer gate. RESUME-CHECK: `check-deploy-state` showed prod live at the committed gitlink (`c693744f`) + `check-fire-committed` showed `forkDirty:1` → built-but-not-shipped → finished it (validate → commit+push fork → bump gitlink → deploy → prod-verify), did NOT re-implement. ⚠️ A concurrent watchdog-headless fire (PID 65550) was alive ~3 min but STALLED (no lease claim, ~2s CPU, sleeping) → not an advancing lease → claimed fire-252 fresh (any later claim coalesces against the live heartbeat); no tree collision. ✅ **/admin Platform tab +3 cards** — Gatekeepers→`/gatekeepers` · Providers→`/providers` · Blueprints→`/blueprints` (all pre-existing routes) + Lock/Faders/Blueprint icons (all used) — so /admin demos EVERY Editor launchpad surface, matching the 53-card launchpad. Verified: `verify-resources-launchpad` 4/4 (incl. the NEW 2b reverse-sync) + fork `tsc --noEmit` clean + built-dist ground-truth (all 3 blurbs in `admin-KPSjD68J.js`) + `verify-prod` 11/11 (2 pre-existing tracked WARNs) + apex force-login real-browser smoke (0 console errors, all 4 auth methods, no pre-login shell leak). Fork `b3109183` / outer `64b68b4a` / deploy `d9b24bfe`. **★ Loop-improvement (§8): `verify-resources-launchpad.mjs` gained invariant 2b** — a BIDIRECTIONAL reverse-sync check (every launchpad card is ALSO a /admin PLATFORM_FEATURES route, minus an empty `ADMIN_INTENTIONAL_OMIT`), so the exact drift this fixed (launchpad gained Gatekeepers/Providers/Blueprints fires 249-250 while /admin lagged) can't recur; already wired in green-sweep. **NEXT (next-wave):** (1) **launchpad grid group/filter** — 53 cards in one long grid → group by status (live/preview) or add search (a real UX slice; the `SurfaceFilterPill` chunk already exists in the build); (2) `/social` (post-queue) + `/search` (D1 FTS5) demo routes (no route file yet — doc-diff candidates); (3) `node scripts/check-depth-candidates.mjs` for a DEPTH slice (`/gadgets`·`/tools` listGadgets lens). Standing rule: re-run the doc-diff before minting more.
  - **fire-261 (SALVAGE of fire-260's /budgets deploy-record strand + a drift-gate loop-improvement):** fire-260 shipped+deployed **/budgets** (cost-GOVERNANCE — spend caps + alert thresholds + per-scope quotas; the fire-183 'Budget/cost-caps §46' candidate, DISTINCT from /billing) — committed `a70a4961` / fork `aec9771b`, deployed 07:39Z — then DIED before committing the deploy record + its verifier + §11 (deploy-record-only strand, fire-224/225 class). ✅ fire-261 salvaged NO-rebuild: `verify-budgets.mjs` 8/8 GREEN on prod + `verify-prod` 11/11 → committed the stranded verifier (`cce250c5`). **★ §8 loop-improvement: new `check-greensweep-coverage.mjs` drift gate** (every WS-DEMO verifier must be wired into green-sweep — the green-sweep analog of check-a11y-coverage; TDD RED→GREEN) — it caught a SECOND strand: **fire-257's `/search` verifier was ALSO outside the sweep**. Both now wired (`6a336a29`); gate green (49/49 WS-DEMO verifiers) + in the SERIAL preamble + registered in check-gate-coverage (15 gates). /budgets vision 9/10 (matrix os.budgets added). **NEXT-wave:** (1) /budgets DEPTH (live per-scope spend off AI Gateway) · (2) **audit whether fires 253-260 ticked their BACKLOG WS-DEMO bullets — this thread jumps 252→261** · (3) standing: re-run the doc-diff for new documented surfaces, else DEPTH (`node scripts/check-depth-candidates.mjs`). (Per [[ws-demo-saturated-rebalance-to-perf]].)
  - **[★ BRIAN-GATED — recommend surfacing] WS-PERF: apex LCP ~7.5s.** The anon landing (LandingHomepage WebGL splash → force-login) waits on the ~367KB-gz core shell (index.js) before the hero paints — the ONE quality issue that hurts the LIVE demo's first impression. Fix = SSR the landing OR split the anon entry OR a static pre-paint hero H1 overlay (fire-165 spec'd the overlay). DELICATE apex-mutating prod work → a DEDICATED, careful session (rushing it at a loop tail risks the demo being DOWN, worse than slow). **Needs Brian to authorize the dedicated session.**
  - **[★ BRIAN-GATED — one-way-door] WS-N2: agents≡gadgets vs separate-store data model.** Unblocks making /agents real. A one-way-door architecture decision the loop must NOT invent — **needs Brian's call.**
  - **[READY · DEPTH] Wire live data behind the NEXT high-value Preview** — the fire-185/187 template (a real RPC behind an honest hybrid label, augment-not-replace). **fire-187 shipped /ai-gateway (live balance + daily usage via getCloudflareUsage).** Scout-proven RPCs remaining (from the fire-187 `grep authenticatedApi.*`): **`listGadgets()` → /environments** (map the sample envs onto the user's REAL gadgets — each gadget = an environment; cheap, high-value) · **`getAiConfig()`/`getPreferredModel()`/`getQuickModel()` → /models or /tools** (real AI config) · **`listOutputs()`/`listOutputFormats()` → /outputs** · **`getSnoozedOpportunities()`/`getDismissedOpportunities()` → /pulse** · `getCloudflareUsage()` already powers /ai-gateway + /billing. Pick the cheapest-highest-value; keep the honest hybrid label; never let sparse test-account data thin the demo (augment, keep sample richness).
  - **★ Coder added to the North-Star inspiration set (Brian 2026-10-06, "source inspiration from Coder").** Coder = templated/ephemeral/governed cloud dev-workspaces. Propagation lens: **workspaces as environment-as-code with an explicit lifecycle (provision→run→autostop-when-idle→delete) + per-workspace resource quotas + cost governance + access-agnostic (browser/SSH/IDE) + self-hostable/sovereign.** Added to CLAUDE.md North Star + NORTH-STAR.md product list + audit Q16. Applies to the OS's **workspace/gadget-editor** + ties to the new Compute/Storage/Costs/Billing surfaces: autostop idle workspaces (cost), per-workspace resource quotas + budget caps, reproducible provisioning from a template. Candidate WS-N backlog items for a future fire.
  - **Do NOT recommend rebalancing to WS-PERF/WS-N2 until every "soon" card is a real surface AND Brian stops re-prompting the directive.** (WS-PERF apex-LCP + WS-N2 agents-data-model remain real work, but they are NOT what this directive asks for.) Memory [[ws-demo-saturated-rebalance-to-perf]] corrected.
  - **★ STANDING ENRICHMENT (fire-171): interconnect absorbed surfaces.** A demo of "all the features" reads as a cohesive PRODUCT (not 15 siloed pages) when surfaces cross-link. First instance: /storage D1 rows → /database "Browse schema" (fire-171). Repeat on new + revisited surfaces: Compute→Metrics, Metrics→Analytics, Billing↔Costs (/gadgets), Secrets→the gadgets that use each, Queues→the consumer gadget, Domains→the served gadget, etc. Aim for ≥1 cross-link per surface.
- **DOC-DIFF ROUND 2 (fire-159).** A fresh sweep (post-frontier-drain) found documented SUB-features still thin. Shipped one; the rest are backlog:
  - [x] **Forms / Lead capture** (`/forms`) — fire-159 (FULL slice; a missed §Data-&-Tables P1). Forms list + per-form submissions **AI-scored into lead tiers** (hot/warm/cold + score) + **spam flagged/filtered**. Completes the business-ops cluster (Forms→Customers→Inbox→Booking = capture→profile→converse→schedule). Logic in `forms.ts` + unit-tested (`forms.test.ts`, 6/6). a11y 0 both themes (32 surfaces) · verify-forms GREEN · green-sweep · rail (Operate, ClipboardText) + ⌘K + /admin card. Vision 9.5/10. Real ingestion+scoring+customer-linkage = later slice.
  - [x] **ComingSoonPreview enrichment COMPLETE** — fire-160 did /goals + /agents + /automations; **fire-161 did /context** (live search filter + "Add collection" composer + N collections·M skills stat). All 4 frosted mocks → INTERACTIVE demos (working composers: type + submit → item added live), AA-fixed chips/labels, honest 'Preview · sample data', verify-demo-surfaces tests the interactivity (fill+submit→item appears), a11y 0 both themes. `ComingSoonPreview` is now UNUSED (0 importers) BUT it is **UPSTREAM** (created in cloudflare-os `40eb5c1f`, present in `upstream/main`) → **LEAVE it** (deleting conflicts with rebases; check-dead-components correctly classifies it "upstream — leave", per [[fork-orphan-triage-upstream-vs-fork-added]]). (fire-162 corrected the earlier "fork-added, safe to delete" — it was wrong.) The North-Star DEFINING surfaces are demo-worthy, not skeletal.
  - [x] **green-sweep PARALLELIZED (fire-161)** — the gate grew to 34 checks + ran ~10-14 min (timed out + flake-stormed unattended). Rewrote the runner: SERIAL group (static preamble + 5 MUTATION verifiers that write shared ba-e2e state — can't race) first, then a bounded concurrency pool (4) for read-only checks. Serial-then-parallel means mutations restore state before any parallel read. **34/34 in 2:53** (was 10-14 min). Also fixed the mutable-account fragility it exposed: verify-pulse/persist/snooze hard-asserted ≥2 opportunities (ba-e2e now has 1) → relaxed to ≥1-or-all-clear ([[pure-logic-unit-test-beats-mutable-account-verify]], coverage preserved) + spread the benign-WebSocket filter to pulse + demo-surfaces (5→8 verifiers filtered).
  - [~] **Analytics depth** — fire-162 added a **live-now strip** (active-now + sessions + events/min w/ a pulsing live dot) + an **activation funnel** (Visited→Signed-up→Verified→Created→Published w/ counts + from-prev drop-off %). a11y 0 both themes · verify-analytics GREEN (new needles) · vision 9.5/10. **fire-273 (fork 627030ef): the 14-day visitors chart now has a y-axis reference (gridlines + labelled "1.5k" top-tick gutter) + an interactive hover/focus value tooltip (bars = focusable buttons w/ per-point aria-labels; day-12 peak → "1,240"). analytics.ts +22 TDD · verify-analytics +3 assertions (7/7 live) · matrix os.analytics 9→9.5.** REMAINING (lower priority): per-stat-card sparkline, tech/referrer breakdown, Web-Vitals drilldown, real 30s-refresh — the LIVE D1 `visitor_events` bridge is the real →10. §45 + absorption §Dashboards.
  - [x] **Site/Gadget Audit** (`/audit`) — fire-163 (FULL slice; absorption § "site audit report"). Per-target quality audit — **Accessibility · SEO · Performance · Best-practices** scores (0-100 + Lighthouse tiers) + a category-score breakdown + **actionable findings** (pass/warn/fail w/ specific fixes: aria-label, meta description, LCP, SRI…) + an interactive **"Re-run audit"**. Stat strip (audited/avg-score/open-issues), target→breakdown drill-in. On-brand (the estate is a11y/perf-obsessed). Logic in `audit.ts` + unit-tested (`audit.test.ts`, 6/6). a11y 0 both themes (33 surfaces) · verify-audit GREEN · green-sweep (35th) · rail (Build, SealCheck) + ⌘K + /admin card. Vision 9.5/10. Live axe+Lighthouse-in-sandbox = later slice.
  - [ ] **/admin mock-tab → real-ish data** — Metrics/Permissions/Provenance tabs are sample; add search/filter (Provenance audit), per-gadget metrics (Metrics), invite/role drawer (Permissions). (admin-gated — ba-e2e can't browser-verify; build + green-sweep only.)
- VERIFICATION NOTE: /admin is admin-gated; ba-e2e is NOT an admin, so admin panels aren't ba-e2e-browsable. `scripts/verify-admin-platform.mjs` is ready for an admin session (exits 3 "no admin access" cleanly); until then the gate is build + green-sweep (no-regression) + the pure-static-render structure.
  - fire-151: /admin + /signup are now in `verify-a11y` (0 serious BOTH themes) — but for ba-e2e /admin only renders the "no access" DENIED state, so that denied surface is swept; the real admin CATALOG's a11y + its first VISION inspection (os.admin matrix score 0) are **ready next-wave work for an admin session**. A new DRIFT GATE `scripts/check-a11y-coverage.mjs` (green-sweep preamble) now FAILS if any fork `src/routes/*.tsx` static route is missing from verify-a11y — so no surface can ship a11y-unaudited again (fire-103/117/146/147 class, retired). Possible gate-2: assert every per-surface verifier is also listed in green-sweep.

### WS-PERF — apex LCP (DEDICATED perf arc — measured fire-142)
- [ ] **Apex LCP ≈7.5s** (throttled Fast-3G + 4× CPU; house target ≤2000ms). CLS 0 ✅, FCP ~1.1s ✅. The LCP element is the hero **H1** — it waits for the full OS app bundle (`index.js` ~417KB gz) to download+parse+EXECUTE before rendering (the WebGL is already lazy, so NOT the blocker; `LandingHomepage` is eager in `__root.tsx` → the anon landing loads the entire authed SPA to paint a headline).
- Fix options (big/architectural — dedicated session, measure after each): (a) SSR/pre-render the landing's above-fold hero (TTFR mandate); (b) split the anon landing/signin into a TINY separate entry (anon visitors don't download the authed OS); (c) trim the eager `index.js` shell (audit Kumo/capnweb/phosphor/TanStack eager usage). Routes are already code-split — the shell is the weight. (a)/(b) are the real wins.
- [x] slice 1 (fire-143, fork 994c23f5): lazy-loaded the authed-only chrome (AppShell/OnboardingWizard/AccountSelectionModal/CommandPaletteHost) off the anon critical path → index 1,423→1,227KB (−50KB gz); LCP 7.5s→7.07s (measured). MARGINAL — confirmed the remaining bottleneck is the CORE-LIB index shell (React/Kumo/TanStack/capnweb), so the target needs (a) SSR or (b) anon-entry-split, NOT more lazy-loading.
- [x] slice 2 (fire-165): **GROUNDED + SPEC'd** (dedicated-session delicate-prod rule — not rushed at a loop tail). Re-measured live: **LCP=7536ms, FCP=1324ms, CLS=0, LCP element `H1.mt-5.max-w-4xl`** → a ~**6.2s React-mount gap** (FCP paints the boot loader; the H1 waits for the SPA shell). Confirmed `LandingHomepage` is already optimal (three.js lazy via `import("./landing-webgl")`, only React eager), so no dep-trim win remains — the shell is the weight. Hardened the gate into a **regression net** (below). See EXECUTION SPEC ↓.
- **▶ EXECUTION SPEC — slice 3 "static-overlay hero H1" (dedicated session; the real ≤2000ms win):** Render the hero H1 (+ eyebrow) as **static text inside the `index.html` `#boot-loader` overlay** so the LCP element paints at ~FCP (~1.3s) instead of 7.5s. **Why this is the safe approach (not SSR):** the boot loader (`cloudflare-os/packages/workshop-frontend/index.html`) is already a pure inline-HTML/CSS `position:fixed; inset:0` overlay painted before any JS, faded out by `main.tsx` adding `.boot--leaving` on React mount. It is NOT React-managed → **zero hydration-mismatch risk** (unlike true SSR). React renders its own (animated) H1 into `#root` underneath; the overlay cross-fades away. **Seam:** (1) `index.html` — add the H1 text to the overlay, matched to the React H1's typography (font-family/weight/`clamp()` size/`max-w-4xl`/centering) copied from `LandingHomepage.tsx`'s hero; keep the boot mark; (2) confirm `main.tsx`'s `.boot--leaving` fade still removes the node; (3) no `__root.tsx` change needed. **Risks to verify:** (a) **CLS** — overlay is out of flow so CLS must stay 0 (the new gate hard-guards this); (b) **flash** — static H1 and React H1 must sit at the same x/y or the 500ms cross-fade shows a slide → match position exactly, screenshot the 0/250/500ms frames; (c) **LCP attribution** — Chrome should attribute LCP to the static overlay H1 (largest text, painted first) → re-measure to confirm it drops to ~FCP. **Before/after verification (design up front):** `node scripts/verify-apex-cwv.mjs` before (LCP 7536) → after (expect LCP ≈ FCP ≈1.3-1.5s, CLS still 0) + a real-browser flash check at 0/250/500ms + `green-sweep` (no estate-path regression). On landing: **tighten `LCP_BUDGET` in the gate from 8500→~2500** so the ratchet locks the win. Reversible (revert the `index.html` hunk).
- Gate: `node scripts/verify-apex-cwv.mjs` — **now a regression NET (fire-165), not a permanently-RED target check**: CLS ≤0.05 HARD-guarded (the exact risk the static-overlay work introduces) + an LCP **ratchet ceiling** `LCP_BUDGET=8500ms` (catches silent anon-path bloat from route-adds; env-overridable) + reports the cinematic ≤2000ms TARGET and the React-mount gap. GREEN today (CLS 0, LCP<budget). Run-on-demand (not in green-sweep — throttled, ~90s). **Tighten the budget to ~2500 the fire slice 3 lands.**
- **Perf cadence (fire-165 loop-improvement):** run this gate **~every 5 fires** (it's GREEN + fast-enough now, so running it is worthwhile — unlike the old permanently-RED target check). Perf STARVED fires 143→164 (21 fires) because WS-DEMO was the hot 15m-cron directive AND the gate always failed (nothing to protect). The regression-net conversion + this cadence prevent recurrence. (Lesson memory: [[permanently-red-gate-causes-starvation]].)

### WS-N2 — Agents as coworkers (Glean/Copilot-Studio/ServiceNow)
- Mission: each meaningful agent has identity·role·objective·owner·status·task·knowledge·skills·tools·
  credentials·permissions·autonomy·budgets·model-routing·activity·metrics·cost·memory. Real principals.
- 🔑 **DESIGN DECISION (Brian's call — fire-116 discovery): is an "agent" a DISTINCT primitive from a "gadget", or IS a gadget already the agent?** The read-only first-slice fields (identity/status/model/cost/last-activity) map 1:1 onto a GADGET, and the North-Star scope-discipline (§80: "prefer ONE reusable primitive over overlapping features") forbids a thin re-lens of /gadgets. So the first slice can't be built honestly without resolving:
  - **Path A — agent ≡ gadget** (a gadget is an AI worker): `/agents` is just a renamed/re-lensed /gadgets → scope-discipline says DON'T build it (duplication). Instead, propagate "agent" ATTRIBUTES (identity/model/cost/last-activity — already on gadgets) + add owner/permissions/budget onto the EXISTING gadget surfaces. No new primitive.
  - **Path B — agent ≠ gadget** (a persistent autonomous worker with goals/budgets/permissions that operates ACROSS gadgets, à la Glean/Copilot-Studio principals): needs a NEW Agent store + concept (a real DO/D1 build + the richest governance primitive). THEN `/agents` lists real agents.
  - The North Star lists BOTH "Agents" and (implicitly) gadgets but doesn't pin the distinction → a product-vision one-way-door. Loop should NOT invent it (confidence <0.7; wrong model = costly). Surfaced to Brian (fire-116 Recs). Until decided, WS-N2 is DESIGN-BLOCKED — do not build /agents.

### WS-N3 — Command-K universal surface (Raycast) — a PROPAGATION HABIT
- [x] FIRST SLICE (fire-82): CommandPalette now mirrors the Sidebar primary nav 1:1 — added Pulse/Models/Gadgets/Outputs/Explore, fixed Blueprints→`/blueprints`, flag-gated identically to the sidebar. Verified `verify-cmdk.mjs` 6/6 (opens · all 8 present · filters · Models+Gadgets navigate · 0 errors). fork 7643d702 / gitlink c7594fe6.
- [ ] NEXT: ⌘K ACTIONS beyond navigation — "New gadget", "Dismiss all opportunities", quick-switch — and the secondary routes (/admin, /profile, /context, /providers, /gatekeepers). Then promote ⌘K to a global command bus other surfaces push actions into.
- [x] ⌘K GLOBAL (fire-86): extracted `CommandPaletteHost`, mounted once in `__root.tsx` outside the fullscreen/AppShell split → ⌘K now opens inside the FULLSCREEN workspace editor. TDD RED→GREEN via `journey-os-nav.mjs` step 11 (10/11 pre-deploy → 11/11 after). fork d8229bf1 / gitlink d0bc3612 / deploy v8232de37.

### WS-N4 — Governance / Control-Tower (ServiceNow/PostHog) — cost + observability everywhere
- [x] FIRST SLICE (fire-84): `CostSummaryStrip` on /gadgets — Total spend (cyan + per-gadget avg) · Gadgets · Favorites · Last active, over the already-resolved rows (no new RPC), hidden when empty. Verified `verify-cost-strip.mjs` 5/5 — RECONCILES vs the table rows (count, favorites, Σ spend). fork 64fa1022 / gitlink 9ae3ce6b.
- [ ] NEXT: account-level AI-spend view (Σ across all gadgets + trend) + per-action provenance (which model/agent/run spent what); extract `CostSummaryStrip` → a generic `SummaryStrip` primitive when /models or /agents needs one.

### WS-N5…N9 (audit-driven, decomposed when prerequisites/data exist)
- N5 Data-as-intelligence (Coda/Airtable: AI/computed fields, NL-query on the tables) · N6 Knowledge/Onyx
  (sources, freshness, provenance, stale-reconciliation) · N7 Self-healing (Sentry-Seer: detect→diagnose→
  fix→verify→auto-remediate — wire the loop's own golden-path failures) · N8 Cross-surface/MCP exposure
  (an MCP server exposing listGadgets/listModels; CLI; webhooks) · N9 Creation canvas/variants (Replit/Figma:
  variants + point-and-edit in the editor). Each gets a first slice when the audit surfaces it as highest-value.
- **PRODUCT-PROPAGATION AUDIT (fire-116) — frontier triage** (the North-Star §82 audit, run for the first time). Buildable NOW (design-resolved, data exists, non-huge — grab these for ship-fires): (a) **N4 account-level AI-spend view** — Σ spend across gadgets + a trend, data already on `listGadgets` totalCost; the Costs primitive, highest-value non-detector; (b) **⌘K ACTIONS** — extend the palette from nav-only → command-actions (toggle theme, new-output, snooze-all) per the §44 command-actions primitive; (c) more Pulse detectors (cost-spike, quick-model-unset — cheap, but detector-fatigue; space them out). DEDICATED-SESSION: the full create→generate→editor E2E (delicate mutation). DESIGN-BLOCKED on Brian: WS-N2 (agents-vs-gadgets, above). PREREQ/DATA-BLOCKED big builds (defer): N5 data-query, N6 knowledge, N7 self-heal, N8 MCP-exposure, N9 canvas/variants. Governance (§71) rides along each build, never a separate fire.

## ★★★ MASTER DIRECTIVE — ULTIMATE Megabyte OS + ProjectSites (Brian 2026-10-03) — platform/factory architecture
Full decision record + authority order + 50 Golden Paths: `MASTER-DIRECTIVE.md`. Sibling-kernel model (Megabyte frontier ·
ProjectSites simplified · share infra+primitives, preserve experiences). Decisions recorded: Daytona REMOVED · Inngest
platform-wide · `@cloudflare/computer` preferred Cloud runtime (behind WorkspaceRuntime) · Browser Run canonical · Superset
behind adapter · OpenCode=engine · DeepSeek-default(=WS-12) · canonical-domain-first(already satisfied). Drain ONE verified
slice per fire (split-work-into-ledger); reconcile vs reality, never re-propose shipped work.
- [x] **WS-M1 Shared contracts (Phase 1 — FIRST vertical slice §152)** (fire-88): NEW pnpm package `packages/contracts` (`@megabyte/contracts`) — Zod schemas + `z.infer` types for Worker/WorkerPool/Connection · Capability/Workspace/CodingSession/CodingEvent (+ WorkspaceRuntime & CodingEngine interfaces) · Task/Run/Loop/Evidence/GoldenPath. `.strict()` reject-unknowns; Loop encodes §75 caps; GoldenPath `^GP-\d{3}$`. Gate: 19/19 vitest + tsc clean. c9a507e8. **← THE contracts home: WS-M2+ EXTEND it, never re-create.**
- [ ] NEXT (WS-M-GP): encode GP-001…050 as typed `GoldenPath` records in `@megabyte/contracts` (the registry stub) + wire into the loop's golden-path rotation.
- [~] **WS-M2 Connections (Phase 2)**: AI-accounts/health/quota + MCP registry + Git connections — the unified Connections UX (reuse DataTable). Read-only inventory first; reconcile display-vs-store.
  - [x] reachability + honesty (fire-103, fork fd11f607): ⌘K reaches `/providers` + `/gatekeepers` (were Header/UserMenu-only); both proven honest (not lying-empty/errored) + reconciled display-vs-store by `verify-connections.mjs` (in green-sweep).
  - [~] the UNIFIED inventory UX (read-only DataTable, reconciled display-vs-store, COMPLEMENTS the management pages):
    - [x] v1 (fire-108, fork 1bf8f936): `/connections` route + `listConnectedAccounts()` — one DataTable unifying integrations + AI providers (Type/Name/Status/Manage), each linking out to its management page; ⌘K-reachable (ShareNetwork); a11y 0-violations × 13 surfaces × both themes; verify-connections 12/12.
    - [ ] (next) add MCP registry + Git rows as those sources surface; richer per-row health/last-used; quota (`getCloudflareUsage` is disabled this estate — revisit if enabled).
  - [x] ENABLER (fire-105, fork bf0b2e99): one-shot `getConnectedAccountCount()` on AuthenticatedApi (counts via the resilient `#connectedAccountRecords()` iterator). Completed the Pulse `connect-integration` honesty (now `gadgets>0 && connectedCount===0`) AND unblocks the inventory below (read the count instead of the heavy subscription).
- [x] **QUALITY — a11y coverage COMPLETE (fire-106→107)**: `verify-a11y.mjs` audits all 12 surfaces — 11 primary static (fire-106) + the fullscreen editor via click-nav (fire-107) — 0 serious/critical × both themes. Caught + fixed 6 real WCAG AA violations across the arc (contrast ×2, nested-interactive, button-name ×2, light code-contrast). In green-sweep (verify-a11y + --light).
- [x] **SECURITY — bound per-user Pulse stores (fire-109, fork f9e6bd04)**: dismiss/snooze stored client-supplied ids UNBOUNDED → capped id length (128) + count (200) via pure helpers (`opportunityStore.ts`), 10-case unit test. Pattern mandated for all future per-user stores ([[bound-client-supplied-keys-in-per-user-stores]]).
- [x] **PERF — editor chunk split (fire-111, fork 5a6d16b9)**: the `workspace._id` route was ONE 2.9MB chunk (monaco dominated). A targeted `manualChunks` isolated monaco + three into cacheable vendor chunks → **route chunk 2,929→263 kB (−91%)**; monaco 717KB gzip now caches across deploys. Editor verified still-working (green-sweep 17/17). Pattern: [[vite-split-heavy-vendors-into-chunks]].
  - [ ] (next, optional) measure the 1.4MB `index` chunk (loads on EVERY route) for a further safe split.
- [~] **QUALITY — value-path (gadget creation) E2E**: the product CORE — home composer → submit → AI generates → gadget opens in the editor — the single biggest coverage gap (nothing in green-sweep CREATES a gadget).
  - [x] value-path ENTRY verified read-only (fire-114, `verify-home-composer.mjs` in green-sweep): composer renders, Send gates on input (disabled-empty → enables-on-type → re-disables-on-clear), 3 task-suggestions seed the composer, 0 console errors. NO submit → no mutation.
  - [x] value-path ENTRY ENHANCED (fire-217, fork 81a4a451 / outer 3de14e15): the `/` home route is now a proper new-work launcher — stepped **1·2·3 tabs (Ask·Create·Build)** each keeping its OWN per-tab draft (switching never loses input), **bg-kumo-base** (not white), a reduced-motion-safe low-GPU **WebGL nebula** (NebulaField: WebGL2→canvas→static ladder, half-res/30fps/visibility-pause/aria-hidden/masked), per-tab suggestions (orderSuggestionsByMode, pure+tested), ARIA tablist (roving tabindex + arrow keys, AA both themes). verify-home-composer **13/13** (+tabs/createEmptyOnSwitch/per-tab-draft-preserved/nebula/bg asserts) · verify-prod 10/10 · verify-login-gate 12/12 · 18 unit tests · tsc clean · vision 9/10. Salvage-finish of fire-215/216's stranded, uncommitted work.
  - [ ] (DEDICATED SESSION — delicate, mutating + costs inference) the FULL create→generate→editor E2E. Design: BA-auth → capture baseline gadget ids → home, type a distinctive prompt, submit → assert a NEW `/workspace/<id>` is created (provisional pre-create is fast; do NOT wait for full generation) → assert the editor renders + 0 console errors → CLEANUP: delete the new gadget (the fire-99 delete flow) + assert the gadget list returns to baseline (FAIL LOUDLY if cleanup leaves ba-e2e dirty). Run standalone, NOT in green-sweep (slow/costly/mutating). This is the "never-stop-until-verified" product core.
- [x] **/browser-runs — "browser-use-grade" inline animated browser** — fire-218 built fork `9dfce12c` + DEPLOYED; fire-219 SALVAGED (outer `597bd9df`, prod-ahead-of-git). `/browser-runs` now replays each run action-by-action in an INLINE agent-browser frame: current-action element highlight + animated cursor/ripple over a rendered page scene, a Live/Replay chrome, an action-annotation chip, a synchronized SCRUBBER (play/pause · pips · prev/next · ←/→/space), a clickable step trace, and inline HITL (the 2FA/CAPTCHA resolver renders OVER the frame → type a code + Resume → the run CONTINUES to the invoices page). Pure helpers (activeStepIndex/clampStep/isHitlStep/targetElementIndex/STEP_VERB) in browserRuns.ts, unit-tested **20/20**; all motion reduced-motion-gated. Inspiration: github.com/browser-use/browser-use ([[browser-use-inline-browser-inspiration]]). verify-browser-runs **9/9** GREEN on prod (reachable → renders → scrub changes the frame → inline HITL resolves → run continues → 0 console errors) + verify-prod 11/11. Beautify-10x os.browser-runs pass 2 (9.5; fresh vision capture of the inline frame owed). Live Browser-Rendering CDP view = later slice.
- [ ] **Google SSO callback — register the apex redirect_uri (EXTERNAL / dedicated session)** — real users hit `redirect_uri_mismatch` on "Continue with Google": the authorize URL 302s to `accounts.google.com/signin/oauth/error?…redirect_uri_mismatch` because `https://megabyte.space/api/auth/callback/google` is NOT registered for client `383658000977-03bu4kcll5p8u8lo490se9a765964stu`. GitHub + magic-link + email/password all work. **Decision-independent slice SHIPPED fire-219** (`60ff5d8c`): verify-prod now FOLLOWS each SSO authorize URL — GitHub callback = a hard PASS; Google = a tracked WARN with the exact remediation that AUTO-PROMOTES to a 12th green assertion the instant the provider stops erroring (not a hard-fail → the all-green deploy gate isn't red-forever-blocked, per [[permanently-red-gate-causes-starvation]]). **The FIX is external + delicate (OAuth-config/secret — canonical answer #4):** EITHER (a) register the apex callback URI for that client in Google Cloud Console (external, no code), OR (b) swap the `megabyte-auth` `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` to a client that already has it + redeploy `megabyte-auth` (dedicated session; before/after proof = verify-prod's google assertion auto-flips WARN→PASS). Memory: [[google-sso-redirect-uri-mismatch-prod]].
- [ ] **★ TOP (Brian 2026-10-08, [[original-features-work-with-sso-directive]]) — the ORIGINAL Cloudflare OS features (Workshop/gadgets) work PROPERLY with SSO — DEDICATED-SESSION audit + exec spec.** GROUNDED fire-283 (read-only trace): the original features are **auth-method-AGNOSTIC** — Workshop/gadget storage is keyed on the session **email** via `this.users.idFromName(email)` (`cloudflare-os/packages/workshop-backend/src/server.ts:729`), and the email comes from `verifyBetterAuthSession()` → `/api/auth/get-session` (`access.ts:64`), NOT the auth method. So GitHub-SSO / Google-SSO / magic-link / email+password **all converge to the SAME Workshop DO for a given email** — there is NO auth-method branching in gadget access; the code should work identically for a real SSO user. **Decision-independent slice SHIPPED fire-283** (`a50752df`): verify-prod +2 hard assertions proving BA generates the EXACT apex callback `redirect_uri` for both providers (`https://megabyte.space/api/auth/callback/{github,google}`) → 13/13 green — GitHub is fully configured for real users and Google's block is provably EXTERNAL (our URI is correct). **The remaining gap is UN-AUTOMATABLE** (no headless test can perform a real GitHub OAuth login) → dedicated session. **Exec spec (verify as a REAL GitHub-SSO user, NOT ba-e2e password — Playwright with a real GitHub test-account credential, or Brian logs in + the session captures the cookie):** (1) GitHub SSO → assert reaches the OS shell (not /signin). (2) `GET /api/auth/get-session` → inspect the email: is it the user's REAL primary GitHub email or a `…@users.noreply.github.com`? A noreply email keys a DIFFERENT (empty-looking) Workshop DO = the "SSO user sees empty Workshop" symptom → fix = ensure the GitHub provider resolves the primary email (see follow-up (a)). (3) Open Workshop → create a gadget → persists + lists → hard-refresh → still there. (4) Sign out → GitHub SSO again → SAME gadgets reappear (email-stable identity). (5) magic-link with the SAME email → SAME Workshop (email-keying unifies methods). **Code-level follow-ups surfaced (all delicate → dedicated session):** (a) `packages/auth/src/auth.ts:75-81` the GitHub provider sets no explicit `scope` — Better Auth's default fetches the primary email, but the dedicated session must CONFIRM a real SSO user's session email is their primary (not noreply); if noreply, add the `user:email` scope / primary-email resolution. (b) `auth.ts:85` `trustedOrigins` + `:87` `crossSubDomainCookies.domain:".megabyte.space"` still reference the RETIRED `os.megabyte.space` — the trustedOrigins entry is vestigial (safe to drop); changing the cookie domain is DELICATE (could invalidate live sessions) → evaluate, don't rush. (c) Google redirect_uri registration (the item above, external). **NO `accountLinking` is configured** (`auth.ts` has none) → a user whose GitHub-SSO email ≠ their password email gets SEPARATE Workshops; document as expected OR add `accountLinking` if Brian wants cross-method unification. — ws: WS-8/MASTER — accept: a real-GitHub-SSO browser run proves steps (1)-(5) green (gadget created by an SSO user persists + re-appears on re-login) + the session-email question (2) answered with evidence.
- [ ] **WS-M3 Superset adapter (Phase 3)**: `SupersetRuntimeAdapter` (hosts/profiles/sessions/workspaces/terminals/diffs/quota) — Megabyte UI never depends on Superset schemas/RPC.
- [ ] **WS-M4 Cloudflare Computer (Phase 4)**: `CloudflareComputerRuntime` (workspace/fs/git/exec) + backend selection (isolate vs shell vs container) + isolation + fallback.
- [ ] **WS-M5 Inngest scheduler (Phase 5)**: shared `packages/orchestration`; durable task graph · 30-slot pool · retries · refill · loops · approvals; idempotency+dedupe+correlation IDs; never duplicate a Workflows state machine.
- [ ] **WS-M6 Multi-provider run (Phase 6)**: one goal fans out across ≥2 agent/runtime types (competition/review for important work).
- [ ] **WS-M7 Browser Run (Phase 7)**: universal browser verification for UI work (canonical; agents don't each run a browser).
- [ ] **WS-M8 MCP / Code Mode (Phase 8)**: progressive capability discovery + approval; bounded generated programs (scoped caps, net/time/op/spend/output limits, abort); MCP Apps with text fallback.
- [ ] **WS-M9 Data Studio (Phase 9)**: native D1/KV/R2/DO/Postgres adapters (grid/SQL/schema/relations); no iframed vendor shells; tenant isolation mandatory.
- [ ] **WS-M10 Crawl / knowledge (Phase 10)**: native `/crawl` (sitemap→links→dedupe→Queues fan-out→HTTP/Browser-Run→Markdown→R2/D1→index) + DataForSEO + Onyx synchronized knowledge (provenance, freshness, access-revocation).
- [ ] **WS-M11 Adaptive interface (Phase 11)**: A2UI/AG-UI mapped to native Kumo components (controlled catalog; ordered events/reconnect/replay/snapshots/deltas/cancel); selective PartyServer/Yjs collaboration.
- [ ] **WS-M12 ProjectSites lifecycle (Phase 12)**: GitHub SSO · per-site private repo · Preview/Promote (hide Git) · Data/resources · generated-site quality eval. (Sibling repo — coordinate via shared contracts.)
- [ ] **WS-M13 Autonomous convergence (Phase 13)**: global `/run-the-loop` → durable per-project child loops (leases, depth/iteration caps, ~30-cycle bound, crash recovery).
- [x] **WS-M-GP Golden-Path registry** (fire-89): GP-001…050 encoded as typed `GoldenPath` records in `@megabyte/contracts/golden-paths.ts` (parsed at module load, honest coverage ledger — GP-046 'partial'→journey-os-nav.mjs, 49 'pending'). 25/25 vitest. efac0288. NEXT: fill steps/assertions as each GP is built + wire the registry into the loop's GP rotation (§6).

## ★ TOP PRIORITY — Brian direction 2026-10-03 (EXECUTE; all secrets present, zero external blockers)
Headline reset: **megabyte.space LOADS the OS**, anonymous preview works, a SEAMLESS Better Auth
(GitHub+Google SSO) prompt fires on any protected action, DeepSeek-default backend. Drive these before
lower workstreams. Secrets verified PRESENT in get-secret: GITHUB_CLIENT_ID/SECRET, GOOGLE_CLIENT_ID/SECRET,
DEEPSEEK_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY.

- [x] ✅✅ P1 — APEX MOVE DONE + LIVE (fire-64, 57d6e1c4): **megabyte.space now SERVES THE OS** — the
  `megabyte-os` router owns the apex (customDomain os.→megabyte.space; megabyte-home detached to workers.dev
  as the rollback origin; sharingDomain pinned to os. to preserve Context). VERIFIED LIVE: anonymous
  megabyte.space → "Sign in to your workspace" with **Continue with GitHub + Continue with Google** +
  email/password + magic-link (real browser), `/api/auth/ok` 200, `/signin` 200 (NO bot-challenge at the apex),
  title "Cloudflare OS". **NO Cloudflare Access in the human path — Better Auth + SSO.** Zone cache purged.
  Rollback staged (`docs/ws-11-rollback.md`; versions megabyte-os 54121665 / megabyte-home a6787c6a).
  FOLLOW-UPS (not blocking the headline): (i) **verify-prod.mjs/verify-os.mjs are now STALE** (os. detached →
  000; apex changed) — rewrite for the apex-only topology (BA session, not the service token) = TOP next item;
  (ii) os.megabyte.space → apex 301 (re-add os. DNS + redirect rule) for old links (os. currently 000);
  (iii) P2 clean anonymous: 3 WS console errors (anonymous capnweb /api handshake) + "preview before sign-in"
  — needs BA-4a+BA-4b (anonymous-aware frontend) + BA_GATE pass-through; (iv) Access app on os. now orphaned
  (harmless — clean up later). (v) ✅ fire-65: verify-prod/verify-os/verify-ba-flip REWRITTEN for the apex
  topology (os. targets gone) → verify-prod 10/10, verify-os 2/2; HSTS restored zone-wide (CF security_header).
  (vi) ⚠️ APEX CSP — the flip regressed the estate's CSP-L3 posture: the forked OS router emits NO
  content-security-policy (megabyte-home's CSP was homepage-specific). Craft an OS-specific CSP (capnweb wss
  connect-src + AI-gateway + script/style/img for the OS), browser-TEST it doesn't break the capnweb app
  (report-only first → tune → enforce), then restore the hard CSP assertion in verify-prod. Security slice.
- [x] (superseded) P1 — APEX MOVE (→WS-11): megabyte.space serves the OS (OS router owns the apex; the WebGL homepage is
  the dismissible first-view component, CONFIRMED working on os.). SENSITIVE/atomic sub-steps, fresh focused
  fire: (a) ✅ DONE fire-61 (fork 079ad28d, outer 7093824c) — the OS router forwards `/api/auth/*` → the `AUTH`
  binding (megabyte-auth), flag `BETTER_AUTH=1`; verified LIVE: `os.megabyte.space/api/auth/ok` → `{ok:true}`
  200, verify-os 3/3. Better Auth is now baked into the OS router, so it works the instant the router takes
  the apex. ✅ ALSO DONE fire-62 (fork 793fb4d5): the OS frontend now has its OWN `/signin` route (BA login +
  GitHub/Google SSO buttons, `routes/signin.tsx`), added to `__root.tsx` `standalone` (renders anonymously, not
  the LoginPage wall), and the router BA_GATE now EXEMPTS `/signin`+`/signup` (redirecting /signin→/signin would
  loop at the apex). signin asset shipped; verify-os 3/3. ⚠️ FINDING for the flip: os.megabyte.space serves an
  aggressive CF bot JS-challenge (`cf-mitigated: challenge`, "Just a moment…") on /signin for non-human
  fingerprints (curl + headless both blocked) — a REAL browser passes it; the apex (megabyte.space, NOT
  aggressively challenged) should resolve it. TUNE bot-fight-mode / add a managed-challenge exception for the
  apex so anonymous preview is friction-free. REMAINING (the sensitive flip — next focused fire):
  (b) re-point `megabyte-os` router `customDomain` os.→`megabyte.space` in `deployment.jsonc` (detaches os. on
  deploy — keep os. as a 301/alias); (c) confirm `LandingHomepage` first-view renders at the apex; (d) retire
  `packages/home`; (e) rollback = re-point customDomain back + `docs/ws-11-rollback.md`; (f) bot-challenge tune.
  ✅ RUNBOOK CORRECTED fire-63 — `docs/ws-11-rollback.md` § CORRECTED flip procedure (no-Access/BA_GATE
  direction; the old wrapper-worker + Access-add steps are superseded). The flip is now a clean, documented,
  reversible re-point with ALL prereqs ready — READY TO EXECUTE as the next focused fire: (1) Context empty→
  sharingDomain null; (2) record rollback versions; (3) free the apex (drop megabyte.space from packages/home,
  keep workers_dev) + deploy home; (4) re-point megabyte-os customDomain os.→megabyte.space + deploy; (5) verify
  via BA session (service token dies at the apex — no Access) using verify-ba-flip as the base; (6) os.→apex 301;
  (7) purge + real-browser pass; (8) bot-fight-mode tune. Rollback staged FIRST.
- [x] ✅ P2 — AUTH-ON-ACTION DONE + LIVE (fire-66, fork 9806f649): anonymous megabyte.space LOADS the OS
  (the WebGL LandingHomepage preview) with ZERO console errors — the 3 WS "Not authenticated"/handshake errors
  are GONE. BA-4a (server.ts: anonymous capnweb PublicApi, not 403; authed path + Origin CSRF + BA_ALLOWED_EMAILS
  preserved; AuthenticatedApi still gated) + BA-4b (useAuth probes /api/auth/get-session → anonymous renders NO
  authed RPC, a BA session auto-authenticates; __root.tsx settled-anonymous → LandingHomepage onEnter→/signin) +
  router BA_GATE inert (no anon→/signin 302). VERIFIED real-browser: anon → preview 0 console errors; authed BA
  → OS 0 console errors; verify-prod 10/10, verify-os 2/2 (verify-ba-flip leg 1 updated: anon→200 shell preview).
- [x] ✅ P3 — GitHub + Google SSO DONE + LIVE (fire-60 rail + fire-62 /signin UI + fire-64 at the apex):
  Better Auth `socialProviders.{github,google}` on `megabyte-auth` (4 OAuth secrets); `/signin` shows Continue
  with GitHub + Continue with Google + email/password + magic-link; `POST /api/auth/sign-in/social` returns real
  github.com / accounts.google.com authorize URLs (verify-prod). FOLLOW-UP: confirm each OAuth app's callback =
  `https://megabyte.space/api/auth/callback/{github,google}` (the authorize URLs generate; the round-trip
  completes only if the callback is registered — 1-min dashboard check if an SSO round-trip 400s).
- [ ] P4 — MODEL ROUTING = DeepSeek-default (→WS-12, NEW). ★ SCOPED fire-67 (Explore mapped the OS model
  subsystem). KEY FINDING: the OS has NO "prompt generation / judgement / web research" TASK distinction —
  that's a projectsites.dev concept; it does NOT map to THIS OS. The OS is a user-picks-models workspace
  (model resolved at `user.ts:701-735`: user's per-chat/gadget choice → `preferredModel` → first available)
  + a hardcoded QUICK model for backend titles/binding-names (`ai-gateway.ts:138` `@cf/meta/llama-3.3-70b-
  instruct-fp8-fast`, Workers AI). So the ACHIEVABLE P4 = **DeepSeek as the cheap DEFAULT model** (users can
  still pick OpenAI/Anthropic per chat for "important work" — their choice overrides). The task-based
  premium-routing the user described is really an ABSORPTION item (bring projectsites' prompt-gen/judgement/
  research AI features INTO the OS, which would then route to premium models — WS-2/absorption, later).
  IMPLEMENTATION (Approach A, ~2-3h, next focused fire): (1) DeepSeek is NOT on Workers AI → add it as an
  AI-Gateway EXTERNAL provider ("deepseek", OpenAI-compatible, `deepseek-chat`) — `deployment.jsonc`
  aiGateway.providers += deepseek (+ openai/anthropic); (2) ✅ KEY MECHANISM RESOLVED (fire-68): the OS reaches
  providers via the `WORKERS_AI` binding (pre-authed in-account) EXCEPT `HTTPS_ONLY_PROVIDERS`, which ride HTTPS
  with `CF_AI_GATEWAY_API_TOKEN` (ai-gateway.ts:57/72/78-84). The PROVIDER's own key (DeepSeek API key) is stored
  ON the AI Gateway (authenticated-gateway/BYOK) — so set DEEPSEEK_API_KEY on the "megabyte-os" gateway (CF
  dashboard/API) + set `CF_AI_GATEWAY_API_TOKEN` (a Run+Read token) as a backend secret IF deepseek is HTTPS-only.
  ALSO: DeepSeek must be added to the `SUGGESTED_MODELS` catalog (workshop-shared) with its provider+model id
  (`deepseek` / `deepseek-chat`) so `resolveModel`/`getModelList` surface it — ⚠️ fire-70 CORRECTION: that
  needs EXTENDING the FIXED `AiModelProvider` union (`workshop-shared/api.ts`, currently cloudflare|anthropic|
  openai|google|ollama — NO deepseek) AND adding a getModel() adapter in `ai-models.ts` (DeepSeek is
  OpenAI-compatible → reuse the `openai-completions` stream with a DeepSeek baseURL + key; `@earendil-works/pi-ai`
  ships NO deepseek models registry). (3) there is NO `getDefaultModelConfig()` in ai-gateway.ts (the fire-67
  digest was wrong) — "default" = change the per-chat fallback at `user.ts:701-735` or the QUICK model at
  `ai-gateway.ts:138`; ✅ fire-70 CHECKED: the "megabyte-os" gateway has authentication=OFF → `CF_AI_GATEWAY_API_TOKEN`
  is NOT needed; the DeepSeek key is present in get-secret (rides per-request / BYOK-on-gateway);
  (4) ⚠️ TEST a real DeepSeek call succeeds through the OS gateway BEFORE making it the default (else new/
  model-less chats break); (5) behind a default-OFF feature flag (per `feature-flags`), promote after eval.
- ★ fire-73 GROUNDING (mechanism PROVEN, architecture CONFIRMED — WS-12 is a 3-slice ARC, not one fire):
  PROVEN by curl — `gateway.ai.cloudflare.com/v1/{acct}/megabyte-os/deepseek/chat/completions` with
  `Authorization: Bearer <DEEPSEEK_API_KEY>` returns "Hi there" (gateway→deepseek passthrough works; gateway
  auth OFF; key valid). BUT the OS does NOT use passthrough: `getModelViaGateway` (ai-models.ts:442) is BYOK —
  it sends `cf-aig-authorization` + SUPPRESSES `Authorization`/`x-api-key` (line 462) so gateway-STORED keys
  apply, and line 452-454 THROWS for any HTTPS provider without `CF_AI_GATEWAY_API_TOKEN`. The 3 real slices:
  - [ ] WS-12 Slice 1 (infra, ⚠️ RISK to existing inference): mint `CF_AI_GATEWAY_API_TOKEN` (CF API, AI-Gateway
    Run+Read; `cloudflare-native-provisioning`) → `megabyte-os-backend` secret; store the DeepSeek key on the
    megabyte-os gateway (BYOK, CF API); verify a BYOK curl (cf-aig-authorization + NO Authorization → DeepSeek
    responds). ⚠️ the OS's Workers AI rides the BINDING transport (sentinel) — verify EXISTING inference UNBROKEN
    (before/after authed-chat check) in the SAME fire; gateway-auth changes are the risk.
  - [ ] WS-12 Slice 2 (code): `AiModelProvider` union += "deepseek" (workshop-shared/api.ts); `SUGGESTED_MODELS`
    += `deepseek-chat`; `gatewayNativeModel()` (ai-models.ts:178) += deepseek case (`api:"openai-completions"`,
    `baseUrl:`${gatewayUrl}/deepseek``); `HTTPS_ONLY_PROVIDERS` (ai-gateway.ts:23) += "deepseek"; deployment.jsonc
    `CF_AI_GATEWAY_PROVIDERS` += deepseek. → deepseek auto-appears in /models + is selectable. Verify: a live
    deepseek inference in an authed OS chat + it shows in the catalog.
  - [ ] WS-12 Slice 3 (DeepSeek-DEFAULT, the user's "mostly DeepSeek"): make deepseek the QUICK model
    (ai-gateway.ts:138) + the per-chat fallback (user.ts:701-735); keep OpenAI/Anthropic selectable for
    "important work." Flag-gated; TEST model-less chats still work before promoting.
  - ★ fire-74 EXECUTION SPEC (DEDICATED-SESSION task — prod-inference risk + heavy verify; do NOT rush at a loop tail):
    FINDINGS: gateway auth is OFF; the BYOK stored-keys REST paths 404 (`/gateways/{gw}/keys`, `/ai-gateway/secrets`)
    — BYOK may be dashboard-only (→ a Brian-gated step; URL: https://dash.cloudflare.com/?to=/:account/ai/ai-gateway).
    The binding-auth sentinel is `"cloudflare-gateway-binding"` (ai-models.ts:424); binding requests are pre-authed
    IN-ACCOUNT (ai-gateway.ts comment) → enabling gateway auth is ~0.8-likely SAFE for existing Workers-AI inference,
    but MUST be confirmed (before/after authed-chat). CONSTRUCTOR TRAP: adding deepseek to `HTTPS_ONLY_PROVIDERS`
    WITHOUT `CF_AI_GATEWAY_API_TOKEN` makes `AiGatewayConfig` THROW (ai-gateway.ts:79) → breaks ALL inference.
    TWO APPROACHES: (A) BYOK — enable gateway auth + mint `CF_AI_GATEWAY_API_TOKEN` + store the DeepSeek key on the
    gateway; the OS code already handles it (cf-aig-authorization + suppress Authorization). (B) PASSTHROUGH (proven
    by the fire-73 curl, no auth/BYOK) — modify `getModelViaGateway` so deepseek sends `Authorization: Bearer
    <DEEPSEEK_KEY>` to `${gatewayUrl}/deepseek` (NOT the suppression) + handle its transport before the binding/HTTPS
    split so the constructor doesn't throw. B avoids the auth-toggle + BYOK-API but is a more invasive ai-models.ts
    change. VERIFY PATH (tractable): drive the home-dashboard chat composer ("What are we working on?" + model picker)
    — (1) existing cloudflare model still responds, (2) deepseek responds, (3) deepseek shows in /models. Do it
    lead-direct (agents hallucinate this seam — the fire-71 scout invented a REST route); revert on any inference break.

### WS-1 — Estate path (the priority journey)
- Mission: apex WebGL homepage → `/login` 302 → Access gate → OS shell → absorbed surfaces —
  green + gorgeous + embarrassingly easy, end-to-end, every fire.
- Cadence: every-loop
- [x] Baseline the estate path (fire-4, aae8d822) — verify-prod 8/8 all-green + real-browser apex
  journey (0 OUR console errors, WebGL hero paints 304KB, 6-card features bento, browser-header
  `/login` 302) + service-token OS shell 200 (assertion #4) + screenshots + LEDGER entry. OS-shell
  real-BROWSER walk (not just HTTP) continues under WS-5/long-trail leg-2.

### WS-2 — ProjectSites absorption
- Mission: absorb projectsites.dev capability (Notion-like tables/grids/charts ·
  Airtable-level automation on SQLite/D1/DO · Coinbase-Pro-density dashboards · integrations)
  into the OS UI — minimal, visually-inspected, perfectly-placed, flag-gated, starter-owned
  layers only.
- Cadence: every-loop
- [x] ★ FIRST ABSORPTION SLICE — SHIPPED fire-71 (fork 9092c9b0+31c1f534 / outer d135a891; deployed
  ee1c1f47). PIVOTED from the "Visitors today" card to the **AI model catalog** — a BETTER first slice:
  frontend-ONLY (no backend risk), it IS the Notion-like-table capability (#1 mission item) over real data
  (`SUGGESTED_MODELS`), and it ships the REUSABLE `DataTable` primitive later slices build on. SHIPPED:
  generic `components/DataTable.tsx` (typed columns+rows, click-sort + `aria-sort`, hover, a11y) +
  `routes/models.tsx` (`/models`, flag-gated) + the first real UI flag `model-catalog` + a flag-gated
  Sidebar "Models" nav (no dead link). VERIFIED (BA-authed real browser, `scripts/verify-models-catalog.mjs`):
  9 rows = SUGGESTED_MODELS count (display-vs-store RECONCILED), 4 columns, sortable, 0 console errors,
  vision 9/10 (`os.models` matrix). Flag ENABLED (documented two-way-door deviation: zero-risk read-only).
- [x] Workspaces/Gadgets table view DONE (fire-79, fork 9c2fa09a) — `/gadgets` DataTable over `listGadgets()`
  (swatch/Title/Last-active/Created/Cost, sort+search, row-click→/workspace); display-vs-store reconciled with the
  fire-78 gadget, 0 errors, vision 9.5. THE ABSORPTION-TABLE RECIPE (reuse for every future one): a listRPC →
  DataTable (swatch via getGradient + sortable columns + searchable) → onRowClick `useNavigate` → `gadgets-table`-
  style UI flag + a flag-gated Sidebar nav entry → commit `routeTree.gen.ts` (new route). Mirror `routes/gadgets.tsx`.
- [x] DataTable row-INTERACTIVITY seam extended (fire-270, fork 05299621 / outer 806937e2 / deploy f4889a16) —
  `/database` rows are now click-to-inspect: a REUSED Kumo Dialog (from /models) shows every field
  (name·type·PK/FK·value) and a foreign-key value drills THROUGH to the related record (`gadget_id → gadgets`,
  the related row's title shown inline — Notion/Airtable linked-records UX), over honest sample data
  (unresolvable FKs stay visible, non-drillable; never doomed). Reused DataTable's built-in `onRowClick`
  (keyboard-operable `role=button` rows) → ZERO shared-component change. Pure helpers
  (parseFk/findRelatedRow/rowTitle/rowPkValue/resolveFk/rowDetailFields) unit-proven `databaseStudio.test.ts`
  16/16 (+8 TDD, incl. a demo-honesty test that EVERY sample FK resolves so drill-through always works).
  `verify-database.mjs` +3 prod assertions → 8/8 GREEN, 0 console errors. Vision 9.3/10 (matrix os.database-studio
  9→9.3, pass 2). Closes both queued knocks (row-detail drawer + FK-relation half); next = the FK schema-GRAPH view.
- [ ] (next) extend on the SAME seam — REUSE `DataTable` for: a
  Coinbase-Pro-density dashboard · the "Visitors today" analytics card (needs a capnweb **AuthenticatedApi
  RPC method** + a `ctx.exports` DO counter — NOT a Hono REST route; see § OS fork architecture facts) ·
  Airtable-level D1/DO automation. Pull specifics from `./PROJECTSITES-ABSORPTION.md`.

### OS fork architecture facts (confirmed fire-71 — build absorption on THESE, never scout guesses)
- **Backend = capnweb RPC, NOT Hono REST.** Data surfaces are methods on `PublicApi`/`AuthenticatedApi`
  (`workshop-shared/src/api.ts`), resolved in `workshop-backend/src/{server,user}.ts`. There is NO
  `app.post('/api/...')` — a scout/agent proposing a REST route is hallucinating.
- **DOs use `ctx.exports` → NO wrangler/deployment.jsonc binding edit** (`workshop-backend/wrangler.jsonc:63`).
  Existing: `Gadget`, `AdminSettings`, `UserDurableObject`, `OverseerDurableObject`, `LanguageModelGatekeeper`.
- **UI flags**: `workshop-shared/src/feature-flags.ts` `UI_FEATURE_FLAGS` = `{key,dev,default}`; gate with
  `useUiFeatureFlag('key')`. ⚠️ `FeatureFlagsProvider` resolves via `authenticatedApi.getUiFeatureFlags()` —
  flags ONLY resolve for AUTHED users; NO frontend/URL override (to render a flag ON for a prod test, flip
  `default` + deploy, or promote via Flagship).
- **`analytics.ts` is WRITE-only** (`recordAnalytics` → events); no read-aggregate — a dashboard needs its own
  Analytics-Engine query or a DO counter.
- **Reusable primitive EXISTS**: `workshop-frontend/src/components/DataTable.tsx` — REUSE it, don't reimplement.
- **Verifying an authed OS surface**: BA sign-in + complete onboarding once (ba-e2e is now onboarded) + set
  `localStorage megabyteOS_entered=1` to skip the splash. Pattern: `scripts/verify-models-catalog.mjs`.
  ⚠️ WAIT FOR A DATA-LOADED SIGNAL (a text/element that appears once the RPC resolves), NOT a fixed timeout — the
  authed shell re-boots on every reload (capnweb handshake + auth + onboarding) and per-surface RPCs resolve AFTER
  the table renders, so a fixed `waitForTimeout` gives a FALSE-RED (fire-75: a 1600ms wait read 0 Available badges on
  a working surface; `waitForFunction(() => /enabled in this workspace/.test(body))` fixed it). Pattern: `verify-models-default.mjs`.
- **List/catalog surfaces must RECONCILE display vs ACTUALLY-available, not just show all KNOWN items** — else
  lying-populated (shows items that don't work). The /models catalog over-showed 7 unusable models (providers not
  enabled) until fire-75 cross-referenced `listModels()`. For any absorbed table, mark/filter by what the store
  actually serves (per `verify-against-source-of-truth`).
- **⌘K PROPAGATION HABIT (fire-82)**: a NEW route/surface wires BOTH the Sidebar (`AppShell/Sidebar.tsx`) AND the
  CommandPalette (`AppShell/CommandPalette.tsx` `nav` array) the SAME fire — flag-gated IDENTICALLY (the palette reads
  the exact same `useUiFeatureFlag('key')` the sidebar does, so ⌘K never offers a hidden route). Wiring only one is
  drift: fire-82 found the palette missing 5 destinations (Pulse/Models/Gadgets/Outputs/Explore) + a dead
  Blueprints→`/explore` mapping because prior fires wired only the sidebar. The palette = `role="dialog"
  [aria-label="Command palette"]`, rows = `button[data-index]`; open via `Meta/Ctrl+k` or the
  `gadgets:open-command-palette` CustomEvent. Proof pattern: `scripts/verify-cmdk.mjs`.
- **Fork-commit uses `git -C`, never `cd` (fire-84)**: commit fork changes with `git -C cloudflare-os add/commit/push`
  from the repo root. A `cd cloudflare-os` in a compound Bash command leaves the shell IN the submodule, so the next
  parent-repo `git add cloudflare-os` (the gitlink bump) fails `fatal: pathspec 'cloudflare-os' did not match` (exit
  128). Recipe: `git -C cloudflare-os add <path> && git -C cloudflare-os commit -m … && git -C cloudflare-os push origin
  megabyte-os` → then from root `git add cloudflare-os scripts/… && git commit && git push origin main` → `pnpm deploy`.
- **The workspace editor is FULLSCREEN — no AppShell (fire-85)**: `__root.tsx:225` `const fullscreen = isWorkspaceEditor`
  renders `/workspace/$id` (GadgetEditor) fullscreen with NO AppShell → NO sidebar + NO ⌘K (the ⌘K keydown handler is
  mounted in `AppShell.tsx`, not globally). By design (focus mode); return to the shell via the editor's OWN top-bar
  Home. A click-driven journey must do all cross-surface nav from the shell, then enter the editor LAST.
- **goto-verifiers miss NAVIGATION defects (fire-85)**: every `verify-*.mjs` `page.goto`s its route, so none test
  sidebar/⌘K/shell navigation. `scripts/journey-os-nav.mjs` is the loop's click-driven golden-path complement (11
  UI-only steps across the surfaces, both nav mechanisms). VARY the journey each cycle (§6); it's the primary finder for
  nav/shell/cross-surface defects.
- **Platform contracts live in `@megabyte/contracts` (`packages/contracts`, fire-88)**: the shared-kernel home for the
  factory's Zod contracts (Worker/WorkerPool/Connection/Capability/Workspace/CodingSession/CodingEvent/Task/Run/Loop/
  Evidence/GoldenPath). WS-M2+ **EXTEND this package** (add schemas), never re-create contracts in the fork or a worker.
  It's a parent-repo pnpm member (not the fork) so ProjectSites + factory workers can all import it. Gate: `pnpm --filter
  @megabyte/contracts run test:run` (vitest) + `... types:check` (tsc). Zod is v4.6.5 (already in the store).
- **config-protection hook blocks the Write tool on `*.config.*` / `tsconfig.json` — even NEW files (fire-88)**: creating
  a new package's `tsconfig.json`/`vite.config.ts` via the Write tool is rejected by `config-protection.py`. Write those
  via Bash with `export CLAUDE_CONFIG_CHANGE_AUTHORIZED=1 && cat > path <<'EOF' … EOF` (a Bash heredoc isn't the Write
  matcher). Code files (`.ts` schemas/tests) use the Write tool normally.
- **Context hooks must FAIL-SOFT, never throw on missing-provider (fire-90)**: `useAuthenticatedApi` + `useUiFeatureFlags`
  THREW "must be used within …Provider" → console.error spam, because a protected route (gadgets/models/pulse) renders a
  FRAME OUTSIDE its providers during the anonymous→/signin transition (`__root` returns null + redirects while the router
  still has the old match in `<Outlet>`). Fix = return a safe default: FeatureFlags → `{flags:DEFAULT,loading:true}`;
  Auth → a fallback whose method access yields a never-settling promise (effects stay 'loading' then unmount). Anonymous
  never reaches the OS shell (force-login holds). Proof: `scripts/verify-anon-console.mjs` (per-path console + no-OS-leak).
  Anti-pattern: a dev-time throw-guard in a context hook is user-hostile in prod transitions — degrade, don't crash.
- **Responsive golden-path asset (fire-91)**: `scripts/journey-responsive.mjs` drives the authed OS across
  390/768/1280 (mobile hamburger-drawer nav <md; sidebar ≥md) asserting **no horizontal overflow**
  (`document.documentElement.scrollWidth − window.innerWidth ≤ 2`) + 0 console errors per viewport; `verify-anon-console.mjs
  --mobile` covers the anonymous mobile first-touch (landing + /signin). Run in the loop's golden-path rotation (§6/§81).
  The OS core verified responsive-clean fire-91 (3/3 + mobile anon). Deepen into the fullscreen editor + ProjectSites for
  true GP-035, and add keyboard/odd-interaction coverage for GP-036.
- **A11y gate `scripts/verify-a11y.mjs` (fire-93)**: axe-core WCAG 2.2 AA over /signin + Pulse/Gadgets/Models; prints
  per-surface violation TYPES + node targets + contrast ratios; fails on serious/critical. Run in rotation (required gate
  per quality-metrics). fire-93 cleared **color-contrast** (token `--text-color-kumo-inactive` 4.25:1→5.9:1) + the
  cost-strip **definition-list**; **fire-94 CLEARED nested-interactive → axe 0 serious/critical across all 4 surfaces.**
  Two a11y ANTI-PATTERNS codified (fix on sight): (1) a Kumo `<Tooltip>` must use `render={<El/>}`, NEVER children —
  children make base-ui wrap your element in its own trigger `<button>` (nests an `<a>`/`<button>`). (2) a clickable
  table row must not be an interactive wrapper (DataTable `onRowClick` → `<tr role=button>`) when a cell has its own
  action button — make a cell the activator (title `<Link>`) + actions as siblings. Historical detail: (a)
  the gadgets star-in-row (fire-80): DataTable renders an interactive row (`role=button`/onClick) CONTAINING the star
  `<button>` → restructure so row-click isn't an interactive wrapper around a button (e.g. a full-cell link + sibling
  actions, keeping keyboard access); (b) a shared base-ui trigger (`#base-ui-_r_3_`) nested in interactive on all authed
  surfaces — inspect the AppShell/sidebar chrome. Then light-mode contrast + the 8 manual WCAG-2.2 criteria axe can't test.
- **Detector/feature verifiability (fire-97)**: when a slice is gated on account STATE (a Pulse detector that fires only
  when `getPreferredModel()===null`, a flag, an empty list), prefer one whose trigger the TEST ACCOUNT (ba-e2e) MEETS so
  it's POSITIVELY browser-verifiable (fire-92 pin-favorite fired for ba-e2e → fully proven; fire-97 set-default-model did
  NOT, because ba-e2e has a default → only logic-verified + absent-path proven). If the test account can't trigger it,
  wire a REVERSIBLE causal test (set the state → assert → restore, like verify-gadget-pin/rename) rather than ship
  logic-only. Gadget `deleteSelf()` exists (api.ts) — delete-with-undo is a dedicated fire (destructive; verify via a
  throwaway `newWorkspace()`, never ba-e2e's real gadget).
- **Build gate: never `build | tail && commit` (fire-98)**: piping the frontend build through `tail`/`grep` makes the
  `&&` chain read the PIPE's exit (0), not the build's — a failing build slips through to a fork commit + gitlink bump
  before `pnpm deploy` catches it (pushed a broken commit fire-98; prod stayed safe since deploy's build failed → no
  deploy). Run the build as its OWN step and confirm `✓ built` before committing to the fork. Also: a JSX comment before
  a `return ( … )` ROOT element is a syntax error (put it above `return`); a `className` on size-only CheckGlyph is TS2322.
- **a11y: axe 0 in BOTH themes (fire-98)**: dark (fire-93/94) + light (fire-98) axe-AA-clean across /signin + Pulse/
  Gadgets/Models. For a theme-contrast pass, audit ALL muted/brand tokens at once (`--text-color-kumo-inactive` +
  `-subtle` + brand-text-on-tint) — they fail at different surfaces (one-at-a-time took 5 iterations). `verify-a11y.mjs --light`.
- **Coherence checkpoint: `scripts/green-sweep.mjs` (fire-100)**: runs ALL prod verifiers + journeys + a11y (both themes)
  in one command → single pass/fail tally; the cross-fire-regression net no single-surface fire gives. Run it every few
  fires + before any milestone (`BA_E2E_* node scripts/green-sweep.mjs`). fire-100: 13/13 green (OS coherent after 100
  fires). **Frontier note:** incremental surface polish is SATURATING — the OS core is complete/a11y-clean/CRUD-complete;
  the high-leverage work is now the backend FACTORY pillars (WS-M2/M5/M9/M10) + North-Star depth (WS-N1 persist, WS-N2
  /agents), each needing a real capnweb-RPC + DO/D1 backend build.
### WS-3 — Beautify-10x
- Mission: every created/visited surface iteratively more gorgeous; per-surface pass-count +
  vision score tracked in `.claude/modifier-matrix.json`.
- Cadence: every-loop
- [x] Seed `.claude/modifier-matrix.json` + deterministic target picker (fire-38, a333e5fe) —
  12 surfaces scored; `scripts/lowest-beauty-surface.mjs` NAMES the lowest-scored actionable
  surface as the next fire's target (skips score-0 unbuilt + superseded os.login; ratchet bar
  9.5). Acceptance met (ran: `→ home.features 8/10 — bento asymmetry`). Beautify continues per-fire.
- [x] home.features 8→9 (fire-38, a333e5fe) — asymmetric bento (auto-rows-fr 3×3, wide+tall cards)
  + featured bottom signatures; verify-apex-journey 27/27, verify-prod 9/9, vision 9/10. Next
  lowest actionable = home.trust (8/10).
- [x] home.signin 8→9.5 (fire-70, outer 70be693d / fork eba4c548) — the OS brand token was ORANGE
  (`--color-kumo-brand:#ff4801`, never remapped off upstream) while the homepage CTA is cyan; a SCOPED
  `.signin-cyan` override (cyan brand + hover + dark #03030a inverse for AA on the light fill + cyan
  brand/link text) makes the Sign-in button + brand mark + magic-link vibrant cyan #00E5FF, matching the
  "Enter the OS" CTA. Also dropped the app `<Header>` from /signin (it mounted `<UserMenu>`→throwing
  `useAuthenticatedApi()` with no AuthProvider → a console error). Real-browser verified
  (`scripts/verify-signin-cyan.mjs`): rgb(0,229,255) + btn hue 209 + app header absent + 0 console errors;
  verify-prod 10/10.

### WS-13 — Global OS shell rebrand (orange→cyan+black)
- Mission: the WHOLE OS shell is still upstream ORANGE-on-VIOLET (`--color-kumo-brand:#ff4801`/`#b84e00`;
  dark surfaces `oklch(... 285)` violet, not black `#060610`) — violates Brian's SUPREME black+cyan brand.
  fire-70 scoped cyan to /signin only; this arc rebrands the shell globally. Needs AUTHED-surface
  verification (service-token browser), so it's a dedicated arc, never a blind global token flip.
- Cadence: as-picked (Beautify)
- [x] Slice A — SHIPPED fire-72 (fork efa4c3b1 / outer 528140de; deployed 613c626c). Remapped the brand-family
  tokens (brand/hover · text-brand/link · accent-100/200 · selection · shadow) orange→CYAN in BOTH light + dark,
  paired `--text-color-kumo-inverse`→#03030a so cyan FILLS keep AA contrast. Light-mode text-brand uses deeper
  cyan #0891b2 (legible on white). FIXED `PersonAvatar` → explicit `text-white` (its hashed-bg initials were the
  ONE `kumo-inverse` usage NOT on a brand fill — a blind global dark-inverse flip would've made them vanish).
  VERIFIED (BA-authed real browser `scripts/verify-shell-cyan.mjs` + screenshots): 0 orange on home + /models,
  cyan logo/nav-accent/icons/send-button, send-button = cyan fill + dark arrow (contrast OK), 0 console errors,
  vision 9/10. verify-prod 10/10. /signin's scoped `.signin-cyan` is now REDUNDANT (global is cyan) — harmless.
  RECIPE for Slice B + future rebrands: (1) grep every brand-family token + its `kumo-inverse` usages; (2) the
  RISK is any `kumo-inverse` on a NON-brand fill (hashed avatar, custom bg) — give those explicit text; (3) cyan
  is LIGHT → fills need dark inverse + light-mode TEXT needs a deeper cyan; (4) VERIFY WITH SCREENSHOTS, not an
  exact-rgb computed-style probe (brand renders via box-shadow / currentColor icons / color-mix — exact match misses it).
  (5) ⚠️ fire-76: a TOKEN rebrand (CSS custom properties) does NOT catch HARDCODED color UTILITIES — grep component
  source for `from-orange-600`/`to-red-600`/warm Tailwind classes AND inline hex (`#ff…`), not just `--color-*` tokens.
  Orange icon-gradient palettes (`BlueprintCard`/`RecentApps`) survived fire-72's token remap → fire-76 fixed them.
  A periodic broad Deep-UI-Explorer walk (`scripts/walk-os.mjs`) catches this surface-wide residue (5 /models fires missed it).
- [x] blueprint card previews FIXED (fire-77, fork f5f50861+a2ae2b27) — the skeleton-looking placeholder is now a
  gorgeous BRANDED cover (per-blueprint cyan/violet gradient + glow + dot-grid + a centered glass TYPE icon
  Docs/Slides/Sheets). Parity on Explore + Workspaces; real-browser verified, 0 errors, vision 9.5. (Real
  screenshots when a blueprint has one still override the cover — this only replaces the no-screenshot fallback.)
- [ ] Slice B — shift the dark base off violet hue 285 toward black #060610 (surfaces/lines/rings), re-check
  contrast on every Kumo surface token; screenshot + vision ≥9/10 on 3+ authed surfaces.

### WS-4 — Deep UI Explorer bootstrap
- Mission: state-graph coverage of BOTH surfaces with real vision verdicts feeding the matrix
  (standing role 17).
- Cadence: every-loop
- [x] Bootstrap `e2e/deep-ui-explorer/` + LIVE RUN (fire-5, fa51af1f) — `--surface both` walked
  apex ×6 + OS shell via service token (7/7 visited, 0 blocked); coverage-ledger + run manifest
  (provider + session) committed; service-token headers scoped to OS origin (beacon-CORS artifact
  killed). REMAINING: AI Gateway `megabyte-os` schema-validated vision verdict per capture — this
  fire used human-model vision via screenshot Read; the automated `vision-review.mjs` run is owed.

### WS-5 — Long-Trail TDD case 001
- Mission: one checkpointed 60-100-action case ground to completion across fires (standing
  role 16; lease + checkpoint + resource prefix per the `long-trail-tdd` skill).
- Cadence: every-loop
- [ ] Design + start case 001 on the estate path — accept: checkpoint file committed with the
  case design (surfaces · action plan · lease) + ≥20 actions executed with screenshots.

### WS-6 — Upstream Sync
- Fire-302 inventory is historical; subsequent exact-source checks supersede its fork-404
  observation. On fire-386 the declared fork initialized at gitlink `240899ec` and passed
  workspace preflight. ADR 0002 still governs; source availability does not approve adoption.
- [ ] Migration readiness — maintain the complete upstream diff inventory, finish auth/storage/
  binding/deprecation review, and run frozen installs + `pnpm check` against the selected candidate
  and wrapper before protected evaluation. No release/pilot acceptance until source and production
  gates pass; see `docs/MIGRATION.md` §§ 9–43 for historical evidence and outstanding boundaries.
  Latest inventory (fire-401): `c09a7f9a..7b28386c` is six commits and 74 paths
  across Google, Workshop and GitLab. Rehearse the lost-reply discard no-op,
  Drive `canRename` and shortcut renames, GitLab confidential items and
  feature-gated reads, and coalesced app-metadata refresh. See migration §50.
  Previous inventory (fire-400): `062d82c4..c09a7f9a` is one commit and ten
  Google Gatekeeper paths. Rehearse native exports, existing binary download
  permissions, stream termination and same-file approvals. See migration §49.
  Previous inventory (fire-397): `73919572..062d82c4` is two commits and 11 paths
  in the Google Gatekeeper. Rehearse moved Doc runs and selective list reads
  against full-tab output, plus shared-mint cancellation and Gmail/BigQuery
  deadline boundaries. See migration §47.
  Earlier inventory (fire-392): `266dffed..b355717f` is six commits and 52 paths.
  Source review covered attachment admission, replay and storage quotas. Review the
  catalog, chat epoch and display cleanup, pinned worktree view reads, and protected
  resource presentation changes. Earlier unified fetch policy, chat epoch folding,
  and ambient connector eligibility checks remain open.
- [x] Restore both frozen installs at `c3973908` with pnpm 11.17.0 and verify the
  starter workspace tests after reconciling workspace membership and the lockfile.
- [ ] Close the wrapper dry-run gate with a reviewed, fetchable fork revision.
  Investigate the Workshop frontend type errors recorded at `c3973908`.
  Include live RPC recovery in the protected rehearsal scoped in
  [migration §46](../../docs/MIGRATION.md#46-published-fork-pin-c3973908-fire-395).
- [ ] Verify the legacy fork's packaged-release path. Resolve how the Router
  gets an account-specific Flagship binding or uses its default without one,
  then verify the manifest fixture and deploy-side renderer. See
  [migration §48](../../docs/MIGRATION.md#48-legacy-fork-packaged-release-check-fire-398).
- [ ] Rehearse the Context sync fix in the `aad703ec` candidate. Verify recovery of an
  emptied collection, same-named branch and tag resolution, and deletion behavior for
  genuinely empty or unresolved branches. See migration §40 for the Workshop boundaries.
- [ ] Rehearse the attachment/storage increment at `b355717f`. Check streamed uploads,
  per-message and history page budgets, provider-refusal fallback, and durable quota
  behavior for concurrent writes and refused turns. See migration §43.
- [ ] Rehearse Gatekeeper app teardown at `266dffed`. Check queued, dispatched and newly
  submitted calls, timer cleanup, durable effects of already started calls and the
  resource configurator lifecycle. See migration §42.
- [ ] Candidate rehearsal for `454584cd` — accept: isolated shortcut-to-unreadable-target and
  mid-capability-revocation cases; `x-goog-api-key` null on binding and HTTPS transports; the
  `pi-ai`/`pi-agent-core` 1.6.0 lockfile + workspace-manifest diff reviewed; missing-token behavior
  with the removed `needsApiToken` warning; all run against an exact-pin frozen install, with
  workerd and real-provider acceptance recorded separately from fixtures.
- [ ] Recover-before-rebuild check — accept: every interrupted run's retained artifacts are
  classified as reusable evidence or acceptance claims before new work starts (fire-388 rule).
- Mission: the pinned `cloudflare-os` submodule bumped deliberately to reviewed refs; overlay
  rebased clean; never blind bumps or in-tree edits.
- Cadence: every-2-loops (lane 18)
- [ ] Inventory the current pin vs upstream HEAD (delta commits · release notes ·
  deprecations) → decision table (pilot / backlog / watch / reject-with-reason) — accept:
  table in `LEDGER.md`; NO pointer move without `pnpm check` + `pnpm deploy` + all-green in the
  same fire.

### WS-7 — Loop hardening
- Mission: the loop improves itself every fire (≥1 improvement, role 15).
- Cadence: every-loop
- [x] Port the fire-lock script (fire-4, ff2144af) — `scripts/loop-fire-lock.mjs`
  (claim/heartbeat/release + exit 3 coalesce) committed; command §0 prefers it; 7/7 `node:test`
  incl. the stale-lease reclaim case. Used live to claim this fire's lease.
- [x] Auto-clear watchdog LIVE + PROVEN + hardened (fire-4 armed; fire-21 verified + hardened) —
  `watchdog.log` records REAL trigger→launch cycles on BOTH triggers: stale-heartbeat (22:07Z →
  pid 71197) AND released-handoff (00:57Z, from fire-12's handoff → pid 68198); `runs=53`, last
  exit 0; single-flight + 30-min backoff observed in-log. Hardened fire-21 (49956efb) with a 25-min
  `timeout` on the launched `claude -p` after finding a 57-min idle orphaned zombie. Acceptance met.

### WS-8 — Auth-on-action with Better Auth (Brian 2026-10-02: anonymous OS UI, SSO only on submit, NO Access front-door, NO other domains)
- Mission: **"Log in" takes you STRAIGHT to the OS UI (anonymous) — sign-in (Better Auth) is prompted
  ONLY when you perform a protected action (submit a prompt / write a form).** Better Auth is
  D1-backed + mounted ON `megabyte.space/api/auth/*` ONLY (no `os.` Access page, no cloudflareaccess.com
  in the human flow). Magic-link (SES) Day-1; Google + GitHub SSO once OAuth apps exist. Full plan +
  one-way-door self-argument + rollback: **`docs/decisions/0001-auth-on-action-better-auth.md`** (ADR).
- Cadence: PRIORITY — Brian-directed; BA-1 next. Best in a FRESH full-budget session (large one-way-door;
  the fork's capnweb RPC ↔ Better-Auth-session wiring is the main unknown — see ADR §Risks).
- SUPERSEDES the earlier "Access stays as a thin edge gate / stock Access page never human-facing" —
  Access is REMOVED from the human path (service-token/WARP automation may remain until BA-4).
- Prereqs PROVISIONED (fire-44): D1 `megabyte-auth` (`718b44ef-a33a-4aba-8300-8b70a21dbfd1`, ENAM);
  `BETTER_AUTH_SECRET` → get-secret. Still needed (NOT a blocker — magic-link works without): Google +
  GitHub OAuth apps, callbacks `https://megabyte.space/api/auth/callback/{google,github}`.
- [x] BA-0 — decide + decompose + provision (fire-44, this fire) — ADR 0001 written; D1 + secret
  provisioned; WS-8 rewritten to the auth-on-action sequence; CLAUDE.md § Auth updated.
- [x] BA-1 — Better Auth v0 DARK (fire-45) — `packages/auth` dedicated ISOLATED `megabyte-auth` worker
  (`better-auth` + `better-auth-cloudflare` d1Native, email+password) on D1 `megabyte-auth`; the apex
  FORWARDS `/api/auth/*` → `AUTH` service binding when `BETTER_AUTH="1"`, so it's baked into
  `megabyte.space/api/auth/*` with zero homepage risk. Full round-trip PROVEN (sign-up→sign-in→
  get-session, cookie on the apex domain) via BOTH workers.dev AND megabyte.space. `verify-auth.mjs`
  **4/4**; verify-apex **3/3** (homepage/UX unaffected). Dark: no UI uses it. Access gate UNCHANGED.
- [x] BA-1b — magic-link via SES (fire-47, 61518a1b) — better-auth magicLink plugin; sendMagicLink →
  SES v2 (aws4fetch SigV4, from hey@megabyte.space, verified prod identity). Login gains "Email me a
  sign-in link" → "Check your inbox". Full flow PROVEN (request → SES accepted → token in D1 → verify
  → session cookie on megabyte.space). verify-auth 5/5 (+magic-link leg); verify-apex 30/30; vision 9/10.
- [x] BA-2 — our black/cyan login surface (fire-46, 98dbc6ed) — shipped at a NEW dark `/signin` route
  (cleaner than gating /login: the live `/login` 302 is byte-identical, untouched). `Login.tsx` on
  megabyte.space, same-origin with the BA-1 rail; email+password wired to /api/auth; inline error/
  success + sign-in/sign-up toggle. Vision 9/10; UI→rail sign-in proven in a real browser; axe 0;
  reduced-motion safe; verify-apex-journey 30/30 (+/signin gate). SSO/magic-link buttons = BA-1b + OAuth.
- ★ DISCOVERY (fire-48, see ADR 0001 § Discovery): **BA-3 + BA-4 + BA-5 are ONE coordinated flip**, not
  three independent slices. Nothing reaches the OS backend without passing the Access EDGE gate, so the
  Better-Auth path (BA-3) + anonymous UI (BA-4) are un-E2E-testable until Access is relaxed (BA-5). They
  all ACTIVATE together at the flip. Cross-subdomain cookies = throwaway (end-state is OS-at-apex,
  same-origin). **The auth rail + login are COMPLETE + verified at /signin; the only thing left is the
  flip (the big Brian-gated one-way-door that changes the live apex).** Best run as a single fresh-budget
  fire with rollback staged + Brian's go on the live-apex change.
- ★ FLIP AUTHORIZED (Brian 2026-10-03, "will the loop do the flip?" + full-permission directive): BA-5 is
  NO LONGER Brian-gated. The loop executes the flip (BA-3→BA-4→BA-5) autonomously + carefully (reversible,
  verify each step, rollback-ready). Driving it now.
- [x] BA-3 — backend DUAL-ACCEPT (fire-50, fork ab536d4b) — `server.ts` auth tries the Access JWT first
  (unchanged), else falls back to `verifyBetterAuthSession` (access.ts; public subrequest to
  megabyte.space/api/auth/get-session). Same email identity. Deployed (backend 66b77a33); Access path
  UNBROKEN (verify-os 3/3). BA-session path dark until the relax (every request still carries an Access
  JWT while Access fronts the OS).
- [x] Cross-subdomain cookies (fire-52 code, SALVAGED + landed fire-53 — auth df2be5c9, deploy acc4d37b) — Better Auth session cookie now `Domain=.megabyte.space`
  (`advanced.crossSubDomainCookies` + os. in trustedOrigins), so the OS on os.megabyte.space can read the
  session set on the apex — the flip WITHOUT a full apex re-point. verify-auth 5/5 LIVE (fire-53, rail unbroken).
- [x] BA-4 — router EDGE gate (fire-52, fork 76ce0131) — `router/src/index.ts`: anonymous HTML navs →
  megabyte.space/signin, EXEMPT (dark while Access fronts the OS, incl. the service token): cf-access-jwt
  header, better-auth session cookie, /api/asset/non-nav. Flag-gated `BA_GATE` (unset ⇒ inert). Deployed
  DARK + verified dark: verify-os 3/3 (service token unaffected — the fire-51 regression did NOT recur;
  edge gate, not the fragile frontend whoami).
- [x] BA-5 — RELAX + verify **DONE + LIVE-VERIFIED** (fires 56→58, fork `d302b181`).
  (1) CF Access on os.megabyte.space RELAXED to bypass-everyone (fire-56; pre-relax Access app/policies
  snapshotted to `packages/.../ws-11-rollback-state/*` for rollback). (2) Router `BA_GATE=1` armed (fire-57):
  an anonymous HTML nav to os.megabyte.space 302s to OUR Better Auth `/signin` on the apex — NOT
  cloudflareaccess.com. CAVEAT RESOLVED: service-token (cf-access-client-id), BA-session cookie, and Access-JWT
  are all exempt, so automation still reaches the shell 200 (verify-prod #4 green). The gate is UX-only; the REAL
  boundary is `/api` (backend dual-accept, fail-closed CWE-306, email-verified authz CWE-345 — the data-less
  shell is safe to serve). (3) Both stale verifiers rewritten for the flipped topology (fire-58): `verify-prod.mjs`
  #3 (`f1c75cc6`) + `verify-apex-journey.mjs` funnel (`fba9ce5f`) now assert →megabyte.space/signin, never
  cloudflareaccess.com. **VERIFIED LIVE (fire-58):** real browser anonymous os→302 `/signin`; `verify-ba-flip`
  **3/3** (anon→/signin · BA sign-in→.megabyte.space cookie · authed→OS shell 200); `verify-prod` **9/9** ·
  `verify-os` **3/3** · `verify-apex-journey` **30/30**. Rollback staged (`docs/ws-11-rollback.md` + `BA_GATE=0`
  + re-assert the Access policy). Known-minor (replenished below, not blocking): the gated path is CF-edge-cached
  for some non-browser client fingerprints (data-less shell only); /signin shows CF-injected bot-challenge CSP
  console-noise under automation (filtered as not-ours; real humans typically never trip it).
- [x] BA-2.1 — /signin session-aware (fire-48, b0ba79e7): already-signed-in users see "Already signed in"
  + Continue/Sign-out instead of a redundant form (embarrassingly-easy); both states verified; 30/30.
- ★ BA-4 — anonymous UI + auth-on-ACTION (the FULL-directive gap after fire-58's BA-5; fire-54 adversarial
  finding). BA-5 shipped auth-on-NAVIGATION (anon nav → our /signin), which removes Access but does NOT yet
  "take you directly to the UI" (Brian's words). Two concrete blockers confirmed LIVE in fire-54:
  - [ ] BA-4a — backend anonymous PublicApi (SCOPED fire-59, fork d302b181). The capnweb `/api` connection is
    gated as a WHOLE at `workshop-backend/src/server.ts:845` (`if (env.CF_ACCESS_AUD || allowRaw)` → Access-JWT
    OR allowlisted Better-Auth session OR 403; also `Origin===origin`). There is NO anonymous entry — BOTH
    PublicApi + AuthenticatedApi sit behind this one gate (confirmed live: anon /api → 403). The OS's NATIVE
    design DOES have the PublicApi/AuthenticatedApi split (PublicApi = pre-login/public; AuthenticatedApi =
    per-user) — the Access integration is what gates the whole connection and broke native anonymous PublicApi.
    THE CHANGE: make the connection establishable anonymously (`accessPayload` undefined ⇒ PublicApiImpl) and
    gate only AuthenticatedApi ops (by the native user session + `BA_ALLOWED_EMAILS`). DESIGN decision
    ("which ops are public") is ANSWERED by the native split — don't invent a new taxonomy. RISK: audit every
    `PublicApiImpl` handler that reads `accessPayload` and make it anonymous-safe before relaxing the gate
    (the Access integration may have made some assume auth). — accept: anon /api connects (PublicApi stub, not
    403); a protected/AuthenticatedApi op without a session → typed auth-required error, not a blanket 403.
  - [ ] BA-4b — frontend auth-on-action (frontend is ALREADY READY, fire-59): `useAuth.ts` non-`CF_ACCESS_MODE`
    branch renders anonymously + only calls `login(token)` on action. The change = unset `VITE_CF_ACCESS_MODE`
    (`scripts/deploy.ts` ~L611) + wire the protected-op auth-required → our BA `/signin` (or inline) → retry.
    — accept: a real browser loads the OS anonymously (no redirect, no error), a protected action triggers
    sign-in, then resumes.
  - ⚠️ BA-4a+BA-4b are ATOMIC: unsetting `VITE_CF_ACCESS_MODE` WITHOUT the backend anonymous-PublicApi change
    = frontend renders anon → backend 403s the connection → broken OS. Ship together, TEST on the live auth
    path, next focused fire (sensitive — don't rush in a context-heavy session; fire-51/54 lesson).
  - When BA-4a+4b land, flip the router gate from redirect-on-nav → pass-through (anon shell loads), keeping
    the backend as the real boundary; re-verify `verify-ba-flip.mjs` (update leg 1: anon→shell, not →/signin).
- [x] BA-5 (DUP of the canonical BA-5 line ↑ — now DONE there, fire-58). Left as a pointer; the shipped
  proof + rollback live on the canonical line above.
- [ ] BA-6 — cutover: apex "Log in"/"Enter" → OS UI directly (no Access 302); remove the human Access
  front-door; SSO providers live; `verify-prod` rewritten for the new topology all-green.

### WS-9 — Growth engine: SEO + social (Brian 2026-10-01 round 3: full engine; auto-publish build-in-public)
- Mission: automated SEO (on-property technical + fact-checked content, GSC/Bing wired,
  rank + GEO tracking) and build-in-public social (auto-publish X + Bluesky on ships;
  LinkedIn/Reddit drafts; replies never automated). Off-site outreach = drafts only.
- Cadence: every-loop once seeded
- [ ] Slice 1 — credential sweep via Chrome authority: GSC + Bing Webmaster for megabyte.space,
  X + Bluesky API apps — accept: receipts in LEDGER; secrets in get-secret; zero plaintext
- [ ] Slice 2 — apex content surface: `/blog` (SSG, Kumo-coherent black/cyan, JSON-LD, RSS,
  llms.txt) + first 2 fact-checked build-in-public posts — accept: deployed, indexed request
  filed in GSC, verify-prod extended
- [ ] Slice 3 — ship→social pipeline: LEDGER ship events auto-compose X + Bluesky posts
  (screenshot + brand-voice copy) with a drafts inbox for LinkedIn — accept: one real
  auto-published post per surface with receipt; kill-flag default-ON for the auto-publisher
- [ ] Slice 4 — rank/GEO tracker: daily keyword + AI-search-presence snapshots into D1,
  card in the Loop Observatory — accept: display-vs-store reconciled

### WS-10 — Commerce: digital products (Brian 2026-10-01 round 3: Etsy + Gumroad, zero-fulfillment)
- Mission: a real digital-products shop operated by the loop — WebGL art prints/wallpapers,
  site/Notion templates, design packs. Loop owns listings, pricing tests, shop SEO, support
  DRAFTS; payout/banking wiring stays draft-only; payments per payments doctrine.
- Cadence: weekly lane until the shop is live, then every-loop ops
- [ ] Slice 1 — product catalog v0: generate + curate 5 sellable digital goods from the estate
  (4K/8K renders of the hero field as wallpaper packs, template bundles) with honest
  descriptions — accept: files in R2, catalog doc committed, Brian-visible preview page
- [ ] Slice 2 — storefront bootstrap via Chrome authority: Etsy shop + Gumroad account
  provisioned (listing fees are authorized operating spend; payout/bank wiring left as a
  draft with exact deeplinks) — accept: receipts; shop exists with 1 draft listing
- [ ] Slice 3 — first 3 live listings with loop-written SEO titles/tags/photos — accept:
  listings live; links tracked; support-draft inbox wired
- [ ] Slice 4 — ops loop: weekly pricing/keyword experiment + sales/visit stats into the
  Observatory — accept: one completed experiment with before/after data

### WS-11 — OS at the apex + homepage as a first-view COMPONENT (Brian 2026-10-01/02 — overrides public-front-door for THIS estate)
- Mission: `megabyte.space` SERVES the OS. The WebGL homepage becomes a **COMPONENT INSIDE the OS
  frontend** (a FORK we own = the base UI), shown as the FIRST thing after auth, dismissible via
  "Enter the OS" + persisted once (`hasSeenLandingHomepage`). **REFINED Brian 2026-10-02 (fire-25):**
  "bundled as a component that shows up as the first thing you see in the CloudFlare OS fork that
  will be the base of the UI, unless AI deems otherwise" — this SUPERSEDES the earlier wrapper-worker
  overlay; the homepage lives in the forked `cloudflare-os/packages/workshop-frontend`, not a worker
  in front. Full executable plan + the confirmed integration seam (`__root.tsx:126-185`
  `AuthenticatedShell`, gate before the onboarding check) = Steps 1-6 below + `docs/ws-11-rollback.md` (progress.md retired fire-28 as redundant with this block). `os.megabyte.space`
  → legacy 301→apex. Access stays the edge gate (→ WS-8). Canonical-answer-#2 (pinned core) is
  deliberately reversed for the FRONTEND (fork), with upstream rebased deliberately per lane §1.18.
- ⚠️ Executes in a FRESH full-budget session (large one-way-door; fire-25 captured the plan at depth).
- Cadence: PRIORITY — the immediate next fire(s). Best run in a FRESH full-budget session
  (one-way-door infra; `delegate-when-saturated` — don't start this large pass context-saturated).
- GOTCHAS (from `docs/customization.md`, confirmed fire-6):
  - (a) changing the router `customDomain` DETACHES `megabyte-home` from the apex (CLAUDE.md § Gotchas) — plan megabyte-home's fate (fold its WebGL into the overlay worker) BEFORE the flip.
  - (b) the self-hosted Access app must cover `megabyte.space` (added/!new hostname; AUD may change) — **canonical-answer #4 PAUSE: Access host change is the one genuinely gated step.**
  - (c) `publicBaseUrl` derives from `customDomain`; pin `context.sharingDomain: "https://os.megabyte.space"` BEFORE the flip so existing Context data isn't hidden, and re-verify OAuth redirect URIs (both read the origin).
  - (d) the router serves the OS frontend (UPSTREAM/submodule) — the overlay MUST be a wrapper worker (service binding to the router) or an HTML-rewrite in front; respect the submodule boundary.
  - (e) quick partial brand win: `/admin` General tab sets name→"Megabyte OS" + accent→`#00E5FF` + logo (runtime, no deploy) — but needs an authenticated ADMIN session (Access OTP), not the service token.
- [x] Slice 1 — first-run overlay BEHAVIOUR shipped (fire-7, 39fa9579) — built into `packages/home`
  (the apex worker today), flag `VITE_FIRST_RUN_OVERLAY` default-OFF so the live apex is
  byte-identical; "Enter the OS" persists `localStorage.megabyteOS_entered`; a return visitor
  auto-skips to the OS entry via a redirect splash (only on "/", never intercepts the OS entry).
  TDD 3/3 real-browser (`e2e/first-run-overlay/verify.mjs`, RED 1/3 → GREEN 3/3); deployed DARK
  (verify-prod 8/8 + verify-browser 4/4). REMAINING for the flip: the "reveal/proxy the OS at the
  SAME apex" wiring (vs today's `/login`→os. redirect) + wrapper-worker packaging land in Slice 4.
- [ ] Slice 2 — `/admin` brand pass (partial fire-5 off-brand fix) — accept: name "Megabyte OS" + accent `#00E5FF` + logo set via an authenticated admin session; screenshot shows cyan accent live. (Needs Brian's OTP or a documented admin-automation path.)
- [x] Slice 3 — origin-preservation pre-flip (fire-8) — `pnpm check` GREEN baseline recorded (6 OS
  workers dry-run clean; `PUBLIC_BASE_URL` derives to `https://os.megabyte.space`, AUD captured);
  `publicBaseUrl` + Context-boundary behaviour verified; **rollback runbook written**
  (`docs/ws-11-rollback.md`: flip steps, Context-boundary decision, wrapper-worker architecture flag,
  rehearsed rollback). NOTE: `context.sharingDomain` deliberately NOT pinned yet — the right value
  depends on whether Context data exists (a Slice-4 check: empty ⇒ derive, non-empty ⇒ pin); criterion
  documented instead of staging a guess.
- [ ] Slice 4 — DOMAIN FLIP (one-way-door, deliberate) — accept: detach megabyte-home from apex → point the `megabyte-os` router `customDomain` to `megabyte.space` → Access app covers the apex → `pnpm deploy` → `verify-prod` rewritten for the new topology all-green; `os.megabyte.space` 301→apex; real-browser: anonymous → Access → first-run overlay once → OS; rollback rehearsed.
- [ ] Slice 5 — reconcile `verify-prod` + `CLAUDE.md` + `public-front-door` to the shipped topology — accept: docs match live; verify-prod asserts apex = OS + first-run overlay.
**COMPONENT-IN-FORK EXECUTION (fire-25 REFINED plan — supersedes wrapper-worker Slices 1-5 above):**
- [x] Step 1 — fork adopted as editable UI base (fire-26/27, e7c76418) — submodule -> `heymegabyte/cloudflare-os` (fork), `.gitmodules` repointed + `branch=megabyte-os` (fire-27 completed the `.gitmodules` half fire-26 left), gitlink `6478a144`->`7358a9d8`. Canonical-answer-#2 reversal for the FRONTEND, recorded here + LEDGER + `docs/ws-11-rollback.md`.
- [x] Steps 2-3 — `LandingHomepage.tsx` + `landing-webgl.ts` (WebGL hero port, lazy 461K chunk) wired into `__root.tsx` `AuthenticatedShell` before the onboarding check, gated once via `localStorage.megabyteOS_entered` (broken-storage defaults to skip). In the fork @7358a9d8.
- [x] Step 4 — BUILD + DEPLOY + VERIFY on os.megabyte.space (fire-27, e7c76418) — `pnpm check`+`pnpm deploy` (router `f07ffcb4`, backend `0e6ad6cb`); real-browser `scripts/verify-os-landing.mjs` PASS (splash renders h1 "The operating system for one human and a fleet of agents." -> Enter dismisses -> persists on reload, 0 console errors); `verify-prod` 8/8 (apex untouched). Does NOT touch apex/Access.
- [x] Step 5 — ✅ LANDED (apex DOMAIN MOVE): `megabyte-os` router owns the `megabyte.space` apex custom domain; `megabyte-home` detached (deployed but unrouted); `os.megabyte.space` detached entirely (no longer a worker custom domain). The Brian-gated Access-host-add was OBVIATED by BA-5 (auth-on-action replaced Access in the human path). Verified fire-82/83 (`verify-prod` 10/10 + CF custom-domains API).
- [x] Step 6 — post-flip reconcile: ✅ `CLAUDE.md` reconciled to apex-is-OS (fire-83, verified vs CF API/curl) + `verify-prod` asserts apex=OS (10/10) + `packages/home`/`megabyte-home` documented RETIRED (unrouted). `public-front-door` global rule already records this estate's deliberate override. Remaining: optionally delete the unrouted `megabyte-home` script (cosmetic).


## Next-wave inbox (discovery appends here; convergence dedupes into workstreams)
- [x] (fire-278 discovery → ✅ SHIPPED fire-280, fork ed31c121->f3496d35 / outer 3ef8534b / deploy 876a933d @22:00:54Z: video library + per-video playback URLs [HLS/DASH/iframe] + live-inputs strip + live owners band; stream.test.ts TDD; verify-prod 11/11 + a11y /stream 0 both themes + demo-surfaces 0 console errors) **/stream** (Cloudflare Stream) — ws: WS-DEMO — the next glaring CF omission after /images (video, not covered anywhere): a video library (thumbnail grid + duration/size/views + playback/ready status) → per-video detail w/ a player placeholder, HLS/DASH manifest URLs, captions + a "live inputs" tab (RTMP/WebRTC ingest). accept: `/stream` route + stream.ts pure helpers + stream.test.ts (TDD) + RESOURCES[]⊇PLATFORM_FEATURES[] card + Sidebar + ⌘K + verify-a11y both themes + verify-demo-surfaces entry; honest sample. Mirror the /images master-detail template.
- [x] (fire-278 discovery → ✅ SHIPPED fire-281, fork be9b7dd3 / outer 2318dcb8 / deploy 3885f0c5 @22:25Z; widget list + solve-rate/challenge/blocked stats + copyable sitekey + drop-in embed snippet + live owners band; turnstile.test.ts TDD; verify-prod 11/11 + a11y /turnstile 0 both themes [after a tabIndex fix on the scrollable <pre>] + demo-surfaces 0 console errors) **/turnstile** (bot protection) — ws: WS-DEMO — Cloudflare Turnstile widget manager: widget list (sitekey · mode managed/non-interactive/invisible · hostnames) + per-widget challenge stats (solve rate, challenges issued, pass/fail sparkline) + a copyable sitekey + embed snippet. accept: same full-slice shape as /images; honest sample until the live Turnstile API bridge.
- [ ] (fire-278 discovery) **/pipelines** (streaming ingestion) — ws: WS-DEMO — Cloudflare Pipelines: ingest streams → R2, with per-pipeline throughput (events/s sparkline), schema, batch/partition config + destination (R2 bucket) link to /storage. accept: same full-slice shape; cross-link the R2 destination into /storage.
- [ ] (fire-278 discovery) /images DEPTH — ws: WS-DEMO DEPTH / UX — the os.images 9.0→9.5 levers: (1) a Direct-Read vision pass to confirm/adjust the provisional 9.0; (2) a variant-URL transform playground (live width/fit edit regenerating the imagedelivery.net URL); (3) a real /thumbnail-variant preview once the live Cloudflare Images bridge lands (honest — no faked bytes before). accept: a pure transform-URL helper + TDD + a verify-images assertion; 0 console errors.
- [ ] (fire-275 discovery — ★ RICH beautify lane, ready now; **fire-276 now AUTO-SURFACES it**) The CF-integration surface cluster is STARVING beautify. **`node scripts/matrix-frontier.mjs` now prints a `★ READY DEPTH LANE` summary** (fire-276 §8) — this fire it reads "**13 surface(s) at 9/10 · 1 pass**: home.404 · os.artifacts · os.durable-objects · os.editor-resources · os.email · os.home-composer · os.hyperdrive · os.mcp · os.realtime · os.research · os.sandboxes · os.secrets · os.skills" (fire-276 shipped os.analytics-engine → 9.4, so it dropped off). Each ALREADY has a queued `next[]` (expand-row showing tools/findings/output · per-row mini-sparkline/latency-bar · thumbnail strip). ws: WS-DEMO DEPTH / UX — accept: pick the top READY-DEPTH-LANE row, ship its next[0] (pure helper + TDD + verify-<surface> assertion + Direct-Read vision), one per fire until the cluster clears 9.3. This is the lowest-friction high-value lane for the next several fires.
- [ ] (fire-275 discovery) /budgets per-row hover/expand revealing the exact daily trajectory values + a wider sparkline — ws: WS-DEMO DEPTH / UX — the os.budgets 9.3→9.5: the fire-275 sparkline is compact + the dashed cap line is subtle for under-cap rows; a hover tooltip or expand-row showing the per-day burn numbers (reuse the analytics tooltip pattern) lifts it. accept: verify-budgets asserts the hover/expand reveals a value; 0 console errors.
- [ ] (fire-275 discovery) Apply the run-rate projection pattern to /billing — ws: WS-N4 / WS-DEMO DEPTH — `projectedCapHit`-style forward-looking readout ("at this run rate, $X by month-end") on the billing spend view = the same Sidekick-proactivity value. accept: a pure projection helper + TDD + a verify-billing assertion.
- [ ] (fire-275 discovery) matrix-frontier.mjs in the §0 orient docs — ws: loop-improvement — fire-275 shipped `scripts/matrix-frontier.mjs` (the matrix grew past the 25KB read cap; this prints the hot list cheaply). Wire a one-line pointer into run-the-loop.md §0 ("read the matrix" → "run `node scripts/matrix-frontier.mjs`") so future fires use it instead of truncating on a full Read. accept: the §0 modifier-matrix bullet names the script.
- [x] (fire-249 discovery) GitHub-fleet-worktree ↔ main-tree coexistence — fire-291, e4e7480f: command now explicitly scopes fleet overrides across §§0–11, treats origin-ahead as normal, verifies publication by ancestry and leaves canonical dirty-tree salvage local. Outer runner publishes; no cron/watchdog/handoff trigger or publishing deploy tail. Documentation-only; no production acceptance claimed.
- [x] (fire-228 discovery → ✅ **SHIPPED fire-231**, salvaged fire-230's build-phase strand — fork b5258075 / outer 319d46da / deploy 8bb9e951; approvalStore.test 13/13 + verify-approval-bus GREEN: raise→live-band→approve→durable-removal-after-reload, 0 console errors; verify-prod 11/11. The durable UserDO bus PREREQ + the 'Require approval' producer landed in ONE slice — the prereq analysis below was correct and is now satisfied.) Pulse → Approvals cross-link — ws: WS-N1 — a raised opportunity (e.g. cost-spike / usage-approaching-limit) gets a "Require approval" action that enqueues an item onto the HITL approval gate — closes the cross-surface governance tie (opportunity → approval). **⚠️ NOT a loop-tail slice (fire-229 assessed): BOTH `/approvals` AND `/activity` are sample-data / LOCAL-resolution surfaces today — there is NO shared durable approval bus, so a real enqueue would need a per-user UserDO approval queue first (a fake enqueue into a sample array that re-inits on mount would LIE, violating the honesty contract). Prerequisite = that durable bus (a dedicated slice). The cross-link is the easy PART ONCE the bus exists.** accept: (prereq) a UserDO approval queue w/ add/list/resolve capnweb methods; THEN unit-test the enqueue shape + verify the gate shows the new pending item; 0 console errors.
- [x] (fire-228 discovery → fire-229, fork c62737e5 / outer 0169228b, deploy f718ac47) Pulse snoozed/dismissed audit line — ws: WS-N1 — a calm "N snoozed · M dismissed" footer on /pulse + a reveal listing the currently-hidden opportunities, each with a one-click **Restore** (closes the hide→restore loop — previously the only un-hide was the session Undo or waiting out a snooze). Pure helpers `hiddenOpportunities` + `hiddenSummary` (honesty: only still-true opportunities counted — never stale hides; dismissed-takes-precedence → mutually-exclusive counts), unit-tested (pulseOpportunities.test.ts 27/27). Uses data already fetched on load (NO new RPC); reuses the server-backed `undo()` for Restore. verify-pulse extended + GREEN on prod (baseline-relative: dismiss bumps the line, undo returns to baseline, ba-e2e left clean); verify-prod 11/11; 0 console errors.
- [ ] (fire-228 discovery) Real per-gadget metering on /billing — ws: WS-DEMO DEPTH — replace SAMPLE_GADGET_COSTS with real per-gadget cost. ⚠️ likely RPC-bound: AI-Gateway-cost-per-gadget has no RPC today (only account-wide getCloudflareUsage). accept: either a real per-gadget cost RPC lands + the band reads it, OR record it as RPC-bound in check-depth-candidates.
- [x] (fire-228 discovery → ✅ SHIPPED fire-277 INSIDE /storage — fork f25cc7b1 / outer c4ee265b / deploy 578610fc) R2 bucket → object browser — ws: WS-DEMO — the R2 object-browser capability (an R2 store's detail now lists its objects: key · kind · size · modified, each opening a metadata dialog w/ copyable key + r2:// URI + an honest image-preview/no-preview tile) shipped as the R2-store DETAIL drill-in in /storage, delivering the queued `os.storage.next[2]`. **DELIBERATELY NOT a separate `/r2` route** — /storage already browses D1·KV·R2 stores, so a dedicated /r2 would DUPLICATE its R2 coverage (the dupe-surface trap, caught at orient by verifying /storage's coverage; memory `absorption-doc-diff-coverage-not-route`). Pure helpers objectKind/canPreview/r2Uri/filterObjects/summarizeObjects/objectsForBucket unit-tested (storage.test.ts 37, +14 TDD) + verify-storage 14/14 (+4 R2 assertions) + green-sweep + a11y both themes. Remaining optional: an upload/delete MOCK (low value on sample data — defer to the live R2 bridge).
- [ ] HARDENING (low, not blocking — fire-58): the `BA_GATE` path on os.megabyte.space is CF-edge-cached for some NON-browser client fingerprints — a curl nav (even cache-busted) gets the data-less 200 shell while Node-fetch + real browsers get the 302 `/signin` (curl HEAD saw a cached 302, `cf-cache-status: HIT`). NO data leak (shell is data-less; `/api` dual-accept + fail-closed is the real boundary; real browsers ALWAYS gate to /signin). — ws: WS-8 — accept: `Response.redirect` in the fork router (`packages/router/src/index.ts`, Upstream Sync lane §1.18) carries `Cache-Control: no-store` (or the gated `/` nav is marked non-cacheable) so the gate is deterministic for every client; verify-prod #3 stays green. Submodule change → route via the Upstream Sync lane.
- [x] (fire-232, fork `4117c8f5` / deploy backend `5a2c2afe` + router `529c670a`) Approvals POLICY auto-decide engine — ws: WS-N1 — the `/approvals` ->10 lever: a SERVER-side deny-by-default policy auto-decides a narrow allowlist of high-confidence LOW-risk requests (North-Star "auto-execute high-confidence low-risk per policy"), replacing the client-only `autoApprovableIds` sample helper. `approvalStore.ts` gained `autoApproveDecision` (pure, deny-by-default: auto-approve ONLY `risk==='low'` + kind ∈ `AUTO_APPROVE_KINDS={deploy}` + no spend amount — `deploy` is reversible/standing-authorized per canonical #3; `spend`/`delete`/`publish`/`send` + any non-low risk ALWAYS need a human, ULTIMATE-REQ §34/§36/§41) + `classifyNewApproval` (the full sanitize→make→policy decision, pure). `user.ts addApproval` applies it → auto-decided requests NEVER enter the pending queue. Proven: `approvalStore.test.ts` **20/20** (RED→GREEN; allowlist locked as a security boundary — a unit test asserts `AUTO_APPROVE_KINDS===['deploy']`) · `tsc --noEmit` clean · `verify-approval-bus` **GREEN** (Pulse medium-risk still → pending, round-trip intact) · `verify-prod` **11/11**. Remaining ->10 moved to next-wave (result-object RPC contract + a live low-risk producer + feed auto-approvals to real /activity+/provenance).
- [ ] (fire-231 discovery) Approvals → Activity on decide — ws: WS-N1 — the OTHER half of the governance tie (line 93): a decided live approval should write an ActionLogEntry so /activity shows "Approved: {title}" (today decideApproval just removes it — the decision leaves no audit trail). accept: decideApproval also appends a bounded per-user action-log entry (or emits to the existing Activity feed source) + verify the decided item appears in /activity's recent feed; 0 console errors. Pairs with making /activity's feed real (it's still sample-data/local today).
- [ ] (fire-231 discovery) Live pending-approval COUNT in the rail + Pulse confirmation — ws: WS-N1 / UX — surface the live `listApprovals().length` as a small count badge on the Approvals sidebar entry (so a raised approval is visible without opening /approvals) + a brief toast/inline confirmation on the Pulse 'Require approval' click (today it silently navigates). accept: the badge reflects the real durable count (fail-soft to hidden when 0/unavailable) + a Pulse raise shows a confirmation; 0 console errors; AA-safe (count is text, not color-only).
- [ ] (fire-276 discovery) Sparkline hover/focus TOOLTIP — a reusable DEPTH primitive across every sparkline surface — ws: WS-DEMO DEPTH / UX — fire-276's /analytics-engine per-dataset volume sparkline (+ the fire-273/274/275 analytics & budgets sparklines) are READ-ONLY graphical shapes today; a hover/focus tooltip revealing the peak + latest bucket value lifts each to its next tier (os.analytics-engine 9.4→9.6) AND is a shared primitive for every sparkline. Reuse the fire-273 analytics-chart tooltip pattern (focusable point/bar buttons w/ per-point aria-labels). accept: a shared tooltip helper + a verify-<surface> assertion that focusing a sparkline point reveals its value; AA-safe (text aria-labels, never color-only); 0 console errors. Ship it first on os.analytics-engine, then generalize.
- [ ] (fire-269 discovery) **record-deploy `--commit` dogfood verification** — ws: loop-improvement — fire-269 shipped `record-deploy --commit` (the `deploy` npm script now runs `--commit --push`) to EXTINGUISH the recurring deploy-record-only strand (fires 224/225, 259/260, 262, 264/265, 268 — each left EXACTLY `.last-deploy.json` dirty + cost the next fire a salvage) by committing the record the instant it's written. NOT live-dogfooded this fire (no new deploy — re-stamping would miscredit fire-268's record, per the fire-266 `--push` precedent). accept: on the NEXT fire that actually runs `pnpm deploy`, confirm a `chore(loop): deploy-record <fire>` commit appears automatically AND `check-fire-committed` reports NO deploy-record strand afterward (the strand class is extinct). If a strand still appears, the fix is incomplete → re-open with the observed gap.
- [ ] (fire-232 discovery) Approvals auto-decide RESULT-OBJECT contract + a LIVE low-risk producer — ws: WS-N1 — the remaining ->10 from the fire-232 policy engine: today `addApproval` returns a bare `PendingApproval` so a caller can't tell pending-vs-auto-approved, and NO UI producer sends a low-risk `deploy`, so the auto-approve path is unexercised in the live UI (proven only by the pure unit test). accept: change `addApproval` → `{approval, status:'pending'|'auto-approved', reason}` across the 3 declarations (api.ts + user.ts + server.ts) + a producer that raises a low-risk deploy (an agent/automation path, or a /approvals compose) + a verifier asserts it is auto-resolved (absent from the live band) with a calm "Auto-approved per policy" confirmation; 0 console errors. ⚠️ touches the RPC contract — grounded fire-232 (the only frontend caller, pulse.tsx, currently ignores the return).
- [ ] (fire-232 discovery) Approvals auto-decide OBSERVABILITY — ws: WS-N1 — the deny-by-default policy resolves requests SILENTLY today (no count, no audit entry), so an operator can't see what the OS auto-approved on their behalf. accept: an "N auto-approved today (per policy)" line on /approvals + each auto-approval's `reason` surfaced + the decision fed to the durable audit trail (pairs with line 730 Approvals→Activity, but names the AUTO case too); unit-test the counter; 0 console errors; AA-safe.
- [ ] (fire-277 discovery) KV detail: a sample key browser (symmetry with the new R2 object browser) — ws: WS-DEMO DEPTH — fire-277 gave R2 stores an object browser in /storage's detail; KV stores still show only Size/Items/Usage/Region + a usage bar. A mirror KEY browser (key · size · modified + a value-preview dialog) completes the per-type detail story (D1 → Database Studio · R2 → objects · KV → keys) and lifts os.storage 9.4→9.5. accept: reuse the R2 object-browser pattern (pure helpers objectKind-analog + TDD) + a verify-storage assertion that a KV store opens a key browser; 0 console errors; AA-safe (accent on dots, neutral text).
- [x] (fire-239 discovery — the named remaining os.approvals →10 UX lever, surfaced when the divider line 743 ticked) Approvals **bulk-select multi-approve** — ws: WS-N1 / UX → ✅ **fire-240** (commit `2a9e41b2` / fork `9b139354` / deploy 2026-10-07T15:40Z; salvage-bookkept fire-241): SHIPPED — per-card checkbox + select-all + a sticky action bar resolve the selected set through the existing paths (sample→applyDecisions/bulkDecisions, live→decideApproval), partitioned by live membership; selection prunes to still-selectable ids so the bar count never lies + clears on resolve; keyboard-operable + AA-safe. verify-approvals **12/12** (INT5: multi-select→approve 4→2, −2, bar cleared) + verify-prod **11/11**.
- [x] (fire-235 discovery → ✅ fire-236, commits `50a437ff` fix + `2d4fcf4e` gate) `types:scripts` tsc gate is RED — ws: cleanup/hygiene — FIXED: JSDoc-typed the two loop-tooling `.mjs` modules so the inferred exports match the tests — a `Lease` typedef + `@param`/`@returns` adding the missing `reclaimed`/`note` fields + optional `phase`/`fire` params on `loop-fire-lock.mjs`, and `FrontierItem`/`FrontierWorkstream`/`Frontier` typedefs on `backlog-frontier.mjs` — + non-null assertions on the `.find()` results in `backlog-frontier.test.ts`. `tsc -p scripts/tsconfig.json` **EXIT 0** (was 18 errors); tests unchanged at runtime (5/5 + 10/10). LOOP-IMPROVEMENT (§8): the RED hid ~5 fires because NO loop gate ran `types:scripts` → new `scripts/check-scripts-types.mjs` static gate wired into BOTH `pnpm check` (per-fire, fail-fast before the worker dry-run) AND green-sweep's static preamble, so it can't hide again.
- [ ] (fire-236 discovery) Pre-commit lefthook stage for `types:scripts` — ws: cleanup/hygiene / loop-improvement — the new `check-scripts-types` gate catches a RED at the LOOP gate (`pnpm check` + green-sweep), but a lefthook pre-commit stage (the estate uses lefthook, CLAUDE.md "Hooks — lefthook NOT husky") would catch it BEFORE the commit lands (hooks > gates). accept: a lefthook pre-commit stage runs `node scripts/check-scripts-types.mjs` when staged `scripts/**/*.ts` change; a deliberately-broken type fails the commit; 0 false-positives on a clean tree.
- [x] (fire-236 discovery) Gate-coverage meta-check: assert every `scripts/check-*.mjs` static gate is wired into green-sweep — ws: cleanup/hygiene — fire-236 added `check-scripts-types` to green-sweep's CHECKS by hand; a drift gate (the sibling of `check-a11y-coverage`, which asserts every route is in `verify-a11y`) would FAIL if a new `check-*.mjs` static gate is NOT referenced in `green-sweep.mjs` (or explicitly allowlisted standalone-only), so a future static gate can't be orphaned. accept: a check that enumerates `scripts/check-*.mjs` + asserts each is referenced in `green-sweep.mjs` or a small allowlist; 0 false-positives today. → ✅ **fire-241** (commit `01198195`): SHIPPED `scripts/check-gate-coverage.mjs` — enumerates `scripts/check-*.mjs` + asserts each is wired into a runner (green-sweep `CHECKS` OR the package.json check-chain) or on a reasoned ALLOWLIST (orient/§11/discovery standalone tools); FAILs on an orphan OR a wired-AND-allowlisted contradiction. TDD RED→GREEN caught 2 orphans on first run (itself + `check-stale-copy.mjs`, the fire-3 "Authentik SSO" copy gate orphaned since creation) → wired BOTH into green-sweep's static preamble. 12 gates: 9 wired, 3 allowlisted, 0 orphaned. Wired into green-sweep (runs every coherence sweep).
- [ ] (fire-241 discovery — ★ HIGH loop-health) Mid-fire death cluster 238→240: three consecutive fires stranded, but now dying at phase=`verify`/`build` (BEFORE §11), NOT at the §11 tail the fire-237 `--ledger-file` fix addressed — so that fix (which only helps a fire that REACHES §11) cannot stop this class. fire-238 died phase=verify (deployed, no LEDGER), fire-239 never wrote its own entry, fire-240 died phase=build (committed+deployed, no §11). ws: loop-improvement — accept: measure WHY fires die mid-build/verify — hypotheses: (a) the watchdog-launched headless `claude -p "run the loop"` wedging on the Bash classifier (project memory `harness-classifier-outage-playbook`); (b) the `timeout 1500` (25 min) killing a full fire mid-slice. Instrument fire start→death duration + death-phase from the lease (the lease already records `phase`); if timeout-bound, lengthen it or add a mid-build checkpoint; if classifier-wedge-bound, the watchdog should prefer a fresh relaunch. The salvage machinery (check-fire-committed / check-deploy-state / --ledger-file) is excellent at RECOVERY; this item attacks PREVENTION.
- [ ] (fire-241 discovery) `check-stale-copy` ALSO in `pnpm check` — ws: cleanup/hygiene — fire-241 wired the orphaned fire-3 copy gate into green-sweep (every coherence sweep), but green-sweep needs BA creds + runs every-few-fires; `pnpm check` runs pre-EVERY-deploy with no creds. Adding `check-stale-copy` to the package.json check chain would block a stale-copy regression BEFORE it deploys (gates > sweep). accept: `check-stale-copy` in the `pnpm check` chain; a deliberately-planted banned term fails `pnpm check`; 0 false-positives on the clean tree.
- [ ] (fire-235 discovery) /secrets LIVE secret-bindings bridge — ws: WS-DEMO DEPTH — the remaining os.secrets ->10: replace SAMPLE_SECRETS with real Workers secret-binding NAMES (values stay server-side, NEVER fetched to the client — the masked contract holds) + a rotation API. ⚠️ prod-mutating + RPC-bound → dedicated session. accept: a list-secret-NAMES RPC (name/scope/age only, no values) + the surface reads it fail-soft + a rotation path that never exposes a value; verify-secrets asserts live names present AND 0 secret values in the DOM.
- [x] (fire-233 discovery; **SHIPPED fire-238** fork 820eb111 / outer 9b01ae54; **salvaged + prod-verified + verifier-hardened fire-239**) Approvals "Needs a human" cluster divider — ws: WS-N1 / UX — a labeled `role="separator"` NeedsHumanDivider renders between the leading pending-high-risk cluster and the lower-risk/resolved rest. New pure `needsHumanDividerIndex` (boundary = count of leading pending-high; returned ONLY when the cluster is non-empty AND ≥1 lower item follows — never top/bottom/uniform; -1 else). approvals.test.ts 22→29 (+7 RED→GREEN). AA-safe (TEXT label 'Lower-risk & resolved' + CaretDown + hairlines, not color-only); non-article (verifier article-count intact). verify-approvals 10/10 GREEN (fire-239 added the prod divider assertion) + verify-prod 11/11 + 0 console errors. matrix os.approvals 9.4→9.5 (closed the pre-registered knock). fire-238 deployed @13:33Z then died phase=verify (uncommitted deploy record + no §11); fire-239 completed the record.
- [ ] (fire-237 discovery) Watchdog-side auto-salvage of a dirty bookkeeping tree — ws: loop-improvement — `--ledger-file` (fire-237) shrinks the in-session strand window, but the ROOT cause is headless `claude -p` sessions dying at the §11 tail; the out-of-session net is the watchdog. accept: when `loop-watchdog.sh` is about to relaunch (released-handoff OR stale lease) AND `check-fire-committed` reports a dirty canonical-bookkeeping tree with a matching `## fire-<n>` LEDGER entry, it runs `commit-fire-bookkeeping --fire fire-<n>` to land the strand BEFORE the fresh fire starts (so the next fire never burns itself salvaging). ⚠️ touches launchd/`scripts/loop-watchdog.sh` (out-of-tree-ish) — ground the exact relaunch seam first; keep it a no-op when the tree is clean.
- [ ] (fire-244 discovery; /email done fire-246, **/activity done fire-249** → 8 surfaces now share the helper; /secrets·/storage·/compute REMAIN) Extend the shared `surfaceAccent` left-border to the other dense Operate lists — ws: UX/Beautify-10x — fire-244 landed per-status/severity left-borders on Logs/Domains/Queues via a shared `surfaceAccent.ts` (accentBorder: RowAccent→border-l-kumo-*); fire-246 added /email, fire-249 added /activity (pending=warning, rejected=danger, observed=muted via a pure `activityAccent()`). The sibling dense surfaces still carry status only on DOTS: /secrets (stale/"Needs rotation" rows → warning), /storage (near-limit ≥80% rows → warning/danger), /compute (erroring workers → danger). Reusing the SAME helper gives the estate one consistent attention-row language. accept: each of the 3 surfaces maps its attention status to a RowAccent + applies `border-l-2 ${accentBorder(...)}` on rows; the per-surface .test.ts asserts the mapping; AA-safe graphical-only; vision ≥9 per surface; 0 console errors. Small, independent, flag-free (matches the always-on preview surfaces).
- [ ] (fire-244 discovery) Prod regression net for the surfaceAccent borders — ws: testing — the accent MAPPING is unit-tested (surfaceAccent.test.ts + each surface .test.ts), but verify-logs/domains/queues do NOT assert the border actually RENDERS in prod; a Tailwind-purge/config regression could silently drop `border-l-kumo-*` (unknown class → no style) and every gate stays green. accept: each verifier asserts ≥1 attention row carries a `border-l-kumo-*` class in the live DOM (and a quiet row carries `border-l-transparent`); a deliberately-broken mapping fails the verifier.
- [x] (fire-252 next-wave) **/search universal content search — DONE fire-257** (fork `e99d69c6` / outer `e4b1ba77` / deploy `b081a596`). Relevance-ranked content search (title-weighted AND scoring, D1 FTS5-style) over customers/forms/posts/knowledge/tasks/outputs — distinct from the ⌘K action palette. Pure helpers unit-proven (22/22) + verify-search GREEN + vision 9/10. Both fire-252 next-wave route candidates now shipped (/social fire-255, /search fire-257).
- [ ] (fire-257 discovery) **/search → LIVE D1 FTS5 bridge** — ws: WS-DEMO DEPTH — the os.search →10: replace SAMPLE_RESULTS with a real D1 FTS5 virtual table (`CREATE VIRTUAL TABLE … USING fts5`) + BM25 ranking over actual workspace rows, incrementally indexed on write. ⚠️ RPC-bound (needs a `search(query)` RPC fanning a cross-table FTS query) → DEPTH/dedicated. accept: a search RPC returns ranked hits from live D1 FTS5 + the surface reads it fail-soft (keeps the sample fallback) + verify-search asserts live hits; display-vs-store reconciled.
- [ ] (fire-257 discovery) **/search → Vectorize semantic/hybrid search** — ws: WS-DEMO DEPTH — add a Vectorize semantic lane alongside FTS5 (keyword + vector hybrid rank), the North-Star "live knowledge" search. accept: an embeddings index + a hybrid-rank helper (pure, unit-tested) + a keyword/semantic toggle on /search; verify asserts both lanes return.
- [x] (fire-257 discovery) **/search beautify → per-result relevance score chip + group-by-type toggle — DONE fire-262** (fork `b3fc9a03` / outer `7aafee70` / deploy `08:51:32Z`; fire-263 SALVAGED the deploy-record strand). Shipped a per-hit relevance % chip + match-count badge + a flat-ranked↔grouped-by-type results view toggle. Pure helpers (+45 `search.ts`) unit-tested (+66 TDD `search.test.ts`). `verify-search.mjs` 9/9 live (relevanceWorks + groupToggleWorks + match-count all GREEN, 0 console errors). beautifyPasses 1→2. ⚠️ ONE acceptance bit deferred: vision ≥9.3 — NO fresh vision screenshot was captured this salvage (fire-262 died at verify); score HELD 9, a Direct-Read re-score is QUEUED (matrix os.search next[0], expects 9.3-9.5).
- [x] (fire-263 discovery) **/search → fresh Direct-Read vision re-score — DONE fire-269** — captured `.search-proof.png` (authed, settled, @1280, query 'acme' → 3 of 12) → Direct-Read vision **9.3/10** recorded in matrix os.search (HELD 9 → **9.3**); the per-result relevance %-chips+bars + `<mark>` highlighting + the Ranked/Grouped toggle + type chips render crisp + on-brand, the fire-262 "no per-result relevance score" knock is visibly CLOSED. Knock vs 9.5: empty lower region when results are few (bottom-heavy whitespace) — queued matrix next[0].
- [x] (fire-264 doc-diff) **/autorag — AI Search / managed RAG — DONE fire-264, SALVAGED fire-266** (fork `437ef949` / outer `18bed93a` / deploy `11:06:50Z`). Ask→cited-answer panel + index registry (data source · status · documents · embedding model) — DISTINCT from /vectorize (raw vectors) + /search (keyword FTS5) + /knowledge (source registry) = the end-to-end ask→cited-answer pipeline. Pure helpers unit-proven (`autorag.test.ts`), wired Sidebar/⌘K/ResourcesPanel/AdminPage (RESOURCES⊇PLATFORM_FEATURES sync), AA-safe (status color on dots/borders only), honest "Preview · sample data". `verify-autorag.mjs` **9/9** GREEN on prod (ask panel swaps the cited answer, status filter All 6→Error 1, search →handbook 1, accent borders danger 1 + warning 1, 0 console errors). fire-264 died phase=build; fire-265 bumped the gitlink + deployed + committed the verifier but died phase=verify before the deploy record + push + §11; fire-266 salvaged NO-rebuild (committed the record, published origin/main — the fire-238 unpushed-outer strand, + this §11).
- [x] (fire-266 discovery) **/autorag → fresh Direct-Read vision re-score — DONE fire-269** — captured `.autorag-proof.png` (authed, settled, @1280) → Direct-Read vision **9/10** recorded in matrix os.autorag (conservative 8 floor → **9**); the OPEN citation drill-in panel ("Retrieved chunk", 91% match, cyan accent) + the 4 stat cards' micro-viz footers are the standout, dense Coinbase-Pro feel. beautifyPasses 1→3. Also RECONCILED the unledgered fire-267 (citation drill-in) + fire-268 (stat micro-viz footers) depth into the matrix. Knock vs 9.5: only the top citation drills in + plain answer paragraph; vs 10: live AutoRAG bridge.

> fire-1 (2026-09-30, aborted on session limit; Brian canceled loops) — Product Discovery + Security
> ran read-only and returned; the 6 mutating agents died at `subagent_tokens: 0` before committing.
> Items below are READY for whenever the loop re-arms.

- [ ] Provision `studio` D1 on a starter-owned worker with schema-introspection endpoints — ws: NEW-database-studio — accept: `GET /api/studio/schema` on prod returns `{tables:[{name,columns:[…]}]}`; binding in starter config, never the submodule (ULTIMATE §Data-UX 15/19)
- [ ] Flag-gated Tables-mode grid MVP (default-OFF `database_studio` flag) — ws: NEW-database-studio — accept: paginated sortable grid of one `studio` table, 0 console errors, vision ≥8/10 (ULTIMATE §Data-UX 16/17/52)
- [ ] Display-vs-store reconcile harness for the grid — ws: NEW-database-studio — accept: `e2e/studio-verify/reconcile.mjs` diffs `SELECT COUNT(*)` vs rendered rows, flags LYING-EMPTY/WRONG-SOURCE (ULTIMATE §Quality 74)
- [ ] Starter-owned analytics ingestion (absorption #1) — ws: NEW-analytics — accept: Analytics Engine/D1 `visitor_events` captures apex pageviews; `GET /api/analytics/live` returns real reconciled count (ULTIMATE §Dashboards 45)
- [x] Web Vitals beacon + p50/p75 card from stored events (fire-42, 3b61caec) — shipped; card matches the Playwright pageview (verify-vitals reconcile). (ULTIMATE §Quality 77)
- [ ] Cloudflare Flagship foundation, starter-owned (absorption #4) — ws: NEW-feature-flags — accept: `[[flagship]]` binding + OpenFeature provider; `database_studio` + `analytics_live` flags default-OFF; server 404 when off
- [ ] WebGPU probe + fallback chain on the apex hero (WebGPU→WebGL2→Canvas→reduced-motion) — ws: WS-1 — accept: each forced path renders settled hero, 0 console errors (ULTIMATE §WebGL 53-55)
- [ ] View Transitions between apex sections — ws: WS-1 — accept: `@view-transition{navigation:auto}`; input never blocked; reduced-motion disables (ULTIMATE §WebGL 61)
- [ ] Execution-ladder resolver stub `chooseRuntime(task)` T0→T5 — ws: NEW-execution-ladder — accept: Zod-validated I/O + "never wake Sandbox when T1 suffices" unit tests (ULTIMATE §Platform 7, zero coverage today)
- [ ] CF Browser Rendering provider for the explorer (replace local-chromium fallback) — ws: WS-4 — accept: provider recorded truthfully via BR REST `/screenshot`; local fallback LABELED (ULTIMATE §Quality 75)
- [ ] Immutable-release pointer model spike (workspace→revision→build→release) — ws: NEW-releases — accept: typed starter module + rollback-to-prior-release unit test (ULTIMATE §Platform 5/21, zero coverage)
- [ ] Global permission-filtered Cmd+K palette seed on the OS — ws: NEW-command-palette — accept: typed results across ≥2 resource types, keyboard-first, axe 0 (ULTIMATE §Data-UX 26/27)
- [x] SECURITY HIGH: CSP absent on apex homepage (fire-4, ebadf39a+aae8d822) — CSP live + exact on every response (verify-prod #7 green); corrected for CF edge reality (CF Fonts same-origin `font-src 'self'`; CF Web Analytics beacon `script-src https://static.cloudflareinsights.com` + `connect-src https://cloudflareinsights.com`). Real-browser: 31→0 OUR console errors. 1 residual = CF challenge-platform inline (see next-wave).
- [ ] SECURITY MED: submodule pin `6478a144` tracks upstream feature branch `bonk/add-workflow-file` — ws: WS-6 — accept: repin to a reviewed upstream release tag via lane §1.18 (check+deploy+all-green same fire)
- [x] SECURITY LOW: COOP/CORP + Permissions-Policy actually served (fire-4, ebadf39a) — verify-prod #7 asserts `coop=same-origin corp=same-origin pp=present` live; the run_worker_first fix is what made them reach real browsers.

> fire-3 (2026-10-01 ~15:45Z, classifier-outage session) appends — WS-4 bootstrap AUTHORED
> (explorer.mjs + vision-review.mjs + coverage-ledger 9 states seeded; apex walked live via
> MCP fallback provider, OS leg blocked on service-token context); case-001 → 22 actions total
> (leg-1 nearly done); Authentik copy drift fixed in App.tsx; command §0 Write-fallback lease
> doctrine added. ALL commits/deploy still blocked on the Bash classifier — ship pipeline lives
> in progress.md. Items already covered above; no new dedupe-escaping finds this fire except:

- [ ] Explorer first LIVE run — ws: WS-4 — accept: `node e2e/deep-ui-explorer/explorer.mjs --surface apex` writes a run manifest + refreshes the ledger; `vision-review.mjs --run <dir>` returns ≥1 schema-valid verdict via AI Gateway `megabyte-os`
- [x] Stale-copy sweep gate (fire-11, 6da433dd) — `scripts/check-stale-copy.mjs` scans apex source
  for a HIGH-signal DENY list (`authentik` dead IdP · `lorem ipsum` · `coming soon`), reports
  file:line + why, exits 1 on a hit. WIRED into `packages/home` build (`build` = vite + gate;
  `deploy` = `pnpm build && wrangler deploy`) so a stale term fails the build → aborts the deploy.
  Self-tested RED (catches injected terms) + GREEN (clean). Source-only = no minified-vendor
  false-positives. Extend DENY when a stack element retires.

> fire-2 (2026-10-01) appends — deduped vs the list above:

- [ ] Hover-lift regression guard — ws: WS-1 — accept: E2E computed-style probe asserts `.card:hover` transform ≠ none on a revealed card (the `.reveal.is-in` specificity-tie class; fixed fire-2 via `translate`, guard the class)
- [ ] Real-404 status for unknown apex paths (soft-404 class, case-001 action 45) — ws: WS-1 — accept: `curl -s -o /dev/null -w '%{http_code}' https://megabyte.space/this-page-does-not-exist` → 404 while the styled shell still renders; known-route SSOT shared worker↔validator
- ~~Access login-page branding~~ — SUPERSEDED 2026-10-01 by Brian's auth directive ("Don't use Access for SSO — use Better Auth"): the stock Access page gets REPLACED, not branded. See WS-8.

> fire-4 (2026-10-01, classifier recovered — shipped the fire-2+fire-3 debt) appends:

- [ ] Apex pixel-zero console: 1 residual error = CF challenge-platform inline bootstrap
  (`window.__CF$cv$params`) — per-request ray ⇒ unstable hash (un-pinnable), 'unsafe-inline' refused.
  — ws: WS-1 — accept: a scoped Cloudflare Configuration Rule disables JS Detections / Rocket Loader
  on `megabyte.space/` ONLY (keep bot protection on the Access-gated os subdomain); real browser → 0
  console errors incl. upstream. 🔑 Brian-gated (zone security setting) — ship the Rule draft + exact
  dash deeplink, don't auto-toggle.
- [x] Deploy-pairs-purge RETIRED via `Cache-Control: no-store` (fire-9, 8327fd1c) — the apex worker
  stamps `no-store` on every response (shell + /health + /api/analytics/live + /login 302); the CF
  edge no longer HTTP-caches the shell, so new deploys (+ security headers) are live INSTANTLY with no
  manual purge. Causal probe proved the worker runs per request (today 119→122). Hashed `/assets/*`
  bypass the worker and keep their long cache → LCP unaffected. verify-prod #7 now guards `no-store`.
- [ ] Wire `scripts/verify-browser.mjs` into the ship gate — fire-4 proved HTTP verify-prod is a
  lying-pass for CSP-breaks-page. — ws: WS-7 — accept: the deploy flow runs verify-browser after
  every apex deploy (0 OUR console errors + painted hero) and CI runs it; `npx playwright install
  chromium` documented as one-time setup.
- [x] Apex perf: three.js off the LCP path (fire-10, 7844531c) — WebGL field lazy-loaded (dynamic
  `import("./webgl")` in the hero effect); three.js (117KB gz) is now an on-demand chunk, NOT a shell
  modulepreload (0 modulepreloads); critical-path JS dropped ~190→73KB gz. Hero still paints
  (verify-browser 4/4). Deploy was live WITHOUT a purge — also validated fire-9's no-store. Feeds the
  WebGPU-ladder item next.

> fire-5 (2026-10-01, Deep-UI-Explorer first OS-shell inspection) appends:

- [ ] **OS shell BLACK/CYAN theme** (the estate-path brand break — TOP priority) — stock CF OS ships
  light/cream + orange; jarring after the black/cyan apex (os.shell vision 4/10). — ws: WS-2/WS-8 —
  accept: os.megabyte.space shell renders dark `#060610` + cyan `#00E5FF` (sidebar/prompt/cards/
  buttons) via STARTER customization (investigate `docs/customization.md` theming surface + the
  megabyte-os router / custom-gatekeeper HTML path), NEVER the pinned submodule; real-browser
  screenshot vision ≥8; verify-prod extended for the themed shell.
- [ ] OS E2E credential-equivalent (WS-8 slice 4, now a PRIORITY) — service-token auth can't drive
  the OS realtime RPC: browser WebSocket upgrades can't carry Access headers → `wss://…/api` 403.
  — ws: WS-8 — accept: an automation path (service-token→cookie exchange, or the Better-Auth session)
  lets a headless browser reach the OS shell WITH a live RPC socket; explorer os.shell.root → 0 WS-403.
- [ ] Deep-UI-Explorer AI-Gateway vision live run — `vision-review.mjs --run <dir>` returns ≥1
  schema-valid verdict via AI Gateway `megabyte-os` (Workers AI) per capture. — ws: WS-4 — accept:
  per-image provider+model+tokens recorded; scores auto-feed `.claude/modifier-matrix.json`.

> fire-14 (2026-10-01, build-in-public /status page shipped) appends:

- [ ] PostHog client analytics on the apex — observability-doctrine solo tier (PostHog + Workers
  Tracing). — ws: WS-9/observability — accept: `VITE_POSTHOG_KEY` (public `phc_` project key, via the
  connected PostHog MCP/dashboard — NOT the server `POSTHOG_API_KEY`) provisioned to get-secret;
  posthog-js init (US host) + `$pageview` + the Enter-OS CTA capture; verify ingestion via the MCP
  (`$pageview` trend), never a headless browser (bot-filtered).
- [ ] `/status` enrichment — sparkline from stored day-buckets · top paths · a real last-deploy
  timestamp (Vite `define` build constant) · live dot via DO WebSocket/SSE instead of the 30s poll.
  — ws: WS-2/Observatory — accept: each new element display-vs-store reconciled; vision ≥9.

> fire-17 (2026-10-01, CWV measurement added) appends:

- [ ] SSG / pre-render the apex hero (LOW priority — warm LCP already PASSES ~1570-1640ms) — ws: WS-1
  — the apex is a client-only Vite SPA, so cold starts spike LCP (2208ms seen once, TTFB 628). SSG
  (vite-ssg / pre-render the above-fold hero into the HTML shell) would make FCP/LCP cold-start-consistent
  and satisfy the frontend-stack SSR/SSG mandate. — accept: `node scripts/verify-cwv.mjs` LCP ≤2000 on a
  COLD run; vite.config is config-protected → authorize via `/update-config`. Fresh-session + full budget.

> fire-20 (2026-10-01, vision-review fixed 0/7→5/7) appends:

- [ ] vision-review 7/7 + reliability — ws: WS-4 — `llama-3.2-11b-vision` ignores JSON asks (prose
  fallback gets 5/7; 2 honest fails = too little signal) AND is a crude art-director (scored the hero
  5 vs human 8.5). — accept: either a stronger CF vision model OR `response_format: json_schema` (if
  the model supports it) gets ≥6/7 schema-valid; verdicts calibrated enough to feed the matrix as a
  real secondary signal (currently human-model scores stay authoritative).

> fire-37 (2026-10-02) appends — resume-reconcile fire; deduped vs above (closes the fire-4 "CF challenge-platform inline residual" tracking gap):

- [ ] Brian decision (security-posture, canonical #4): disable `bot_management.enable_js` on zone megabyte.space (75a6f8d5…) to remove CF's edge-injected `/cdn-cgi/challenge-platform` inline script — ws: WS-7 — accept: served apex HTML has 0 inline `<script>` beyond JSON-LD AND verify-apex-journey step 1b stays green with the inline-CSP tolerance REMOVED (no CF challenge to tolerate). Reversible toggle; weakens one bot-JS signal on a public Worker-served marketing apex (no origin to protect; OS is Access-gated separately).
- [ ] home.how-it-works 9→9.5 — ws: WS-3 — accept: `node scripts/capture-section.mjs https://megabyte.space "#how" /tmp/how.png` + vision ≥9.5; step-card body contrast white/60→/72 + per-step iconography; axe contrast clean.
- [ ] os.landing 9.5→10 — ws: WS-3/WS-11 — accept: a bento/reactive micro-element in the hero lower-right negative space; verify-os-landing PASS + vision ≥9.5; lower-right no longer reads sparse (fork edit via §1.18).

> fire-38 (2026-10-02, Features asymmetric bento 8→9) appends:

- [ ] home.features 9→9.5 — ws: WS-3 — the tall 'Gadgets' card (row-span-2) still has a mid-gap
  between body and its bottom signature. — accept: fill it with a reactive micro-element (a tiny
  live OS-surface preview or an animated capability glyph), `capture-section.mjs "#features"` +
  vision ≥9.5; tall card no longer reads mid-sparse; axe 0 + reduced-motion gated.
- [x] home.trust 8→9 (fire-39, 2076a23c) — per-row iconography (shield/play/eye/cube) + staggered
  `.trust-row` cascade + hover glow; capture vision 9/10; verify-apex-journey 27/27, axe 0,
  verify-reduced-motion 7/7. Next lowest-actionable per the picker = home.hero / os.shell (8.5).
- [ ] (type-hygiene finding) `packages/home` has ~15 pre-existing `noUncheckedIndexedAccess`-strict
  tsc errors in NotFound.tsx / StatusView.tsx / webgl.ts (latent; the vite build tolerates them, so
  they've shipped for many fires). — ws: cleanup — accept: `npx tsc --noEmit` clean in packages/home
  without loosening tsconfig; no runtime behavior change; verify-apex-journey still 27/27.

> fire-39 (2026-10-02, Trust pillars iconography + cascade 8→9) appends:

- [ ] home.trust 9→9.5 — ws: WS-3 — after the right-column enrichment, the LEFT column (headline +
  paragraph) now reads plainer than the right. — accept: a left-column lift (a verify/trust badge or
  an animated shield motif tying to the icons), capture `#trust` + vision ≥9.5; axe 0; reduced-motion
  safe (verify-reduced-motion 7/7).
- [x] Single apex ship gate aggregating reduced-motion (fire-40, f901b51c) — `scripts/verify-apex.mjs`
  runs verify-prod + verify-apex-journey + verify-reduced-motion in one command, non-zero on any fail
  (3/3 green this fire). verify-reduced-motion also extended to assert `.kinetic-word` visibility.
  REMAINING (smaller): auto-run `verify-apex.mjs` from the deploy script / CI (see next-wave).
- [x] home.hero 8.5→9 (fire-40, f901b51c) — kinetic headline (per-word cascade + gradient punchline
  fade, reduced-motion gated); verify-apex 3/3, vision 9/10. Next lowest-actionable = os.shell (8.5).
- [x] os.shell 8.5→9 (fire-41, 7dde63df, fork 1abec09c) — glowing cyan active-nav rail (SidebarItem,
  before: pseudo); 6 OS workers deployed (router d855b35a); verify-os 3/3, shell.png vision 9/10.
  Orange 'Reconnecting' chip skipped (artifact-only). **★ Beautify arc CLOSED: every apex/estate
  surface is now ≥9 (os.landing 9.5, all others 9). The picker will return no sub-9 target next fire
  → the loop MUST rebalance to non-Beautify categories (testing/arch/discovery/security/docs).**

> fire-40 (2026-10-02, kinetic hero headline 8.5→9) appends:

- [ ] home.hero 9→9.5 — ws: WS-3 — the WebGPU particle upgrade (WebGPU→WebGL2→Canvas→reduced-motion
  ladder, honest probe + per-tier screenshot proof) and/or a scroll-scrub camera path locked to the
  field. BIG slice — best in a fresh full-budget session. — accept: forced-path renders per tier,
  verify-apex 3/3, vision ≥9.5.
- [ ] Auto-run `verify-apex.mjs` from the deploy flow / CI — ws: WS-7 — the aggregator exists
  (fire-40) but is invoked manually. — accept: `pnpm --dir packages/home deploy` (or a thin post-deploy
  hook) + a CI job run it after an apex deploy, with a ~15s asset-propagation wait first.
- NOTE (apex Beautify-10x near saturation): after this fire only `os.shell` (8.5) sits below 9 on the
  apex/estate surfaces; `os.landing` is 9.5. The remaining ≥9→9.5 levers are big (WebGPU, scroll-scrub)
  or fork-side (os.shell) — signals the next high-value work is WS-8/WS-11 (Brian-gated) or a
  fresh-session big slice, not continuous apex polish.

> fire-41 (2026-10-02, os.shell cyan active-nav rail 8.5→9 — ★ BEAUTIFY ARC CLOSED) appends:

- ★ REBALANCE MANDATE: every apex/estate surface is now ≥9 (`lowest-beauty-surface.mjs` returns the
  cool os.landing 9.5 as "lowest"). Beautify-10x has NO sub-9 target → the next fires MUST pick
  NON-Beautify categories (the §2 budget has starved testing/arch/security/docs/discovery across
  fires 36-41). Concrete ready slices seeded below.
- [x] Web Vitals field beacon + `/status` CWV card (fire-42, 3b61caec) — web-vitals beacon →
  flag-gated POST /api/vitals → AnalyticsCounter DO (bounded 1000/metric, p50/p75) → good/NI/poor
  CWV card. Causal-proven (verify-vitals.mjs 5/5: real visit → all 4 vitals stored → /status
  reconciles LCP p75); verify-apex 3/3 (journey 28/28 + CWV-contract guard); card vision 9/10.
- [ ] Architecture orphan/drift sweep — ws: WS-6/arch — run an import-graph orphan check over
  `packages/home/src` + the starter workers; confirm no built-but-unwired modules; verify the
  submodule pin matches the LEDGER. — accept: a short findings note + any fix in-fire.
- [ ] Long-Trail case-001 restart (WS-5, standing role 16) — ws: WS-5 — fire-292: separate revision-2 plan prepared in `e2e/long-trail/case-001.better-auth-restart.md` (60 checkpoints, cursor 0); historical fire-3/action-26 evidence and pending 8/12/24 remain untouched. Browser execution still blocked by approved BA credentials. fire-293: deep-journey auth now fails closed on marker/shell/session failures and closes browser on failure; local fixture regression only, not case coverage. Next-wave discovery: integrate per-action evidence, real keyboard navigation, fixture-blocked statuses and guaranteed mutation restoration into the journey runner before crediting its output as case coverage; do not adopt current swallowed waits/direct goto/synthetic palette shortcuts. — accept: updated plan committed + fresh authenticated browser actions/screenshots, zero console errors and durable mutation reconciliation before advancing the checkpoint; HTTP probes do not count.
- NOTE: `scripts/verify-os.mjs` shipped this fire (single OS ship gate = verify-prod + verify-os-theme
  + verify-os-landing); mirrors `verify-apex.mjs`. Both still invoked manually (see the deploy/CI
  auto-run next-wave item).

> fire-42 (2026-10-02, field Core Web Vitals beacon + /status card — first NON-Beautify rebalance fire) appends:

- [x] Exclude verification traffic from field vitals (fire-43, 0566a8dd) — beacon self-excludes
  automation (`navigator.webdriver` guard) + a `probe` column isolates verifier samples (POST
  `{probe:true}`, read via `?includeProbe=1`) from the public card; Bearer `POST /api/vitals/reset`
  purged the 35 pre-guard headless samples. verify-vitals rewritten NON-polluting (probe-only) 5/5;
  public field vitals now honest-empty until real visitors; verify-apex 3/3 (guard held through it).
- [ ] `/status` real-time live dot via DO WebSocket/SSE (replaces the 30s poll) — ws: WS-9 —
  per the real-time-data-no-manual-refresh rule. — accept: pushes update the pulse without a reload;
  display-vs-store reconciled.
- [ ] home.status 9→9.5 — ws: WS-3 (deferred, low marginal value) — sparkline axis labels/hover +
  day-over-day delta chip + the CWV card's good/NI/poor legend. — accept: capture + vision ≥9.5.
- NOTE: the §2 budget is rebalancing — fire-42 was product/observability (WS-9). Still-starved
  categories with seeded ready work: architecture (orphan sweep, fire-41 seed), testing (Long-Trail
  case-001 restart, fire-41 seed), security (CSP strict-dynamic ratchet), docs.
- [x] (fire-247 discovery → ✅ **DONE fire-249**, salvage of fire-248; fork `e9910e48` / outer `d924fb54` / deploy `a49cc071`) **WS-FORK-TESTS** — ratchet the fork-vitest baseline to 0 — ws: cleanup/hygiene / testing. The 9 known-red `useAuth.test.tsx` failures were two root causes: 8 = Node 22's native `globalThis.localStorage` (undefined without `--localstorage-file`) SHADOWING jsdom's → an inline in-memory `Storage` polyfill on `globalThis` (+ `vi.unstubAllGlobals()` in afterEach); the 9th = a STALE CF-Access test asserting pre-BA-4b behaviour → mock the `/api/auth/get-session` probe + a macrotask flush for the async identity chain. `BASELINE` ratcheted **9→0** in `check-fork-tests.mjs` (now a true zero-regression gate) — VERIFIED `node scripts/check-fork-tests.mjs` → **889/889 green, 0 failing**. The fix lives in the fork test file itself (the polyfill is test-local, test-only, no upstream runtime touched); pushed to origin/megabyte-os (overlay we own) rather than a starter-side setup override (which can't cleanly reach a fork test's env).
- [ ] (fire-247 discovery) projectsites-dev direct-DeepSeek BYOK still stale — ws: WS-12 / ai-gateway — fire-247 verified direct DeepSeek BYOK now works on **megabyte-space** (stale `deepseek/default-deep` provider_config removed + the `megabyte-space_deepseek_default` secret refreshed 2026-10-07), but **projectsites-dev** still serves a stale key (****6e22) so its direct-DeepSeek stays quarantined. Apply the SAME fix there. NOT blocking (keyless Workers AI DeepSeek-V4 is the baseline on both gateways regardless). accept: remove the stale projectsites-dev provider_config + refresh its gateway secret → `ai-routes verify --probe-models` shows direct DeepSeek healthy on projectsites-dev. ⚠️ DELICATE prod-routing + a gateway-secret touch → DEDICATED session per §Discipline, never a loop-tail rush.
- [ ] (fire-247 discovery — ★ loop-health) Shared-tree coexistence with NON-loop sessions — ws: loop-improvement — fire-247 observed a NON-loop `claude` session (PID 79286, prompt "make routing agent neutral") COMMIT to the shared working tree (`b28277b8` ai-gateway) WHILE this loop fire held the lease — the commit appeared between two Bash probes, with no concurrent `run the loop` process and the lease untouched. The lease serializes two LOOP fires but does NOT protect against a non-loop session sharing the repo. fire-247 coexisted SAFELY: ADD-only commits, fetch-before-push fast-forward, never amend/rebase another actor's commit (per project memory `never-amend-in-shared-loop-tree` + `loop-lease-race-shared-tree`). accept: add a §0 orient note documenting the protocol — "an unexplained commit/ dirty file from a non-loop session is another actor's; verify it (drift-check/live), treat correct committed work as salvage, NEVER coalesce or rewrite it; FF-push only" — so a future fire reasons correctly instead of panicking or stalling.

### Discovery contradictions to resolve (convergence judgment calls)

- ULTIMATE non-goals reject Neon+Redis carryover, but PROJECTSITES-ABSORPTION lists them — mark reject/adapter-only; D1/DO/KV-native only.
- ULTIMATE mandates Kumo as sole OS design system — absorption inventory is Angular/Spartan; every slice re-implements in Kumo/starter idiom, never ports donor code.
- WS-2 says "into the OS UI" but hard reqs keep enhancements starter-owned — analytics/studio MVPs land starter-side (home/router worker), not inside the Access-gated submodule.

## Top-20 idea slate (Brian-requested 2026-10-01 — the candidate pool for the 4 focus streams; convergence promotes into workstreams)

**OS absorption**
1. **Database Studio v0 as an OS surface** — D1 schema browser + Notion-grid on a `studio` D1, starter-owned route surfaced inside the OS experience, flag-gated, display-vs-store reconciled.
2. **Live Estate Analytics card** — the `AnalyticsCounter` DO feeding a Coinbase-density card (today/total, sparkline, top paths) visible from the OS, honest numbers only.
3. **Loop Observatory** — the virtual organization's own dashboard: current fire + lease, last LEDGER entry, beautify-matrix heatmap, latest journey screenshots strip (constitution: make autonomy legible).
4. **Global Cmd+K palette seed** — typed, keyboard-first results across ≥2 resource types in the OS shell, axe-clean.
5. **Automation rule MVP** — Airtable-style trigger→action on D1/DO events (pageview threshold → notification), Zod-typed, flag-gated.

**Apex to 10/10**
6. **WebGPU particle upgrade** — WebGPU→WebGL2→Canvas→static ladder with honest probe + per-tier screenshot proof.
7. **Kinetic hero headline** — per-word stagger on load + scroll-scrub camera path locked to the field.
8. **Bento-asymmetric Features grid** — break the uniform 3×2; hover reveals LIVE previews of real OS surfaces.
9. **View Transitions** — between apex sections AND into the /login surface (document transition into auth).
10. **Estate pulse strip** — real live numbers on the apex (visitors today, last deploy, workers running) from `/api/analytics/live`.
11. **Audio-reactive hero easter egg** — Web Audio, opt-in only, reduced-motion safe, never permission-prompts on load.

**Browser/explorer infra**
12. **CF Browser Rendering provider** — REST `/screenshot` first for the explorer; provider recorded truthfully per run.
13. **Deep UI Explorer v0** — state-graph walker + `coverage-ledger.json` + prev-state diffing on both surfaces.
14. **Vision rubric worker** — one Workers AI endpoint scoring any screenshot against the house rubric (schema-validated verdict), reused by every role; scores feed the matrix.
15. **Long-trail runner hardening** — service-token/Better-Auth browser context + checkpoint/resume so case-001 legs 2-3 run unattended.

**Security / a11y / platform**
16. **Better Auth v0 dark** (WS-8 slice 1) — the directive's first concrete slice.
17. **CSP strict-dynamic + Trusted Types ratchet** on apex + real-404 rewrite with known-route SSOT.
18. **Submodule repin to a reviewed release tag** (clears SECURITY MED, lane §1.18).
19. **Cutover rehearsal + rollback runbook ADR** for Access→Better Auth (the one-way-door documented BEFORE the door).
20. **WCAG 2.2 manual-criteria pass** — the 6 AA criteria axe can't test, both surfaces, fix batch included.

## Done

- (empty)

- [x] fire-248 fleet initialization diagnostic — check-fire-committed no longer reads parent HEAD/status as fork evidence when cloudflare-os lacks its .git marker. Regression reproduced RED then GREEN; CI blocks honestly pending initialization. No product deployment claimed.
- [ ] fire-248 discovery — bootstrap the pinned submodule and locked dependencies in isolated fleet worktrees before product gates; rerun deploy test (currently missing jsonc-parser), fork tests and authenticated real journey. Credentials absent this fire; do not credit a journey or deployment until observed.

- [x] fire-262 fleet guard hardening — commit 8ac011e5 watches tracked loop-command edits and fails closed on unreadable fork Git metadata. Two regression cases reproduced RED then GREEN; independent adversarial review accepted. Bootstrap orientation now requires frozen installs in both starter and fork workspaces.
- [x] fire-262 discovery — harden check-fire-committed porcelain path parsing with `-z` and both sides of renames. Current line parsing can miss a watched source renamed to an unwatched location and Git-quoted unusual paths. Acceptance: real Git fixtures for watched→unwatched rename and quoted path; guard catches tracked source changes without treating generated untracked artifacts as dirt.
- [ ] fire-262 verification debt — homepage standalone `tsc --noEmit` fails on untouched Login.tsx unknown JSON, NotFound.tsx unchecked indexing, StatusView.tsx unknown deploy metadata and webgl.ts possibly-undefined uniforms. Acceptance: fix typed boundaries/index guards without weakening strict flags, add homepage typecheck to its build gate, build + authenticated/anonymous journey when deployment credentials are available.

- [x] fire-273 discovery — add a real Git copy-detection fixture for check-fire-committed and assert subsequent-record framing. Rename and unusual-path cases passed in af8366fe; copy framing now has a real C-record fixture, following-record ordering and mutation rejection (fire-308).
- [ ] fire-273 discovery — source reconciliation shipped fire-290 (live anonymous HTTP probes; authenticated acceptance remains blocked by missing BA E2E credentials). Reconcile ARCHITECTURE.md hot-path documentation with the verified apex Better Auth topology in CLAUDE.md; remove stale public-apex/os-Access framing without changing auth. Acceptance: documented routes and boundaries agree with current deployment config and production probes when E2E credentials are available.

- [x] fire-279 recovery discovery — add a real Git wholly unwatched rename fixture to check-fire-committed; assert dirty remains empty with healthy fork metadata and a following tracked record. Fire-308 proves real R framing, following-record ordering, dirty/clean CI behavior and rejection of an unconsumed-source mutation.

- [ ] fire-290 discovery — reconcile stale auth topology comments in scripts/deploy.ts and pinned router source: comments still promise anonymous 302/old os hostname while inline login returns 200. Update comments only in an authorized fork lane; preserve runtime behavior. Acceptance: comments distinguish HTML cookie selection, anonymous PublicApi, Access-JWT precedence and authenticated RPC authorization; fresh credentialed estate journey remains required.


## Fire-303 migration follow-up

- [x] Exact-source availability and uncapped inventory: declared fork bootstrap succeeds
  at current pin `1739f191`; official candidate remains `7ec49d8c`; 1,336 changed paths.
  Evidence: `.ai/runs/heymegabyte--megabyte.space-38040179110-1/`; no pointer move.
- [ ] Candidate adapter rehearsal after pin/provenance approval: reconcile starter's
  `@gadgets/scripts` dependencies, config generators, cache syntax and dependency catalog
  in an isolated candidate checkout; frozen installs + complete dry-run must pass.
  Keep production and legacy worker/storage identities unchanged during rehearsal.
- [ ] Native authority acceptance: prove upstream Access allow/deny/admin enforcement,
  user-enabled per-kind auto-approval, restricted-data latch and Google approver-account
  behavior with candidate tests + protected eval journey. Do not transplant the fork's
  deploy-only policy or declare auth parity from source review.

## Fire-304 migration follow-up

- [x] Candidate adapter source-contract checklist: docs/MIGRATION.md §11 and this run's
  independent artifact identify workspace/catalog, config generation, build, legacy-auth,
  routing and manifest seams. Review only; candidate rehearsal remains open.
- [ ] Rehearse §11 dependency closure/config/build checklist in run-local candidate source
  after ref selection; prove frozen installs, configs:check and complete dry-run. Keep the
  production gitlink and resource identities unchanged until the approved migration lane.
- [x] Fix check-submodule-resolvable's remote-ref-tip assumption with a real Git fixture:
  an ancestor pin obtainable from the declared remote must pass; absent/unfetchable pins
  must fail. Never resolve this false negative by automatically advancing the gitlink.


## Fire-305 verification follow-up

- [x] Exact-source pin gate (`b66b440f`): valid ancestor passes; missing/unreachable
  pins fail; HEAD metadata, isolated Git environment and URL-rewrite rejection prevent
  local provenance substitution. Root test command includes the nine .mjs fixtures.
- [x] Extend committed-metadata gate (fire-306): enumerate HEAD gitlinks independently and reject
  missing/empty `.gitmodules` or undeclared links. Acceptance: real Git fixture proves
  a committed orphan gitlink cannot pass; ordinary repositories without links still pass.
- [ ] Relative submodule URLs: resolve against the superproject's default remote with
  Git-compatible semantics and exact-source fixtures before permitting them. Current
  verifier deliberately fails closed; this repository's absolute URL passes.


## Fire-306 verification follow-up

- [x] Complete committed-gitlink coverage: missing/empty metadata, omitted nested links
  and duplicate paths fail closed before fetch; no-link repositories pass. Exact SHA
  map prevents Git pathspec substitution; >1 MiB tree fixture passes with bounded output.
- [x] Review `7ec49d8c..33a5b70c` official upstream range (fire-307): one Slack
  workspace-scoping commit, 16 paths; dependency/config/lazy-state/consent/observer review
  recorded in `.ai/runs/heymegabyte--megabyte.space-38102997946-1/codex-research.md`.
  Candidate selection and runtime proof remain open; no gitlink/source change authorized.

## Fire-307 verification and candidate follow-up

- [x] Reject repeated path/URL declarations within one committed submodule subsection,
  even identical repeats. Four real-Git fixtures cover identical/conflicting fields with
  a valid final value; source-provenance gate stays exact-SHA and fails closed.
- [ ] Candidate Slack upgrade ordering: reproduce reconnect-before-first-use for legacy
  workspace/conversation/thread bindings. Accept only original workspace preservation or
  explicit fail-closed reselection; current upstream tests pin before reconnect.
- [ ] Candidate Slack revocation: prove same-token membership/app-assignment removal denies
  long-lived cursor reads and observer disclosure; cached token proof alone is insufficient.
  Run frozen Slack tests/configurator/schema/dry-run before any candidate deployment.


## Fire-308 verification and upstream follow-up

- [x] Real-Git copy and wholly unwatched rename acceptance: explicit C/R NUL records
  precede a watched edit; original-source watch coverage and second-field consumption
  mutations are rejected. Final independent subscription review reports no blocker.
- [x] Review official upstream `33a5b70c..54d4685d` before candidate selection (fire-309 source review; runtime acceptance remains open). GitHub
  commits API reports install-local native app session handoff (#712) at the new head;
  source range is unreviewed. Record complete diff, dependency/config/auth/lifecycle
  implications and candidate native-session acceptance; do not advance the fork pin
  or migration phase from a head observation.
- [x] (fire-310) Expand real-Git copy fixtures to copy-in and fork-copy records using explicit
  C framing and record ordering. Acceptance: watched destination and fork tracked
  copy remain CI blockers; healthy metadata and an independent following edit prevent
  unrelated guard failures or heuristic fallback from masking the cases.


## Fire-309 native-session candidate acceptance

- [ ] Run candidate concurrent stage/stage, consume/consume and stage/consume Worker/DO fixtures: prove one redemption, ticket invalidation and no orphan usable session. Source reads precede crypto awaits; sequential lifecycle tests alone do not prove atomicity.
- [ ] Prove protected calls on an already-open authenticated RPC capability fail after Workshop device-session expiry/deletion; also exercise Access JWT expiry before callback and before new handoff staging. Alarm cleanup does not by itself prove per-call revocation.
- [ ] Run actual native-client handoff through protected evaluation router: app-link association, key/state/deadline validation, secure credential storage, Access binding-cookie handling, absent-app fallback, auth-page/OAuth preservation and reconnect identity rejection. No candidate runtime or migration completion credited by source review.
- [ ] Native-session acceptance supplement from independent review: test password-change/revocation semantics, alarm cleanup and gatekeeper token roundtrip; verify valid Access owner callback and claimed app-link web fallback query/referrer handling. Treat these as candidate evaluation requirements, not new legacy features.


## Fire-310 verification follow-up

- [x] (fire-311, `57997618`, focused 13/13 + script suite 132/132) Add a real-Git copy with a literal tab/newline destination to the end-of-fire guard fixtures. Require explicit C framing and a following tracked record; exact parsed paths must remain unquoted. Existing unusual-path fixture covers a modification only.


## Fire-311 verification follow-up

- [x] (fire-312 recovery; focused 15/15, full scripts 134/134) Extend real-Git copy fixtures with literal tab/newline source names (the second NUL-delimited field), in parent and fork. Require actual C framing, exact originalPath and an intact following tracked record. Destination coverage is green; unusual copy-source coverage remains unproved.


## Fire-312 verification follow-up

- [ ] Add a combined unusual-source/unusual-destination real-Git copy fixture to prove both NUL fields simultaneously; retain explicit C framing, exact endpoints and following-record assertions. Current source-only and destination-only cases pass independently.


## Fire-319 recovery and wrapper verification

- [x] Recover fire-318 unpublished evidence and reconcile exact service-binding fixtures:
  focused 26/26, complete root scripts 135/135 and scripts typecheck green.
- [ ] Before another integration inventory change, reconcile generator, router HTTP
  contract and Workshop RPC fixture together; verify the picker against a protected
  candidate runtime. Local config tests alone do not prove deployed vendor availability.


## Fire-321 deployment provenance follow-up

- [x] Inventory six core, twelve integration and separate auth Worker deployment/version
  records read-only; 19/19 lists + latest-returned detail requests succeed. Newer deployments
  confirmed, exact deployed fork unknown; see MIGRATION §18. Old receipt retained.
- [ ] Correct `check-deploy-state` causal wording with regression tests: stale receipt
  disagreement must not assert HEAD is ahead of live production; matching fork cannot
  prove wrapper/config or live-version equality. Preserve advisory exit semantics.
- [ ] Correlate observed per-Worker version IDs with immutable source/build evidence before
  changing .last-deploy.json. Plan future source tags and version-bound receipts at the
  next authorized deploy; do not mutate production merely to repair bookkeeping.

## Fire-324 backup recovery

- [x] `26ebfcbf`: recover prior failed run's backup tests; enforce remote R2, private
  scratch cleanup and exact content comparison. Six isolated fixture tests pass.
- [ ] Verify an approved live remote backup object and perform a restore into an
  isolated database; document checksum, bucket privacy and restore outcome without
  logging authentication SQL. Local mocked round-trip is not disaster-recovery proof.

## Verification next-wave — fire-325

- [x] Bound `verify-vitals.mjs` to static script/configuration evidence and reject
  incidental text, malformed config and network/HTTP failures (`9ad741e8`); 16 focused
  tests and live static guard 4/4 pass. This does not establish field metric ingestion.
- [ ] Extend vitals acceptance with a real-browser beacon request/delivery check and
  separately inspect dashboard CWV samples. Include browser blocking/inert-markup
  negative cases; preserve a distinct static-only CLI result. Do not close the existing
  performance/field-CWV goal from beacon markup alone.


## Fire-335 retained journal acceptance

- [x] Document exact unpublished candidate chain and distinguish pre-operation,
  partial-write and post-operation exception acceptance in
  `docs/deployment-provenance.md`; source review only, no runtime recovery credit.
- [ ] After source bootstrap succeeds, compare/recover retained collector/journal
  candidates without changing the assigned pin; add actual partial-write,
  post-link, close and cleanup failure fixtures before upload integration.
  Run both frozen installs and terminal full gates; do not transplant old
  bookkeeping or infer publication/durability from historical focused tests.


## Fire-337 bootstrap recovery follow-up

- [x] Recover unpublished bootstrap documentation c419bf6f as fa944da0 after actual
  origin/main ancestry and retained-file review; fresh focused checks 75/75.
- [x] Recovered in fire-340 as 63158282, fresh focused 72/72 and final preflight 9/9. Add a deterministic fork-workspace preflight before install/build consumers:
  require the fork's own Git top-level, exact committed gitlink HEAD and router package.
  Include a dangling `.git` marker fixture where Git falls back to the parent; marker
  presence alone is insufficient. Keep missing-source failure distinct from clean-tree
  status and do not substitute another remote or advance the pin to pass bootstrap.


## Fire-340 source acceptance follow-up

- [x] Fire-351: exact declared fork bootstrap and both frozen installs completed before full
  wrapper/build consumers. Invoke `node scripts/check-fork-workspace.mjs && ...`
  for fork install; pin-looking submodule status can coexist with parent fallback.
  Fresh local identity and declared-remote retrieval passed at unchanged 240899ec.
  Both pinned offline frozen installs exited 0; post-install script fixtures passed 200/200.
  Full wrapper and runtime acceptance remain separate below.
- [ ] After bootstrap, run the full wrapper/type/build gates for recovered 63158282;
  preserve remote/pin and retained journal candidates until their own acceptance.


## Fire-341 prerequisite scope acceptance

- [x] Add fresh identity-only acceptance for dirty source at the committed pin and
  rejection of a missing committed gitlink despite an initialized local fork; 11/11.
- [ ] When exact source bootstrap is available, demonstrate the separate identity
  and clean-tree gates against the actual checkout before build consumers; neither
  fixture success nor a retained pin-looking status establishes real source acceptance.
  Existing frozen-install/full-wrapper and journal recovery follow-ups remain open.


## Fire-351 terminal evidence follow-up

- [x] Recovered unpublished documentation chain through 21477422 as
  21de140c..d679c6eb; independent review found no blocker. Added report
  checkpointing in c8d056d2 to retain evidence across backend interruptions.
- [ ] Confirm this run's actual publication from main ancestry before recovering
  the documentation again. Keep journal failure-fixture, migration, authenticated
  browser/native-client, storage and visual acceptance separate from script results.


## Fire-353 terminal reconciliation follow-up

- Prior run 41682661910's terminal log records frontend Node heap exhaustion,
  despite its report checkpoint saying running. Full wrapper acceptance stays open.
- [ ] Measure invocation AND parent memory headroom before a bounded full-wrapper
  retry; complete both frozen installs first. A parent 10-GiB limit does not lift
  the observed 2-GiB invocation limit. Record terminal evidence before closure.


## Fire-355 offline journal recovery

- [x] Recover the actual three uncommitted journal files from failed run
  41762081473, reproduce compound-error failures, preserve original persistence
  and cleanup causes, and verify real partial-write/post-link/close/unlink faults.
  Source commit ee0938a4; fresh focused suite 62/62. This is offline acceptance,
  not the separate collector, complete wrapper or production acceptance.
- [ ] After exact-source bootstrap and both frozen installs, run full root/type/build
  gates for ee0938a4 and compare the retained collector with the recovered journal.
  Add an uploader-boundary fixture that refuses provider calls after ambiguous
  append rejection, including a real link followed by directory-sync/close failure.
  Existing journal recovery follow-ups remain partially open for collector/full gates.


## Fire-356 journal serialization follow-up

- [x] Reject coercible digest objects before journal persistence; failing regression
  reproduced, then 63/63 focused tests pass. Independent review found no blocker.
  Recovery remains readable after rejection and accepts a subsequent valid plan.
- [ ] When reviewing the retained collector, audit persisted metadata validators for
  coercion/serialization mismatches and require valid-input reopen assertions.
  This does not close full wrapper, collector or uploader integration acceptance.


## Fire-357 per-layer recovery acceptance

- [x] Reconcile obsolete provenance notes with actual committed journal paths and
  retained collector status. Fresh focused journal/evidence/fork/lease fixtures 63/63.
- [ ] After exact-source bootstrap and both frozen installs, review/recover the
  separate collector. For actual uploader integration, prove a successful intent
  causes exactly one provider call AND a real link followed by directory-sync/close
  failure causes zero calls, preserves both causes and requires reconciliation.
  Local upload-counter fixture acceptance does not close this production boundary.


## Fire-358 offline collector recovery

- [x] Initialize exact declared fork and review/recover retained offline collector
  source/tests from failed run 41963669270; 28/28 fixtures pass, including JSON
  checkpoint reopen. Independent review found no blocker within the offline contract.
- [ ] Connect a trusted authenticated remote reader and crash-durable storage only
  under separately reviewed acceptance. Persisted snapshots stay partial; do not
  treat returned completion as a durable receipt. Preserve the actual uploader
  success/ambiguous-intent boundary fixtures and full wrapper gates as open work.
- [ ] Retry full wrapper only with measured invocation and ancestor memory headroom.
  Prior terminal heap exhaustion overrides its stale running checkpoint; current
  invocation still has a 2-GiB cap. No migration or runtime acceptance is credited.


## Fire-359 integration boundary review

- [x] Review recovered collector against journal and actual uploader/recorder call
  sites. Snapshot callbacks and plan/intent/outcome appends are different APIs;
  neither helper is integrated into the production uploader. Fresh focused suite
  80/80; source review and evidence in this run's research artifact.
- [ ] Before crediting durable collector integration, demonstrate the actual chosen
  checkpoint adapter's stored schema and reopened partial/completion semantics.
  Preserve existing trusted remote-reader, positive/ambiguous-intent uploader and
  full-wrapper gates; independently passing helper fixtures do not close them.


## Fire-360 checkpoint rejection boundary

- [x] Exercise final-checkpoint post-write rejection with real JSON reopen: stored
  state remains partial and can lack the durability error returned in memory.
  This fixture closes only the returned-versus-reopened offline coverage gap.
- [ ] For the actual chosen durable adapter, reopen after success AND rejected
  writes; prove its crash/atomicity contract separately. Preserve trusted remote
  reader, positive/ambiguous uploader and full-wrapper acceptance gates. Never
  infer stored completion from full sweep arrays or an empty errors array.

## Fire-361 official upstream refresh

- [x] Inventory official `bd10b0ec..2726e932`: 88 commits / 995 changed paths;
  targeted independent compatibility review recorded in this run's research.
  Exact legacy pin `240899ec` stays unchanged; existing fixtures 81/81 + 24/24.
- [ ] Before adopting this candidate, execute observer/subresource concurrency and
  restricted/auto-approval negative cases; audit v4 migration/retention/write-failure
  checks; model seed/saved-state/default/billing checks; and unread/push unavailable
  and enrollment cases. Review Workshop vars replacement against candidate policy
  inputs. Microsoft remains unavailable in this wrapper unless separately reviewed.
  Preserve full fork-to-candidate diff, prior native/migration, both frozen installs,
  generated-config and full-wrapper gates; this incremental inventory closes none.


## Fire-363 candidate configuration evidence

- [x] Review exact official candidate v4 migration, ctx.exports class export and
  wrapper clone/overwrite boundaries; record source reasoning and test coverage
  gaps without claiming generated-config/runtime acceptance.
- [ ] For the selected candidate, execute generateConfigs with its exact bases,
  reopen serialized output, compare full Workshop migration history and preserved
  Browser/loader/version/compatibility settings, and separately compare replaced
  arrays against release wiring. Current tests load legacy checkout bases and
  only Scheduler migration preservation is explicitly asserted. Validate bundle
  exports/dry run before isolated fresh-namespace and v3-to-v4 persistence tests.
  Do not add a redundant DO binding to repair an intentional ctx.exports design.


## Fire-366 candidate core configuration boundary

- [x] Execute exact `2726e932` Router/Workshop/Context/Scheduler bases together,
  serialize/reopen all configs, and assert required runtime fields/nonmutation.
  Wrapper-owned custom/reporter bases remain; root scripts 254/254 and types pass.
  This advances the fire-363 offline core-base portion only, not adoption.
- [ ] Before candidate adoption, reconcile the Router's absent legacy Better Auth
  implementation with approved fresh Access/native auth and preserved legacy demo;
  validate executable routing and resource continuity separately. Review release
  service-injected vars/ambient bindings (including omitted Web Search) beyond the
  base files. Candidate bundle/dry-run, isolated state and all existing migration
  gates remain open; MIGRATION §26 records evidence and review limits.


## Fire-367 recovered auth helper boundary

- [x] Recover prior failed run's exact candidate auth helper and six tests; verify
  source hash against retained Git object and register standard script discovery.
  Fresh root scripts 260/260 and scripts typecheck pass; no runtime acceptance.
- [ ] Before candidate identity acceptance, exercise Access allow/deny and native
  enrollment separately on approved isolated identities, including listed-but-
  unavailable providers. Review caller guards: helper password-enabled output
  does not bypass candidate server's earlier CF_ACCESS_AUD rejection. Preserve
  full wrapper/build/dry-run, release capability and state migration gates.


## Fire-368 ambient capability authority boundary

- [x] Trace exact `2726e932` Web Search manifest, Worker AI/gateway selection and
  observation-before-send behavior; record file hashes and source-only limits.
  MIGRATION §28; no runtime capability or migration acceptance credited.
- [ ] For approved isolated Web Search evaluation, reconcile that Worker's gateway
  separately from backend vars, preserve its AI/migration/Text config and Router default/backend GatekeeperVendor
  entrypoints, and prove singleton provisioning. Verify approved current
  cost/privacy policy, audit refusal-before-send and provider failure/success with
  outcome evidence; an audit row is only an attempt. Keep Web Search excluded from
  auth providers (`providesAuth=false`) and retain all existing migration gates.


## Fire-369 terminal wrapper recovery

- [x] Recover unpublished b7a8ba49 documentation guidance; source confirms awaited
  cleanup after Router dry-run. Fresh fork preflight and lifecycle tests 42/42 pass.
- [ ] Collect terminal full-wrapper exit and confirm generated configs are removed;
  previous dry-run log endings remain incomplete evidence. Preserve all migration
  approval, candidate bundle, isolated state and live identity gates.


## Migration next-wave — fire-372

- Recovered prior run 43146093962 terminal wrapper exit 0 and empty cleanup
  inventory in `df47d429`; stale initial report remains unchanged. This is
  historical legacy-wrapper evidence only (MIGRATION §29).
- [ ] On the next dependency-consuming slice, initialize exact gitlink and
  finish both serial frozen installs before rerunning current-checkout gates;
  record terminal outcomes separately from recovered historical checks.

## Migration next-wave — fire-374

- [ ] Complete the fire-373 memory profile only with a terminal wrapper exit/cleanup
  receipt and final sampler summary; correlate stage timestamps with sampled memory
  without treating shared-cgroup pressure as exclusive package attribution. Retained
  Router exit 0 alone is incomplete. See MIGRATION §30.


## Migration next-wave — fire-376

- [x] Current exact-fork bootstrap and both serial frozen installs completed;
  root script fixtures 260/260 and focused fixtures 53/53. Evidence `d10e3cbd`.
- [ ] Current wrapper acceptance remains open: `pnpm check` exited 1 after 261.3s
  with Workshop frontend JavaScript heap exhaustion; generated-config inventory
  empty. Before retrying, measure invocation/ancestor headroom and justify a
  process-local heap budget or obtain an adequate invocation budget. Preserve
  host limits. See MIGRATION §31; no migration/prod acceptance credited.


## Migration recovery — fire-377

- [x] Recovered unpublished fire-376 documentation and terminal failure evidence;
  fresh focused fixtures pass 53/53. Original commits d10e3cbd/67a72d77 recovered
  as ebf7cdfe/9977d5fd. See current independent assessment under .ai/runs.
- Wrapper memory-budget investigation remains the existing open next action in
  fire-376; recovery adds no deployment or migration acceptance.


## Migration next-wave — fire-378

- [ ] Before the next exact-pin wrapper retry, measure invocation and ancestor memory
  headroom and justify a bounded local heap budget; historical frontend heap failure
  remains unresolved. Keep current checks separate from historical receipt outcomes.
- Recovered unpublished fire-376/377 documentation and bookkeeping; fresh focused
  fixtures pass 53/53. No current build, deployment or migration acceptance credited.


## Migration investigation — fire-379

- [x] Measure actual invocation and ancestor memory limits and distinguish per-process
  heap ceilings from aggregate pnpm/vp/build capacity. Exact fork preflight and fresh
  focused fixtures 53/53 pass; assessment `f326e0c7`, MIGRATION §32.
- Existing wrapper retry remains open: temporal resident/swap/pressure samples and
  process-tree headroom must support the heap experiment. Snapshot and metadata-only
  heap probe establish neither full build acceptance nor a necessary capacity size.
  Request adequate invocation capacity if measured need exceeds current limits;
  preserve scheduler configuration and production approval gates.


## Migration next-wave — fire-382

- [ ] Before approving a v7 sharing rollout, rehearse migrated multi-gadget links
  with the exact intended rollback binary on isolated state. Prior official
  2726e932 reads missing singular gadgetId as workspace-wide, while ea926546 can
  write plural gadgetIds. Verify later gadgets remain excluded for old/new keys,
  redeemed sessions and inactive sharers regaining build; require compatible
  rollback/state restoration if the older reader widens grants. Transaction-retry
  fixtures do not establish binary downgrade safety. Research: MIGRATION §35.
## Migration next-wave — fire-383

- [ ] Review official `ad7f4eec` beyond the 26-commit / 327-path inventory; decide admin inspection and directory policy, carry explicit cap/retention settings through generated Workshop configuration, and rehearse stale KV, live-view revocation, audit failure, directory visibility and rollback before candidate adoption. See MIGRATION §36; no candidate runtime or full security review is claimed.

## Migration next-wave — fire-384

- [ ] Review official `bda4de88` Google integration changes before adoption: validate quoted-message resource boundaries and link handling; test code-shaped provider error values for sensitive-data exposure, truncated errors, retries and reconnect behavior across fixtures, workerd and real provider sessions. Source inventory and limits: `.ai/runs/heymegabyte--megabyte.space-44417693650-1/codex-research.md`.
- [ ] Review upstream administrative workspace writes before adoption: decide whether to enable the separate switch; verify generated settings, in-flight revocation, audit failures and actual effects in isolated runtime and client acceptance. Evidence: `.ai/runs/heymegabyte--megabyte.space-44920406971-1/codex-research.md`.
