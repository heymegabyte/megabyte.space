# Deployment source correlation — execution specification

Status: proposed implementation contract, fire-326 (2026-10-27). No deployment
behavior has changed. Fire-327 adds an offline validator only (below).
Governing mission: [ADR 0002](decisions/0002-fresh-cloudflare-os-relaunch.md).
The [operator procedure](../.agents/skills/cloudflare-os-operator/SKILL.md) continues
to govern production approval, storage compatibility and rollback.

**Update (2026-12-23):** `cloudflare-os` was consolidated from a git **submodule** into a git
**subtree**. The "gitlink" this spec correlates is now the vendored directory's **tree OID** —
`record-deploy.mjs` + `check-deploy-state.mjs` still read it via `git rev-parse HEAD:cloudflare-os`
(the comparison is unchanged, and a tree OID is a stronger fingerprint since it reflects shipped
content). The submodule / gitlink / `.gitmodules` references in the contract below and in the
appended per-fire provenance log are PRESERVED as the accurate record of that era — do not rewrite
them. Current vendoring + upgrade flow: `docs/cloudflare-os-vendoring.md`.

The current `.last-deploy.json` is a local assertion about HEAD, not immutable
build or live-version evidence. Keep historical receipts unchanged. Implement this
contract before crediting the migration's per-Worker source-correlation acceptance.

## Observed seams

| Entry point | Build/upload behavior today | Required scope |
|---|---|---|
| `scripts/deploy.ts` | Builds working-tree sources; sequential uploads, router last | Configured core Workers (errors conditional), plus every `EXTRA_GATEKEEPERS` entry |
| `scripts/deploy-router-only.ts` | Generates router config; uploads existing frontend dist | Router only, with a verified frontend build manifest |
| `packages/auth` deploy script | Independent Wrangler deployment | Auth only; never implied by a core rollout |
| `scripts/deploy-authed.mjs` / root deploy script | Calls full deployment, then recorder | Preserve scope and durable partial results through wrapper failures |
| `scripts/record-deploy.mjs` | Reads HEAD/gitlink after command completion | Consume build/upload evidence; never invent version IDs or stamp current HEAD as proof |

Source inventory in [`deploy.ts`](../scripts/deploy.ts) and
[`auth/package.json`](../packages/auth/package.json) includes six core Workers and twelve extras. With separate
auth this is nineteen; derive scope from reviewed configuration, not this count.
An omitted/disabled Worker is explicitly outside the rollout. A snapshot of the
estate includes its observed prior version without claiming it was rebuilt.

## Build inputs and manifest

1. Build from a fresh isolated checkout of an exact outer commit and its exact
   committed fork gitlink, never from a mutable checkout merely labeled with HEAD.
   Verify the submodule's own `.git` marker, HEAD, declared remote provenance and
   absence of replacement refs. Freeze both workspace lockfiles and record SHA-256
   digests, Node/pnpm/Wrangler versions, and the exact build commands. Resolve and
   record the CLI executable/package from each invocation workspace: root/auth use
   the outer lock, fork packages use the fork lock. Never assume the pins agree.
2. Reject staged, unstaged, untracked or nested-submodule source changes before
   snapshot creation. Never reset/remove owner files to satisfy this gate. Keep
   journal/bookkeeping outside the build snapshot. Reject unexpected ignored inputs
   such as local env/config files; explicitly enumerate allowed dependency/build
   outputs. Do not publish secret values or hashes of low-entropy secrets.
3. Install both workspaces frozen. Rebuild required frontend/configurators without
   replaying stale cached artifacts. Record permitted non-secret build environment
   inputs; reject unrecorded overrides. Router-only must rebuild or consume a manifest
   identifying and hashing the actual frontend asset tree, not trust existing dist.
   Require its outer/fork input commits to match this snapshot; reject mixed-source
   router uploads in this first implementation. Auth uses the same pipeline; its
   receipt covers code/config upload, never a D1 schema migration.
4. Hash each generated effective Wrangler config and actual upload artifacts,
   including frontend/configurator assets and Worker modules. Define canonical path
   ordering and byte hashing. Reject source symlinks escaping the snapshot; record
   in-snapshot targets and reject cycles/dangling links. Capture Wrangler transforms/bundling;
   a source hash or pre-bundle hash is not an upload digest. If exact uploaded-byte
   capture is unavailable, label it unverified and do not claim byte attestation.
