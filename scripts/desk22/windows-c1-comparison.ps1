param([Parameter(Mandatory=$true)][string]$EvidenceDirectory,[Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}$')][string]$CandidateSha,[switch]$ApplyR4Controller)
$ErrorActionPreference='Stop';$Repo=(git rev-parse --show-toplevel).Trim();$Evidence=[IO.Path]::GetFullPath($EvidenceDirectory);New-Item -ItemType Directory -Force $Evidence|Out-Null
function Invoke-Source([string]$Label,[string]$Sha){
 $Path=Join-Path $env:RUNNER_TEMP "desk22-c1-$Label";$Log=Join-Path $Evidence "$Label.log";$Json=Join-Path $Evidence "$Label.vitest.json";$Update=Join-Path $env:RUNNER_TEMP "desk22-c1-update-$Label";New-Item -ItemType Directory -Force $Update|Out-Null
 git -C $Repo worktree add --detach $Path $Sha|Out-File -Append $Log
 try{Push-Location $Path;$env:UPDATE_QA_TEMP=$Update;$test=-1
  if($ApplyR4Controller -and $Label -eq 'candidate'){
   $controller='electron-p0/main/desktop-surface-controller.ts'
   $baseBlob='e01254529e0c3353ac3167f1aee78ff579e8b968'
   $candidateBlob=git -C $Repo rev-parse "7ac4c42aad340a97aaa39146f93d4b2baf349102:$controller"
   if($LASTEXITCODE -ne 0 -or (git rev-parse "HEAD:$controller") -ne $baseBlob -or (git hash-object (Join-Path $Repo $controller)) -ne $candidateBlob){throw 'Controller overlay source mismatch'}
   Copy-Item (Join-Path $Repo $controller) $controller -Force
   $candidateBlob | Set-Content -Encoding utf8 (Join-Path $Evidence 'controller-overlay.txt')
  }
  npm ci --no-audit --no-fund *>>$Log;if($LASTEXITCODE -ne 0){throw "$Label npm ci failed"}
  node scripts/electron-p0/prepare-tests.mjs *>>$Log;$prepare=$LASTEXITCODE
  if($prepare -eq 0){$Generated=Join-Path $Path '.vitest/json/output.json';npx vitest run electron-p0/tests src/dashboard src/dock --no-file-parallelism --maxWorkers=1 --reporter=json *>>$Log;$test=$LASTEXITCODE;if(-not(Test-Path $Generated)){throw "$Label Vitest JSON missing"};Copy-Item $Generated $Json}
  else{@{numTotalTests=0;numPassedTests=0;numFailedTests=1;numPendingTests=0;testResults=@(@{name='prepare-tests';assertionResults=@(@{fullName='prepare-tests';status='failed';failureMessages=@("exit $prepare")})})}|ConvertTo-Json -Depth 8|Set-Content -Encoding utf8 $Json}
  @{label=$Label;sha=(git rev-parse HEAD).Trim();prepareExit=$prepare;testExit=$test;node=(node --version);electron=(node -p "require('./node_modules/electron/package.json').version")}|ConvertTo-Json|Set-Content -Encoding utf8 (Join-Path $Evidence "$Label.versions.json")
 }finally{Pop-Location;git -C $Repo worktree remove --force $Path;Remove-Item $Update -Recurse -Force -ErrorAction SilentlyContinue}
}
Invoke-Source 'baseline' 'e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6';Invoke-Source 'candidate' $CandidateSha
node scripts/desk22/classify-c1-regression.mjs (Join-Path $Evidence 'baseline.vitest.json') (Join-Path $Evidence 'candidate.vitest.json') (Join-Path $Evidence 'REGRESSION-DIFF.json') $CandidateSha
if($LASTEXITCODE -ne 0){throw 'C1 introduced a regression'}
