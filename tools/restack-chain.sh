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
# The only expected conflict is .gitignore. It is merged as a UNION of the parent's
# file and the replayed commit's file, so no ignore rule is ever dropped. Picking
# one side is wrong in both directions: --theirs is the replayed commit and loses
# rules the parent added later, --ours is the parent and loses rules the commit
# introduced. That bug shipped once and is what this function now guards.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
git fetch -q origin || exit 1

merge_gitignore() { # worktree
	local wt=$1 parent replayed
	git -C "$wt" show :2:.gitignore > /tmp/gi-parent 2>/dev/null || : > /tmp/gi-parent
	git -C "$wt" show :3:.gitignore > /tmp/gi-replayed 2>/dev/null || : > /tmp/gi-replayed
	cp /tmp/gi-parent "$wt/.gitignore"
	while IFS= read -r rule; do
		[ -n "$rule" ] || continue
		grep -qxF "$rule" "$wt/.gitignore" || printf '%s\n' "$rule" >> "$wt/.gitignore"
	done < <(grep -vE '^[#[:space:]]*$' /tmp/gi-replayed | sort -u)
	git -C "$wt" add .gitignore
}

replay() { # branch  fork  tip  new-parent  -> stdout: new head
	local br=$1 fork=$2 tip=$3 parent=$4 wt=/tmp/restack-$1 own new
	git worktree remove --force "$wt" >/dev/null 2>&1
	git worktree add -q --detach "$wt" "$parent" >/dev/null 2>&1 || { echo "BADPARENT" >&2; return 1; }
	own=$(git -C "$wt" rev-list --reverse "$fork..$tip")
	[ -n "$own" ] || { echo "EMPTY RANGE $fork..$tip" >&2; return 1; }
	if ! git -C "$wt" cherry-pick -x $own >/tmp/restack-$br.log 2>&1; then
		local unresolved
		unresolved=$(git -C "$wt" status --short | grep -E '^(UU|AA|DU|UD)' | grep -v '\.gitignore$' || true)
		if [ -n "$unresolved" ]; then
			echo "CONFLICT (non-gitignore):" >&2
			printf '%s\n' "$unresolved" | sed 's/^/    /' >&2
			git -C "$wt" cherry-pick --abort >/dev/null 2>&1
			return 1
		fi
		merge_gitignore "$wt"
		GIT_EDITOR=true git -C "$wt" cherry-pick --continue >>/tmp/restack-$br.log 2>&1 || {
			echo "CONFLICT on resume" >&2
			git -C "$wt" status --short | sed 's/^/    /' >&2
			return 1; }
	fi
	new=$(git -C "$wt" rev-parse HEAD)
	printf '%-16s -> %s  (%d commits)\n' "$br" "${new:0:12}" "$(echo $own | wc -w | tr -d ' ')" >&2
	echo "$new"
}

N3=$(git rev-parse origin/atf-3-loop)
N4=$(replay atf-4-teach 47f87966ca26 4fbd133dc847 "$N3") || exit 1
N5=$(replay atf-5-save 4fbd133dc847 9d0dad787884 "$N4") || exit 1
N6=$(replay atf-6-a11y 9d0dad787884 2de0b6ee23a6 "$N5") || exit 1
N7=$(replay atf-7-publish c3afa30becfc 749e4ffdcc79 "$N6") || exit 1

echo >&2
echo "heads: $N4 $N5 $N6 $N7" >&2
echo "each head's .gitignore must contain decision-log/media/ and media/*.mp4:" >&2
for n in $N4 $N5 $N6 $N7; do
	printf "  %s media=%s receipts=%s demo=%s\n" "$(git rev-parse --short $n)" \
		$(git cat-file -p $n:.gitignore | grep -c 'decision-log/media/') \
		$(git cat-file -p $n:.gitignore | grep -c 'decision-log/receipts/') \
		$(git cat-file -p $n:.gitignore | grep -c 'media/\*\.mp4') >&2
done
