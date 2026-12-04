# Fire 400 — Legacy release recovery and official Drive export review

Fetched main at `afa4861d`. The wrapper recovery `6c4519f0` is already
published. The release review `d633b351` from failed Actions run 46152852282
was absent from main and was recovered as `09e11b48`. Its two pending
tracked edits described the independent package gate and the install-order
failure. The earlier failed run 46110064266 had already contributed its
release notes to `d633b351`.

The declared fork served the committed `c3973908` gitlink. A fresh Node
manifest fixture run with lockfile-verified `jsonc-parser@3.3.1` passed 5 of
15 tests. The remaining 10 fail at the Router's unsupported `flagship` key.
The retained wrapper retries separately reached a Vitest flag mismatch
(starter installed last) and Workshop frontend type errors (fork installed
last). This fire did not rerun the complete wrapper.

## Official Cloudflare OS

Exact Git fetch and comparison of `062d82c4..c09a7f9a` found one commit,
Google Gatekeeper #1301, across 10 paths in that package. The increment adds
streamed Docs, Sheets and Slides exports, changes binary reads to require
explicit `canDownload: true`, and shares the idle-timeout stream wrapper
between exports and ranged reads.

The supplied tests cover binding scope, folder movement during a read,
authorization before releasing bytes or reporting the provider's size refusal,
and an edit queued while folder metadata is being rechecked. The test for
export during an approval exercises a pending approval without staging a
same-file in-flight provider write. Rehearse that schedule separately. The
export rejects waiting same-file edits on writable bindings and reads the
provider's saved content. Verify what revision the returned
`modifiedTime` describes when the same file changes around stream creation.

Check delayed headers, stalled body, downstream cancellation, and byte-range
regressions separately. Rehearse omitted `canDownload` on existing binary
reads and a live export on each of the three Workspace types. Source review
and fixture inspection leave runtime, provider and deployment acceptance open.
