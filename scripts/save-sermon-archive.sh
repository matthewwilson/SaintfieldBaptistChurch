#!/usr/bin/env bash
set -euo pipefail

archive_dir=$(mktemp -d)
trap 'git worktree remove --force "$archive_dir" 2>/dev/null || true; rm -rf "$archive_dir"' EXIT
if git rev-parse --verify --quiet refs/remotes/origin/sermon-archive > /dev/null; then
  git worktree add --detach "$archive_dir" refs/remotes/origin/sermon-archive
else
  git worktree add --detach "$archive_dir" HEAD
fi

rsync -ac --delete --exclude '/scripture/' public/sermon-data/ "$archive_dir/public/sermon-data/"
git -C "$archive_dir" add public/sermon-data
if ! git -C "$archive_dir" diff --cached --quiet; then
  git -C "$archive_dir" -c user.name='github-actions[bot]' \
    -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit -m 'Update sermon archive'
fi
git -C "$archive_dir" push origin HEAD:refs/heads/sermon-archive
