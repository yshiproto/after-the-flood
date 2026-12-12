#!/usr/bin/env bash
# Copy verifier receipts out of the throwaway /tmp swarm dirs into decision-log/receipts/.
# Skips the checkouts (wt-*), browser downloads, and raw video, which are regenerable.
set -euo pipefail
dest="$(cd "$(dirname "$0")/.." && pwd)/decision-log/receipts"
mkdir -p "$dest"
count=0
for d in /tmp/swarm-atf-* /tmp/swarm-atf[0-9]*; do
  [ -d "$d" ] || continue
  pr=$(basename "$d" | sed 's/^swarm-//')
  mkdir -p "$dest/$pr"
  rsync -a --delete \
    --exclude='wt-*/' --exclude='*-trunk/' --exclude='node_modules/' \
    --exclude='*.webm' --exclude='chrome-*' --exclude='playwright-report/' \
    "$d/" "$dest/$pr/"
  count=$((count + 1))
done
echo "synced $count swarm director$([ "$count" = 1 ] && echo y || echo ies) to $dest"
du -sh "$dest"