5. Write a canonical versioned manifest with outer/fork commit, lock digests,
   toolchain, approved config identity, Worker scope, input/artifact digests and
   non-secret build settings. Store it in durable content-addressed evidence; compute
   its digest before uploading. Pin immutable dependencies/artifacts or explicitly
   state remaining reproducibility limits. No credentials, env dumps or raw CLI logs.

The upload must use the same sealed artifacts/config as the manifest. Source or
artifact mutation between snapshot, build and upload aborts before the next write;
mutations after any successful upload produce a partial rollout. Tags and messages
are untrusted publisher assertions, not cryptographic proof of a trustworthy build.

## Per-Worker rollout journal and read-back

- Allocate an invocation ID and a planned Worker/account scope before the first
  mutation. Persist a private non-secret journal outside the disposable build tree.
  Proposed implementation location: `~/ai/state/deployment-evidence/megabyte.space/`
  under owner-only directories/files (0700/0600), keyed by invocation/manifest digest.
  Export only allowlisted non-secret manifests and journal snapshots as GitHub Actions
  evidence artifacts with the fleet's 90-day retention. Artifact upload failure is
  reported; local persistence alone is not off-host backup. Rehearse retention/access
  and retrieval before accepting this store. Hash verification detects changed bytes
  against the recorded digest; it does not defend against a malicious deploy owner.
  Record prior deployment/version allocations for all affected Workers as rollback
  anchors. Before writes, require approved old/new RPC compatibility for the planned
  order and compare live routes/domains/triggers against approved intent. Changes
  require operator review; config hashing alone cannot prevent hostname detachment.
  Anchors feed the operator rollback matrix; migration-incompatible Workers require
  forward repair, not automatic rollback to a version ID. Reading history is bounded;
  record truncation and pagination explicitly.
- Attach a compact manifest identifier through documented Wrangler version metadata.
  Verify `--tag`/`--message` support and length/character limits using the locked CLI
  and isolated rehearsal. Do not guess limits or add runtime bindings/headers.
- After EACH upload, persist Worker name, account, manifest digest, returned version
  ID and command outcome atomically. Retrieve that exact version's metadata and the
  observed deployment ID/version allocations through authenticated read-only APIs.
  Assert metadata matches the manifest identifier and deployment references that ID
  at the intended traffic percentage (100% for the current one-step deploy path).
  Record observation time and concurrent changes.
- Do not match by latest version, timestamps, branch tips or short SHA alone. A
  version existing is not evidence that it receives traffic. If an upload times out
  or its response is lost, mark outcome unknown and reconcile invocation metadata
  before retrying; never assume absence from a truncated list means no write occurred.
- On upload, persistence or read-back failure, stop later uploads and preserve prior
  results. Missing or ambiguous IDs remain unknown. Write an interrupted/partial
  receipt even when the wrapper exits nonzero. Persist intent before the upload;
  if storage itself fails, preserve the last durable journal and reconstruct missing
  outcomes on restart. Write the partial receipt once persistence is available.
  Never continue with a fabricated
  all-success summary or overwrite the previous complete receipt with partial data.
- Read-back correlation is per Worker at a recorded time; it does not establish an
  atomic whole-estate snapshot. Unrelated concurrent deploys invalidate affected
  correlations until re-read. Preserve actual mixed-version allocations.

Every Worker entry records `evidenceLevel`: `metadata-only`, `sealed-inputs`, or
`upload-bytes-verified`. The last requires a rehearsed single-build/sealed-upload
mechanism and independent comparison of remote content/digests where supported; two
bundling runs and a matching publisher tag are insufficient. Missing remote byte
comparison stays explicit. An out-of-band deploy or secret update can change the
version and invalidates the affected correlation until reconciled.

A separate complete rollout receipt references the content-addressed manifest and
all journal entries. `complete` means planned rollout metadata/allocation coverage,
not source/byte attestation. Record aggregate evidence at the weakest Worker level;
source/byte acceptance cannot pass on metadata-only evidence. Mark complete only
when EVERY planned Worker has matching
version metadata and intended observed deployment allocation. Keep scoped receipts
for router/auth-only work; never advance a whole-estate deployment marker from one
Worker. Preserve the legacy receipt schema/guard behavior until consumers migrate;
new evidence is additive, and absent evidence remains absent.

