#!/bin/sh
# A worktree for one job under .claude/worktrees/, with its own copy of node_modules:
# a symlinked one fails the story tests ("Failed to fetch dynamically imported module").
set -eu
branch=${1:?usage: scripts/new-worktree.sh <branch> [start point, default origin/master]}
root=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
dir=$root/.claude/worktrees/$branch
git -C "$root" fetch -q origin
git -C "$root" worktree add -q -b "$branch" "$dir" "${2:-origin/master}"
# -c clones on APFS: seconds and no extra disk.
cp -c -R "$root/node_modules" "$dir/node_modules"
echo "$dir"
