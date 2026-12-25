#!/bin/bash
# Usage: scripts/get-e2e-screenshots.sh <run-id> [out-dir]
# Rebuilds the screenshot sheets that CI printed to a Playwright run's log.
set -euo pipefail
run_id=$1
out=${2:-e2e-screenshots}
mkdir -p "$out"
log=$(mktemp)
trap 'rm -f "$log"' EXIT
gh run view "$run_id" --log >"$log"
for group in $(grep -aoE 'E2E-SHEET [0-9]+ ' "$log" | awk '{print $2}' | sort -un); do
    grep -aoE "E2E-SHEET $group [A-Za-z0-9+/=]+" "$log" | awk '{print $3}' |
        tr -d '\r\n' | base64 -d >"$out/sheet-$group.jpg"
    echo "$out/sheet-$group.jpg"
done
grep -aoE 'Sheet [0-9]+: .*' "$log" || true
