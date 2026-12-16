#!/usr/bin/env bash
# Replay reviewed product and associated test diffs in a temporary index.
set -euo pipefail
base=${1:-}
mode=${2:---cumulative}
if [[ "$mode" != --cumulative && "$mode" != --r4-only ]]; then
  echo "Unknown mode: $mode" >&2
  exit 2
fi
if [[ ! "$base" =~ ^[a-f0-9]{40}$ ]]; then
  echo 'Usage: bash scripts/desk22/g4-port-preflight.sh FULL_BASE_SHA [--cumulative|--r4-only]' >&2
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
  486cd61076e3bd0e7aa85e1577320904722106f4
  d3c3c1ff8fb79317a54f4fb252824c3aeacbb381
  9baaca56da0f5b0653371aab2fa4f22dbd368b03
  c752827a7da3de67c083722e6ae62d6185b7e401
  35031957b9a45c49ae04181667616b2e0d8a2215
  202aff349bd9c8c5a715753d30cd7e0860e18ec1
  2253e095e90fc2006d7fe0fa8ed4be242b8b985b
  48000bc98094d3cbab91ddb82f648693c0860237
  dbd48744b7873f47569789a150e4ec601640d554
  3c2ff2753d3b59de7784c4b39d32511fe0ead83f
  c63aa6545dfe8f63fe76f77d2215f2be75c49bad
  b2490b0d680805ae17dfd228242bf58d21df6096
)
r4=(
  7ac4c42aad340a97aaa39146f93d4b2baf349102
  67151d2894111ff76e7134698b4e2dd5dfec7cfb
)
if [[ "$mode" == --r4-only ]]; then
  commits=()
fi
commits+=("${r4[@]}")
exclude=(
  ':!.github/workflows' ':!reports' ':!electron-p0/e2e' ':!scripts/desk22/windows-*'
  ':!electron-p0/main/document-engine/windows-c3-cancel-harness.ts'
  ':!scripts/desk22/classify-c1-regression.mjs' ':!scripts/desk22/long-child-fixture.cjs'
)
for commit in "${commits[@]}"; do
  echo "Checking $commit"
  patch=$(git diff --binary "$commit^" "$commit" -- . "${exclude[@]}")
  if [[ -z "$patch" ]]; then
    echo 'No product or paired test diff in this checkpoint'
    continue
  fi
  if ! printf '%s\n' "$patch" | git apply --cached --3way; then
    # The reviewed dialog candidate only removed ignore rules. Restore the
    # public protective rules and add the engine staging exclusions.
    if [[ "$base" == d957ddee238a5220b242914b35379af85b8f7679 &&
          "$commit" == bc0ebc3faa229e5ece7d5d084579ccbae4eaa56a &&
          "$(git diff --cached --name-only --diff-filter=U)" == .gitignore &&
          "$(git rev-parse :2:.gitignore)" == c531db9c91edf276cb18c40309bbfc9966a0f5df ]]; then
      blob=$(git rev-parse :3:.gitignore)
      git update-index --cacheinfo "100644,$blob,.gitignore"
      echo 'Applied reviewed dialog-ux ignore resolution in temporary index'
    else
      git ls-files --unmerged
      exit 1
    fi
  fi
done
git diff --cached --name-status "$base"
if [[ "$base" == e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6 && "$mode" == --cumulative ||
      "$base" == a2c2c62143c2cb752a1f322fcb4edf233ac163f2 && "$mode" == --r4-only ]]; then
  echo 'Remaining R5 diffs outside excluded QA/report paths:'
  git diff --cached --exit-code --name-status 42e5a0c1e033a9ccc4daa4fd13dc3218f60042be -- . "${exclude[@]}"
fi
