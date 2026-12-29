# cloudflare-os/ — vendored via git subtree

`cloudflare-os/` is Megabyte OS (Cloudflare OS) vendored into this monorepo with `git subtree`.
It was a git **submodule** until 2026-12-23, when it was consolidated so **megabyte.space is the
single source of truth**. Full history is preserved in this repo; the standalone
`heymegabyte/cloudflare-os` repo is **retired** and slated for deletion (a full mirror backup is
archived locally at `/Users/Apple/Documents/.repo-backups-2026-12-23/`).

## Update from the fork (carries the megabyte-os patches)
    git subtree pull --prefix=cloudflare-os https://github.com/heymegabyte/cloudflare-os.git megabyte-os

## Pull upstream Cloudflare changes (still actively maintained; resolve conflicts vs megabyte patches)
    git subtree pull --prefix=cloudflare-os https://github.com/cloudflare/cloudflare-os.git main

## Core-git fallback if the `git subtree` porcelain is unavailable
    git fetch <url> <ref> && git merge -X subtree=cloudflare-os FETCH_HEAD