## Acceptance and safe implementation order

1. **Offline contract tests first:** dirty/staged/untracked/nested fork inputs,
   absent fork marker, divergent gitlink, replacement refs, ignored env injection,
   stale router dist, asset/config mutation, lock mismatch and unrecorded overrides
   must fail before any upload. Include paths with spaces and source symlinks.
2. **Journal tests:** simulate failure at every stage (including first/last Worker),
   lost response, disk-write failure, interruption/restart, read-back failure,
   metadata mismatch, zero/split traffic, concurrent deployment and truncated history.
   Prove a partial rollout cannot advance a complete receipt. Verify conditional
   errors, every extra gatekeeper and independent router/auth scopes.
3. **Local gates:** frozen installs in both workspaces; touched tests, root script
   suite, scripts typecheck and `pnpm check`. Inspect generated configs and upload
   artifact collection under locked Wrangler. `--check`/dry runs never create a
   successful remote receipt or require deployment credentials to stamp fake IDs.
4. **Isolated rehearsal:** only after approving independent test Worker identities,
   protected route and fresh state, exercise upload metadata round trip and a safe
   interrupted rollout. Do not use production resources as a fixture. Test journal
   durability and restart reconciliation, then inspect exact version allocations.
5. **Production:** present the operator mutation/rollback summary, with unchanged
   auth/storage/routing boundaries unless separately approved. One controlled deploy
   records every affected Worker; verify metadata and runtime separately under
   operator §11 and the existing `scripts/verify-prod.mjs` estate checks. Neither
   that verifier nor a receipt substitutes for the other migration acceptance gates. Do not
   redeploy legacy production just to repair its historical receipt.

Future code seams: manifest/snapshot and journal helpers in `scripts/`; integrate
`deployWorker`, router-only and auth upload paths; migrate recorder/guard consumers
last. No submodule edits, scheduler changes, new public telemetry or source headers
are needed. One helper with explicit scopes avoids divergent receipt formats.

## Evidence limits and references

Source correlation cannot establish Access/admin denial, route ownership, provider
billing/retention, RPC compatibility, state migration/persistence, browser correctness,
visual quality or rollback safety. These remain separate operator acceptance gates.
A retained manifest supplies auditable publisher evidence; trustworthy byte-level
attestation requires a verified build/upload capture and protected evidence storage.

Cloudflare documentation checked 2026-10-27:

