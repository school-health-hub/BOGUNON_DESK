param([Parameter(Mandatory=$true)][string]$EvidenceDirectory,[Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}$')][string]$CandidateSha)
$ErrorActionPreference='Stop';$Repo=(git rev-parse --show-toplevel).Trim();$Evidence=[IO.Path]::GetFullPath($EvidenceDirectory);New-Item -ItemType Directory -Force $Evidence | Out-Null
$summaries=@()
function Invoke-Source([string]$Label,[string]$Sha){
  $Path=Join-Path $env:RUNNER_TEMP "desk22-$Label";$Log=Join-Path $Evidence "$Label.log";$Json=Join-Path $Evidence "$Label.vitest.json";$Update=Join-Path $env:RUNNER_TEMP "desk22-update-$Label";New-Item -ItemType Directory -Force $Update | Out-Null
  git -C $Repo worktree add --detach $Path $Sha | Out-File -Append $Log
  try { Push-Location $Path;$env:UPDATE_QA_TEMP=$Update
    npm ci --no-audit --no-fund *>> $Log;if($LASTEXITCODE -ne 0){throw "$Label npm ci failed"}
    $versions=@{label=$Label;sha=(git rev-parse HEAD).Trim();node=(node --version);npm=(npm --version);rust=(rustc --version);cargo=(cargo --version);electron=(node -p "require('./node_modules/electron/package.json').version")};$versions|ConvertTo-Json|Set-Content -Encoding utf8 (Join-Path $Evidence "$Label.versions.json")
    node scripts/electron-p0/prepare-tests.mjs *>> $Log;$prepare=$LASTEXITCODE
    if($prepare -eq 0){
      $Generated=Join-Path $Path '.vitest/json/output.json';npx vitest run electron-p0/tests src/dashboard src/dock --no-file-parallelism --maxWorkers=1 --reporter=json *>> $Log;$test=$LASTEXITCODE
      if(-not(Test-Path $Generated)){throw "$Label Vitest JSON report missing"};Copy-Item -LiteralPath $Generated -Destination $Json
    }else{$test=-1;@{numTotalTests=0;numPassedTests=0;numFailedTests=0;numPendingTests=0;testResults=@(@{name='prepare-tests';status='failed';message="$Label prepare-tests exit $prepare"})}|ConvertTo-Json -Depth 6|Set-Content -Encoding utf8 $Json;Get-Content $Log -Tail 120|Write-Host}
    $script:summaries+=@{label=$Label;sha=$Sha;prepareExit=$prepare;testExit=$test;json=(Test-Path $Json)}
  } finally {Pop-Location;git -C $Repo worktree remove --force $Path;Remove-Item -LiteralPath $Update -Recurse -Force -ErrorAction SilentlyContinue}
}
Invoke-Source 'baseline' 'e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6';Invoke-Source 'b2' $CandidateSha
$summaries|ConvertTo-Json -Depth 5|Set-Content -Encoding utf8 (Join-Path $Evidence 'comparison-execution.json')
if(-not(Test-Path (Join-Path $Evidence 'baseline.vitest.json')) -or -not(Test-Path (Join-Path $Evidence 'b2.vitest.json'))){throw 'comparison JSON missing'}
node scripts/desk22/classify-regression.mjs (Join-Path $Evidence 'baseline.vitest.json') (Join-Path $Evidence 'b2.vitest.json') (Join-Path $Evidence 'REGRESSION-DIFF.raw.json') $CandidateSha | Tee-Object (Join-Path $Evidence 'comparison-summary.json')
