# cloudflare-os/ — vendored via git subtree

`cloudflare-os/` is Megabyte OS (Cloudflare OS) vendored into this monorepo with `git subtree`.
It was a git **submodule** until 2026-12-23, when it was consolidated so **megabyte.space is the
single source of truth**. Full history is preserved in this repo; the standalone
`heymegabyte/cloudflare-os` repo is **retired** and slated for deletion (a full mirror backup is
archived locally at `/Users/Apple/Documents/.repo-backups-2026-12-23/`).

## Updating the vendored tree

**The fork `heymegabyte/cloudflare-os` is RETIRED and slated for deletion — do NOT pull from it.**
Its remote has no `megabyte-os` branch anymore (only `main` + dependabot branches; verified
2026-12-29), and the fork itself is being deleted. The megabyte patches now live HERE, in this
repo's `cloudflare-os/` subtree, which IS the source of truth for the patched OS.

### Pull upstream Cloudflare changes (official upstream — still actively maintained)
    git subtree pull --prefix=cloudflare-os https://github.com/cloudflare/cloudflare-os.git main
Resolve conflicts in favour of the megabyte patches already vendored in this repo.

### Core-git fallback if the `git subtree` porcelain is unavailable
    git fetch https://github.com/cloudflare/cloudflare-os.git main && git merge -X subtree=cloudflare-os FETCH_HEAD
