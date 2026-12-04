# fire-401 — official upstream `c09a7f9a..7b28386c`

Read-only source review of the declared official remote (`cloudflare/cloudflare-os`),
fetched with a bounded timeout into the pinned fork's object store. Six commits,
74 paths. No candidate checkout, install, build, workerd, provider or browser run.

## Commits

- `79084bb6` Google: discard a Doc edit / Chat action the gatekeeper no longer
  holds. `rejectAction` returns a no-op instead of throwing when the record is
  gone. Risk: an apply may have reached Google and lost its reply, so the
  overseer's "rejected" state does not prove "not written". In-flight guard
  still throws.
- `98a8ccec` Drive rename for read and write bindings. New `canRename`
  capability; `oneLineFileName` shared with creation; `name` requested only for
  the rename target. Rename is `fence: "none"` (not account-fenced); sharing and
  moves stay fenced. Rehearse: absent capability, shortcut targets, 256-unit
  and control-character rejection.
- `7b28386c` GitLab observers by visibility, features and guarded items.
  `confidential` on issues; `internal`/`confidential` on notes; `isReadable`
  maps 403/404 to false; test report via GraphQL paged suites; `includeRetried`
  removed. This narrows observer reads to project visibility and role.
- `f192c360` Account metadata refresh on app discovery. Coalesced per-account
  promise; admin config re-read after refresh; describe failures logged without
  bodies. Disabled gatekeepers filtered from the app list, not the singleton
  reconciliation list.
- `1da0761d` GPT-6.2 Sol suggested, GPT-6.1 Sol hidden. Catalog-only.
- `99289cc7` Focus chip no longer re-attaches to follow-up messages. Frontend.

## Boundaries

- Source review only. Candidate rehearsal, packaged-release manifest, full
  wrapper dry-run, deployment and protected acceptance remain open.
- ADR 0002 governs; no pin move, no production mutation.
