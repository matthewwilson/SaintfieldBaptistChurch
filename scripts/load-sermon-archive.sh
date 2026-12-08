#!/usr/bin/env bash
set -euo pipefail

# The archive branch is updated by the refresh workflow, independently of master.
set +e
git ls-remote --exit-code --heads origin refs/heads/sermon-archive > /dev/null
status=$?
set -e
if [ "$status" -eq 2 ]; then
  echo 'No separate sermon archive yet; using the copy on master.'
  exit 0
fi
if [ "$status" -ne 0 ]; then
  echo 'Could not check the sermon archive branch.' >&2
  exit "$status"
fi

git fetch origin +refs/heads/sermon-archive:refs/remotes/origin/sermon-archive
archive_dir=$(mktemp -d)
trap 'rm -rf "$archive_dir"' EXIT
git archive origin/sermon-archive public/sermon-data | tar -x -C "$archive_dir"
rsync -ac --delete --exclude '/scripture/' "$archive_dir/public/sermon-data/" public/sermon-data/
