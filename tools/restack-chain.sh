#!/usr/bin/env bash
# Rebuild the whole PR chain from ATF-4 upward, replaying each PR's own commits
# onto its parent's current tip.
#
# A PR's own commits are `git rev-list <fork>..<tip>`, where fork is the parent
# head that branch was last replayed onto. Values come from decision-log/program.tsv.
# Cherry-picking that range, rather than `rebase --onto <new> <merge-base> <tip>`,
# matters: after earlier replays the merge-base can fall at the root of the whole
# stack, which would drag every ancestor PR's commits into this PR.
#
# .gitignore conflicts resolve toward the newer parent, which carries the superset.
# The script prints the new heads and pushes nothing.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
git fetch -q origin || exit 1

replay() { # branch  fork  tip  new-parent
	local br=$1 fork=$2 tip=$3 parent=$4 wt=/tmp/restack-$1 own new
	git worktree remove --force "$wt" >/dev/null 2>&1
	git worktree add -q --detach "$wt" "$parent" >/dev/null 2>&1 || { echo "$br: bad parent"; return 1; }
	own=$(git -C "$wt" rev-list --reverse "$fork..$tip")
	if ! git -C "$wt" cherry-pick -x $own >/tmp/restack-$br.log 2>&1; then
		local unresolved
		unresolved=$(git -C "$wt" status --short | grep -E '^(UU|AA|DU|UD)' | grep -v ".gitignore" || true)
		if [ -n "$unresolved" ]; then
			echo "CONFLICT (non-gitignore):" >&2
			echo "$unresolved" | sed 's/^/    /' >&2
			git -C "$wt" cherry-pick --abort >/dev/null 2>&1
			return 1
		fi
		git -C "$wt" checkout --theirs .gitignore >/dev/null 2>&1
		git -C "$wt" add .gitignore
		GIT_EDITOR=true git -C "$wt" cherry-pick --continue >>/tmp/restack-$br.log 2>&1 || {
			echo "CONFLICT on resume" >&2
			git -C "$wt" status --short | sed 's/^/    /' >&2
			return 1; }
	fi
	new=$(git -C "$wt" rev-parse HEAD)
	printf "%-16s -> %s  (%d commits replayed)\n" "$br" "${new:0:12}" "$(echo $own | wc -w | tr -d ' ')" >&2
	echo "$new"
}

N3=$(git rev-parse origin/atf-3-loop)
N4=$(replay atf-4-teach 47f87966ca26 4fbd133dc847 "$N3") || exit 1
N5=$(replay atf-5-save 4fbd133dc847 9d0dad787884 "$N4") || exit 1
N6=$(replay atf-6-a11y 9d0dad787884 2de0b6ee23a6 "$N5") || exit 1
N7=$(replay atf-7-publish c3afa30becfc 749e4ffdcc79 "$N6") || exit 1

echo
echo "tree deltas against the current remote tips (expect only .gitignore and parent-side files):"
for pair in "atf-4-teach $N4" "atf-5-save $N5" "atf-6-a11y $N6" "atf-7-publish $N7"; do
	set -- $pair
	printf "  %-16s " "$1"
	git diff --stat "origin/$1" "$2" | tail -1
done
