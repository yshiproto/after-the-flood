#!/usr/bin/env bash
# Run the Playwright suite only when the machine is quiet enough for its timings to mean something.
# Usage: tools/quiet-e2e.sh [playwright args...]   (default: the whole suite)
# Records the load average before and after, and writes an NDJSON report so the slowest
# test and its margin can be read from it afterwards.
set -euo pipefail
max_load="${MAX_LOAD:-8}"
wait_limit="${WAIT_LIMIT:-1800}"
load() { sysctl -n vm.loadavg | awk '{print $2}'; }

waited=0
while [ "$(awk -v a="$(load)" -v b="$max_load" 'BEGIN{print (a<=b)?1:0}')" != 1 ]; do
	[ "$waited" -ge "$wait_limit" ] && { echo "load still $(load) after ${waited}s, refusing to run" >&2; exit 3; }
	sleep 15
	waited=$((waited + 15))
done

report="$(pwd)/e2e-$(date +%Y%m%d-%H%M%S).ndjson"
echo "load at start: $(load) (waited ${waited}s), report: $report"
set +e
PW_JSON_OUTPUT_FILE="$report" npx playwright test --reporter=list,json "${@}"
status=$?
set -e
echo "load at end: $(load), exit: $status"
[ -f "$report" ] || exit "$status"

node - "$report" <<'EOF'
const fs = require("node:fs");
const lines = fs.readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean).map(JSON.parse);
const runs = lines.filter((l) => l.type === "test_end" && l.result?.status !== "skipped");
const cap = (r) => r.annotations?.find((a) => a.type === "timeout")?.description;
const rows = runs.map((r) => ({
	title: r.titlePath.join(" > "),
	project: r.projectName ?? r.location?.projectName ?? "?",
	dur: r.result.duration,
	status: r.result.status,
}));
rows.sort((a, b) => b.dur - a.dur);
console.log(`ran ${rows.length} tests, ${rows.filter((r) => r.status !== "passed").length} not passed`);
for (const r of rows.slice(0, 6)) console.log(`${(r.dur / 1000).toFixed(1)}s  ${r.project}  ${r.status}  ${r.title}`);
EOF
exit "$status"
