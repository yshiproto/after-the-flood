#!/usr/bin/env bash
# Copy verifier receipts out of the throwaway /tmp dirs into decision-log/receipts/.
# Skips checkouts (wt-*), node_modules, browser downloads, and raw video.
# Merge, never delete: lanes also write straight into the receipts folder, and an
# earlier `rsync --delete` here destroyed exactly those files.
#
# /tmp naming has drifted across the run: swarm-atf-N, swarm-N, swarm-atfN,
# swarm-prN, plus owner logs in /tmp/atf* . Everything is mapped to atf-<N> when
# the PR is unambiguous; ambiguous dirs land in misc/.
set -euo pipefail
dest="$(cd "$(dirname "$0")/.." && pwd)/decision-log/receipts"
mkdir -p "$dest"

copy() { # src-dir  dest-subpath
  local src=$1 sub=$2
  [ -d "$src" ] || return 0
  mkdir -p "$dest/$sub"
  rsync -a \
    --exclude='wt-*/' --exclude='*-trunk/' --exclude='node_modules/' \
    --exclude='*.webm' --exclude='chrome-*' --exclude='test-results*/' \
    --exclude='playwright-report/' --exclude='trace.zip' \
    "$src/" "$dest/$sub/"
}

for d in /tmp/swarm-*; do
  [ -d "$d" ] || continue
  name=$(basename "$d")
  case "$name" in
    swarm-atf-[0-9]*) copy "$d" "atf-${name#swarm-atf-}" ;;
    swarm-atf[0-9]*)  copy "$d" "atf-${name#swarm-atf}" ;;
    swarm-[0-9]*)     copy "$d" "atf-${name#swarm-}" ;;
    swarm-pr[0-9]*)   copy "$d" "atf-${name#swarm-pr}" ;;
    *)                copy "$d" "misc/$name" ;;
  esac
done

for d in /tmp/atf[0-9]-* /tmp/atf-[0-9]-*; do
  [ -d "$d" ] || continue
  name=$(basename "$d")
  n=$(printf '%s' "$name" | sed -E 's/^atf-?([0-9]).*/\1/')
  copy "$d" "atf-$n/owner-$name"
done

for f in /tmp/atf*[0-9]*.log /tmp/atf*[0-9]*.json /tmp/atf*[0-9]*.txt; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  n=$(printf '%s' "$name" | sed -E 's/^atf-?([0-9]).*/\1/')
  [ -n "$n" ] || continue
  mkdir -p "$dest/atf-$n/owner-logs"
  cp -n "$f" "$dest/atf-$n/owner-logs/"
done

echo "receipts synced to $dest"
du -sh "$dest"
