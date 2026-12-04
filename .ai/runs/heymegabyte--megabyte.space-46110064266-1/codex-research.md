# Fire 398 — Check the published fork's build and release paths

The assigned starter snapshot `afa4861d` matched fetched `origin/main`. It
contains `646009d6` and the wrapper recovery `6c4519f0`. GitHub Actions
recorded failures for runs 45945747116, 45912588310, 45844254356 and
45758093849. Their retained commits, worktree diffs and receipts were checked
against the published recovery. The declared
fork bootstrapped at the exact gitlink `c3973908df0a7e6f0533497fcfa61f885e47f67a`
and the fork branch advertised that same tip. Official Cloudflare OS main still
advertised `062d82c4d38dbce1382045adb77064ec84bf085a`, the candidate reviewed
in fire 397.

## Packaged release

From the pinned fork, `node --test scripts/release/manifest-lib.test.ts` exited
1 with 5 passes and 10 failures. Manifest-dependent cases stop at the strict
top-level configuration check because `packages/router/wrangler.jsonc` adds
`flagship` for the `FLAGS` binding. The short-name collision assertion also
hits this earlier check. The test uses fixture bundles and real Worker configs,
and the packaged release builder calls the same generator with real bundles.

The starter's standalone deployment path clones the Router base config and
preserves the binding. A parsed comparison during the wrapper run confirmed
that the generated `flagship` array exactly equals the pinned base array.
Keep both paths explicit in the fork repair. Before
regenerating the golden fixture, choose and verify how a customer account gets
its own Flagship app or how its Router degrades without the binding. Verify the
deploy-side renderer and the Router's default behavior as part of that choice.
The current Router source returns `native_os_only: false` when `FLAGS` is
absent. The fixture suite does not execute that endpoint.
A change to the key allowlist alone supplies no account-specific binding
semantics. This result applies to the legacy fork pin and leaves the official
candidate's release acceptance open.
