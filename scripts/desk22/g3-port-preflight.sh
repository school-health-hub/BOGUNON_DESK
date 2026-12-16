#!/usr/bin/env bash
# Replay reviewed product and associated test diffs in a temporary index.
set -euo pipefail
base=${1:-}
if [[ ! "$base" =~ ^[a-f0-9]{40}$ ]]; then
  echo 'Usage: bash scripts/desk22/g3-port-preflight.sh FULL_BASE_SHA' >&2
  exit 2
fi
test "$(git rev-parse --verify "$base^{commit}")" = "$base"
scratch=$(mktemp -d)
trap 'unlink "$scratch/index" 2>/dev/null || true; rmdir "$scratch"' EXIT
export GIT_INDEX_FILE="$scratch/index"
git read-tree "$base"
commits=(
  bc0ebc3faa229e5ece7d5d084579ccbae4eaa56a
  d07b123b02d2248ca6586160b1cb293969426bfb
  66c685086f74a0587381ed43c60a66ca835d6006
  2e063dfdc70c884b81b1e626b31cccf4278f9e4f
  d3c3c1ff8fb79317a54f4fb252824c3aeacbb381
  9baaca56da0f5b0653371aab2fa4f22dbd368b03
  c752827a7da3de67c083722e6ae62d6185b7e401
  35031957b9a45c49ae04181667616b2e0d8a2215
  2253e095e90fc2006d7fe0fa8ed4be242b8b985b
  48000bc98094d3cbab91ddb82f648693c0860237
  3c2ff2753d3b59de7784c4b39d32511fe0ead83f
  c63aa6545dfe8f63fe76f77d2215f2be75c49bad
)
for commit in "${commits[@]}"; do
  echo "Checking $commit"
  patch=$(git diff --binary "$commit^" "$commit" -- . ':!.github/workflows' ':!reports' ':!electron-p0/e2e' ':!scripts/desk22/windows-*')
  if [[ -z "$patch" ]]; then
    echo 'No product or paired test diff in this checkpoint'
    continue
  fi
  if ! printf '%s\n' "$patch" | git apply --cached --3way; then
    git ls-files --unmerged
    exit 1
  fi
done
git diff --cached --name-status "$base"