- [Wrangler deploy metadata options](https://developers.cloudflare.com/workers/wrangler/commands/workers/)
- [Versions versus traffic deployments](https://developers.cloudflare.com/workers/versions-and-deployments/)
- [Retrieve exact Worker version](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/versions/methods/get/)

These establish platform mechanisms. Locked-CLI compatibility and live round-trip
behavior remain untested in this iteration.

## Offline metadata validator — fire-327

`scripts/rollout-evidence.mjs` exports `assessRollout(plan, entries)` without network,
filesystem or deployment side effects. It requires exact planned Worker coverage,
invocation/account/manifest agreement, successful upload outcomes, exact-version
read-back and a single observed 100% allocation. Missing/unknown/duplicate results,
metadata mismatch and split/zero traffic fail closed. Observation times must be
round-tripping UTC ISO timestamps with seconds or milliseconds (a trailing `Z`).
Auth/router-only plans remain independent scopes. Run `node --test scripts/rollout-evidence.test.mjs`.

A complete result means supplied metadata coverage only. Its evidence level is
capped at `metadata-only`, even if a caller supplies stronger labels. Inputs must
come from a trusted collector; this helper neither authenticates API responses nor
checks snapshot/build artifacts. Observations describe their recorded time only;
the collector must invalidate/re-read affected entries after concurrent changes.
Disk durability, interrupted upload reconciliation, paginated remote discovery,
source/byte attestation and deploy/recorder integration remain unimplemented.
Historical receipts and production behavior are unchanged.


## Retained journal recovery acceptance — fire-335

The failed fire-334 result `0b611f883690f56470657248f5df7bab7180f59e`
is not an ancestor of the fetched `origin/main` (`39472432`, checked 2026-10-30).
Its clean retained worktree contains offline collector/journal implementation and
fixtures; these are **unpublished candidates**, not installed deployment behavior.
Do not reimplement them or infer publication from a prior test report.

Recover into a future assigned workspace only after comparing current main and
establishing its source/bootstrap context. The retained candidate chain is:

| Commit | Candidate scope |
|---|---|
| `768f987a` | Offline collector, journal and initial tests/specification |
| `b657253e`, `863abdcc` | Bounded remote diagnostics and recovery guidance |
| `4f07994e` | Sync-failure and SIGKILL fixtures |
| `a31b2352` | Pre-write/pre-link failure and successful-write mutation fixtures |
| `0b611f88` | Historical fire bookkeeping; do not transplant as fresh evidence |

Inspect each diff before recovery: these are dependency-ordered candidates, not an
instruction to cherry-pick a whole failed result. Preserve the assigned gitlink.
At fire-335, that checkout contained neither `rollout-journal.mjs` nor the collector.
The journal was subsequently recovered and repaired in fires 355–356; see the
[current acceptance map](#current-offline-provenance-acceptance--fire-357). The collector
was still a retained candidate at fire-357 and was recovered in fire-358; see the
[current acceptance map](#current-offline-provenance-acceptance--fire-357). The
`rollout-evidence` validator is a separate committed layer.

### Required fault cases before upload integration

The retained child harness throws **before** `writeFile` and **before** `link`.
Its directory-sync failures occur after a real link. Neither proves a partial
write or a link that commits and then reports an error. Add the following cases
using a real parent reader and isolated child fault adapters:

| Injection boundary | Required recovered state and caller behavior |
|---|---|
| Write an actual prefix of serialized JSON, then throw before link | Numbered committed prefix unchanged; pending fragment ignored; a fresh append can succeed; no upload invoked |
| Perform real link, then throw before directory sync | Numbered intent may already be readable; append rejects; stop and reconcile; duplicate intent must be rejected; readability is not durability |
| Fail temporary-file close after write/sync | Determine whether link was reached from the actual files; preserve original failure context; never authorize an upload from a rejected append |
| Fail pending-file unlink after successful link/directory sync | Intent remains readable and pending; append rejects despite committed bytes; caller must reconcile rather than retry the upload |
| Corrupt or truncate an already numbered record | Reader rejects malformed/hash-invalid history; never silently skip it or reconstruct a successful outcome |

For each case assert the exact numbered records, outcome, pending files and
terminal child exit/signal. A rejected append is ambiguous when its link may have
succeeded: do not equate rejection with permission to retry. Do not automatically
delete pending files while another append might own them. The directory remains
private/trusted and no fixture establishes hostile-filesystem resistance.

These are acceptance requirements, not freshly executed tests. Even successful
process fixtures cannot prove hardware power-loss durability. After recovery,
collect terminal focused, complete root suite, scripts typecheck and full wrapper
results following both frozen installs. Keep source sealing, remote adapters,
provider metadata round trip, upload integration and migration acceptance open.

**Loop improvement:** distinguish pre-operation exceptions, partial operations and
post-operation exceptions in future fault reports. Name the last real filesystem
operation that completed; an injected method name alone overstates coverage.


## Source bootstrap observation — fire-336

At assigned/fetched main `1a737f3a`, gitlink `026dceeb` remains uninitialized after
bounded initialization. One direct exact-SHA fetch from the unchanged declared fork
returned `upload-pack: not our ref`; this establishes a failed retrieval, not permanent
absence or a permission diagnosis. Preserve the gitlink and remote while resolving
source availability. Do not substitute another fork or a moving branch tip.

An attempted install from the empty submodule discovered the parent workspace.
Neither 90-second install invocation returned success, so neither receives bootstrap
credit. Verify the submodule's own `.git` marker, exact pinned HEAD and router package
before installing; then require terminal frozen-install success in each workspace.
At fire-336, the retained collector/journal chain above remained unpublished and
unrecovered. Later journal recovery does not publish the separate collector candidate.
Focused provenance/metadata fixtures pass 50/50; no full wrapper, production, browser,
native-client, durability or migration acceptance follows from those fixtures.


## Bootstrap diagnostic evidence boundaries — fire-342

Use bounded probes before dependency consumers. On the Ubuntu fleet, for example,
run `timeout --kill-after=5s 50s env GIT_TERMINAL_PROMPT=0 git submodule update --init cloudflare-os`
and record its terminal status. Exit 124 means the time budget expired; it does not
identify authentication, network, repository visibility or pin availability as the
cause. Exit 137 after the kill grace period also leaves retrieval incomplete. Stop only this iteration's remaining query processes before closing; never
kill another run's processes or alter global credential helpers to diagnose a stall.

| Observed result | Supported conclusion | Acceptance still open |
|---|---|---|
| Anonymous GitHub repository lookup returns HTTP 404 | Anonymous access did not resolve the repository; private visibility, insufficient access and absence remain ambiguous | Authenticated declared-source exact-pin retrieval |
| Git with credentials disabled requests a username | That anonymous Git request needs authentication | Existing official authentication readiness and repository access; do not replace credentials |
| Bounded `gh` request exits 124 | No terminal CLI result within the budget | History/access query; public history may be read separately if available |
| Public Actions API returns completed success | The workflow reported success at the recorded input SHA | Result-commit publication: inspect receipts and actual `origin/main` ancestry |
| Exact-SHA fetch from declared remote completes with `not our ref` | This retrieval failed | Future availability and permission diagnosis; preserve remote/pin |
| Local fork preflight rejects missing own `.git` marker | This workspace lacks the required independent fork identity | Bootstrap, both frozen installs and full wrapper/build acceptance |
| Local fork preflight succeeds | Own Git repository, committed pinned HEAD and router package were found | Remote provenance, clean tree, dependencies, builds and runtime acceptance |

Do not log credential-helper output, tokens or raw authentication transcripts.
HTTP reachability is a separate observation: a successful `github.com` request does
not establish that `gh` authentication or private fork access works. Keep the remote,
gitlink and retained recovery candidates unchanged while source acceptance is open.


### Process evidence for a stalled query — fire-343

Before terminating a stalled invocation, a minimal process-tree snapshot can record
PID, parent PID, executable basename, process state, elapsed time and wait channel.
Exclude arguments, environment and credential-helper output. Restrict conclusions
to that invocation's descendants; unrelated fleet jobs can run the same executables.
A waiting Git transport with a `gh` descendant locates a pending helper stage, but
does not prove expired credentials, missing repository access or a network cause.
Stop only descendants confirmed to belong to the current invocation. Preserve
official authentication and the declared source URL/pin.


### Session-bus differential probe — fire-344

Fire-344's ordinary bounded `gh` and submodule requests timed out. Removing
`DBUS_SESSION_BUS_ADDRESS` also timed out. A process-local diagnostic override using
`DBUS_SESSION_BUS_ADDRESS=unix:path=/nonexistent` instead returned promptly:
`gh api user` returned HTTP 401, the fork repository lookup returned HTTP 404,
and Git initialized the declared fork at `240899ec34e822a0afa695e3c7b48a41c2db9c4c`.
The separate exact-SHA fetch gate subsequently passed from the committed remote.

This is a diagnostic environment override, not a fleet configuration or credential
repair. It makes that process's session bus unavailable, so a credential that is
only in the keyring may become unavailable too. A 401 under this override does not
prove that the normal official session is expired; Git and `gh` may resolve
credentials differently. Do not copy, print, replace or extract stored credentials.
Do not set the override globally or infer the keyring's root cause from this one
comparison. Preserve the declared remote and pin and record each command's outcome
separately. Local initialization alone still does not establish clean source,
locked dependency installation, full builds or production acceptance.


### Serialize bootstrap diagnostics — fire-345

Wait for the original bounded bootstrap and its owned descendants to terminate
before another initialization/fetch/checkout attempt in the same submodule. A
concurrent clone cleanup can remove a marker or objects after a successful fetch,
so a fetch success alone is not local checkout acceptance. Re-run the own-workspace
preflight after sequential initialization. This does not change declared-source
provenance requirements or authorize cleanup of another run's processes/worktree.


### Package progress is not installation completion — fire-347

On the Ubuntu fleet, both pinned `pnpm@11.17.0` frozen installs reached an
`added …, done` progress line but exceeded a 150-second process budget (exit 124).
Neither workspace had its `node_modules/.modules.yaml` or executable links at that
observation. This locates incomplete installation after package-addition progress;
it does not identify a registry, lifecycle-script, filesystem or resource cause.
Do not run dependency consumers or credit bootstrap from the progress line. Require
the install process's successful terminal exit for BOTH workspaces first.

A `pnpm` executable found on PATH may be an unconfigured Volta shim: fire-347's
shim returned exit 126. Use the checkout-pinned on-demand version as documented in
CLAUDE.md, and verify the version before a direct cached invocation. A newer cached
pnpm can attempt its own package-manager bootstrap; its failure is not evidence
about the pinned install. Keep diagnostic retries bounded and record them separately.


### Nested launcher evidence — fire-348

Fire-348 completed both exact-pin frozen offline installs using pnpm 11.17.0
(root 2m 50.7s; fork 2m 35.4s). The subsequent direct pinned-JS `check` invocation
passed local identity and declared-remote retrieval, then exited 1 at the nested
`pnpm run check:interconnect`: its shell could not resolve `pnpm`. This is a
launcher failure, not a failed interconnect assertion. A retry uses a private
run-local PATH shim pointing to the same pinned JS entry; no global shim,
credentials, deployment config or fork source was changed. Its terminal outcome
is recorded in the fire report separately. Successful installation alone does
not verify nested launcher availability.

### Reconcile terminal logs and effective memory limits — fire-349

The retained fire-348 report left its wrapper retry incomplete, but its final
`check-retry.log` records frontend V8 heap exhaustion and a failed wrapper command.
Reconcile that terminal evidence before repeating the check; do not inherit an
unfinished report as either green or a still-running process.

Inspect the invocation's own cgroup and every limiting ancestor before a heap
retry. Fire-349 observed an 846 MiB Node heap, a 2 GiB invocation cgroup and a
10 GiB fleet ancestor. The smaller descendant limit still applies; free host
memory does not authorize a heap sized to the ancestor. Leave headroom for native
allocations, child processes and the agent itself. Use only a bounded process-local
retry when measured headroom permits; do not change host services to pass a build.


## Offline journal recovery — fire-355

Recovered the actual uncommitted journal helper and fixtures from failed run
41762081473. At fire-355 the collector candidate was still unrecovered; fire-358
subsequently recovered it (see the [current acceptance map](#current-offline-provenance-acceptance--fire-357)).
The journal helper is standalone:
no uploader, recorder or production command imports it. Its records never credit
rollout completion. Numbered files are exclusive links in a private trusted directory;
readability after a failed append requires reconciliation before any upload retry.

Fresh fault execution reproduced cleanup masking the original persistence failure.
The recovered helper now preserves both errors with AggregateError and the original
cause, including directory sync/close failures after linking. Fault adapters exercise
real prefix writes, real link-before-error, close-after-write, pending unlink, and
SIGKILL; the unmodified parent reader checks exact committed/pending files. These
fixtures prove local recovery behavior, not hardware durability or production upload
ordering. Hash chains do not authenticate hostile rewriting or suffix deletion.

Loop improvement: when testing compound persistence failures, inspect the ordered
AggregateError members and original cause as well as the caller rejection. A cleanup
failure must not erase the operation needed to determine reconciliation scope.

Both frozen installs, full script/type/build gates and exact-source bootstrap remain
open this fire; bounded source retrieval timed out. Keep the existing pin/remote,
historical receipt, migration gates and visual scores unchanged. Next: recover and
review the separate collector against this journal API only after source bootstrap;
require real uploader refusal after ambiguous append outcomes before integration.

## Current offline provenance acceptance — fire-357

This map reconciles historical recovery notes with assigned base `cde8f268`.
Fetched `origin/main` contains that base and journal recovery `ee0938a4`; retained
collector commit `768f987a` is not its ancestor. Historical chain membership alone
does not establish publication of every candidate file. Check actual paths as well.

| Layer | Current source and accepted boundary | Remaining acceptance |
|---|---|---|
| Offline assessor | `scripts/rollout-evidence.mjs` validates supplied metadata and caps completion at metadata-only | Trusted remote collection and immutable byte/source attestation |
| Offline journal | `scripts/rollout-journal.mjs` and two fixture files recovered in fire-355; primitive digest guard added in fire-356 | Full wrapper gates after exact-source bootstrap and both frozen installs; uploader integration |
| Offline collector | `scripts/collect-rollout-evidence.mjs` and tests recovered in fire-358 from retained run 41963669270; 28/28 fixtures including JSON checkpoint reopen | Remote authenticated adapter, crash-durable storage, journal/uploader integration and full wrapper acceptance |
| Production uploader/recorder | No journal import in `scripts/deploy.ts` or `scripts/record-deploy.mjs` | Durable intent before provider mutation; refusal after ambiguous append rejection; exact per-Worker read-back |

The journal crash fixture's `upload()` counter is a local caller stand-in. Its zero
count proves that this fixture stops after rejection; it does **not** establish that
the production uploader stops. Keep uploader acceptance open even when all journal
fault tests pass. A future uploader-boundary fixture must drive the actual uploader
entry point with an injected provider adapter and the real journal, perform the real
intent link, then fail directory sync/close. Assert zero provider calls, propagated
ordered persistence/cleanup causes, readable pending intent and refusal of duplicate
intent on reopen. Include the successful append → exactly one provider call path
so a disconnected adapter cannot make the negative case pass vacuously.

Loop improvement: recovery bookkeeping must identify **each layer and its actual
paths**, rather than calling a dependency-ordered chain wholly recovered or wholly
unrecovered. Keep historical observations dated and link them to this current map;
never reinterpret an old test result as fresh acceptance.


## Offline collector recovery — fire-358 (2026-11-05)

Recovered the actual retained helper/tests after initializing declared fork
`240899ec` and passing own-Git preflight. Both independent review and assigned-tree
fixtures found no blocker within the trusted-adapter offline contract: 28/28 tests
pass, including valid JSON reopen, fresh restart reads, changing getters, detached
metadata, interrupted prefixes and checkpoint rejection. Existing focused
assessor/journal/crash/fork/lease fixtures pass 63/63.

Every checkpoint intentionally remains `complete:false`; successful completion
exists only in the returned result and is capped at metadata-only. The JSON file
fixture proves serialization/read-back, not crash durability or atomic replacement.
Two matching sweeps do not establish atomic estate state, ABA detection, remote
authentication or source/upload bytes. The separate journal is not integrated.

Prior run 41963669270's terminal wrapper log shows frontend Node heap exhaustion;
its checkpoint saying running is not acceptance. Current invocation has a 2-GiB
cgroup cap and observed usage about 1.5 GiB; no full-build retry is credited.
No deployment, receipt, pin, migration or visual acceptance changed.


## Integration review — fire-359 (2026-11-05)

Current source inspection confirms that the recovered helpers remain independent.
`collectRolloutEvidence` supplies `checkpoint` with whole snapshots containing
`plan`, `complete:false`, `first`, `confirmation` and `errors`. `appendJournal`
accepts a plan followed by per-Worker intent/outcome events; it cannot directly
persist that checkpoint schema. Assigning the journal helper as a checkpoint
callback is not an integration and does not provide durable collector completion.

`deployWorker` in `scripts/deploy.ts` invokes Wrangler without a journal intent
boundary. `scripts/record-deploy.mjs` reads Git identity after the command and writes
a local receipt without collector or journal validation. Existing offline fault
tests therefore do not establish provider-call refusal in the production uploader.
The positive and ambiguous-intent uploader acceptance cases in the current map
remain open; this review changes no runtime behavior or integration contract.

Two matching metadata sweeps describe observations at their recorded times. They
do not establish an atomic estate snapshot, continued freshness, detection of
between-read ABA changes, authenticated remote evidence or immutable upload bytes.
Fresh focused assessor/collector/journal/crash fixtures pass 80/80. Exact local
fork identity passes at `240899ec`; dependencies, full wrapper build, remote
round trip, migration and runtime acceptance were not exercised in this review.

Loop improvement: identify callback payloads and production call sites before
crediting integration from independently passing helpers. Preserve dated historical
recovery statements while directing operators to the current per-layer map.


## Checkpoint rejection and reopened state — fire-360 (2026-11-06)

A checkpoint callback may write its partial JSON snapshot and then reject. The
collector adds its durability-unknown error only after that rejection; the stored
snapshot need not contain the error returned in memory. Do not infer collector
completion from full first/confirmation arrays or an empty stored errors array.
The persisted `complete:false` remains authoritative for this offline format.
A fresh invocation recollects the whole scope rather than resuming those arrays.

The real-file post-write rejection fixture demonstrates JSON visibility and this
returned-versus-reopened distinction. It does not choose a production adapter or
prove crash durability, atomic replacement, remote authentication or uploader
integration. Those acceptance gates remain open. Future adapter fault tests must
reopen the actual stored representation after rejection as well as after success.
