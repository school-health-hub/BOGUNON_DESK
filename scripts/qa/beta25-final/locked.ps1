$ErrorActionPreference='Stop'
(Get-Content -Raw scripts/qa/beta25-final/update.mjs).Replace("if(mode==='missing'){","if(mode==='missing'||mode==='locked'){").Replace('handoff=true;',@'
    writeFileSync(join(tmp,'armed.lock'),'1');
    for(let i=0;i<300&&!existsSync(join(tmp,'held.lock'));i++)await new Promise(resolve=>setTimeout(resolve,100));
    assert(existsSync(join(tmp,'held.lock')));
    handoff=true;
'@) | Set-Content scripts/qa/beta25-final/locked.mjs
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted') {throw 'isolation'}
$exe=@(Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'BOGUNON DESK.exe')
if ($exe.Count -ne 1) {throw 'expected beta.24'}
$target=$exe[0].FullName
$profileDir="$env:APPDATA/BOGUNON-DESK-ELECTRON-P0"
$result="$profileDir/update-downloads/last-install-result.txt"
$root="$env:RUNNER_TEMP/engine-rc"
$pkg="$root/BOGUNON-DESK-Setup-2.0.0-beta.25-x64.exe"
if ((Get-FileHash $pkg).Hash -ne '3de50d1c6c81e766b6deb4dd00947627759d97928738e91e2a9094de732aec17') {throw 'unexpected payload'}
$proc=Start-Process node -ArgumentList @('scripts/qa/beta25-final/locked.mjs', ('"'+$target+'"'),'locked') -NoNewWindow -PassThru
while (!(Test-Path "$root/armed.lock")) {
  if ($proc.HasExited) { Get-Content "$result.diagnostics.txt" -ErrorAction SilentlyContinue; throw 'helper not armed' }
  Start-Sleep -Milliseconds 150
}
$stream=[IO.File]::Open($target,'Open','Read','Read')
try {
  Set-Content "$root/held.lock" '1'
  $proc.WaitForExit()
  if ($proc.ExitCode) {throw 'locked case setup'}
  $interrupted=$false
  for ($i=0;$i -lt 360;$i++) {
    Start-Sleep 1
    $state=Get-Content $result -Raw -ErrorAction SilentlyContinue
    $detail=Get-Content "$result.diagnostics.txt" -Raw -ErrorAction SilentlyContinue
    if (!$interrupted -and $detail -match 'installerElapsedSeconds=(\d+)' -and [int]$Matches[1] -ge 10 -and $detail -match 'installerPid=(\d+)') {
      $owned=Get-Process -Id ([int]$Matches[1]) -ErrorAction Stop
      if (!$owned.Path.StartsWith("$profileDir\update-downloads\",[StringComparison]::OrdinalIgnoreCase) -or (Get-FileHash $owned.Path).Hash -ne (Get-FileHash $pkg).Hash) {throw 'not the isolated installer'}
      taskkill.exe /F /T /PID $owned.Id
      if ($LASTEXITCODE) {throw 'interruption failed'}
      $interrupted=$true
      Write-Host 'PASS interrupted hash-verified isolated NSIS process tree'
    }
    if ($detail -match 'installerExited=True\' -and $detail -match 'restart=skipped-unverified-installation') {break}
  }
  Write-Host "Locked outcome $state"
  Write-Host $detail
  if ($state -notin @('installer-exit-failed','version-verification-failed') -or $detail -notmatch 'installerExited=True' -or $detail -notmatch 'restart=skipped-unverified-installation') {throw 'expected installer failure not observed'}
  if ((Get-Content "$profileDir/check.md" -Raw) -ne '합성 문서 보존 검수') {throw 'lost synthetic document'}
  Write-Host "PASS NSIS failure detected with locked target, no restart on unverified version"
} finally { $stream.Dispose() }
# Recovery is an explicit reinstall, not an automatic rollback.
if ((Start-Process $pkg -ArgumentList '/S' -Wait -PassThru).ExitCode) {throw 'recovery install'}
$installed=@(Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'BOGUNON DESK.exe')
if ($installed.Count -ne 1) {throw 'recovered target'}
node scripts/qa/beta25-final/locked.mjs $installed[0].FullName after
if ($LASTEXITCODE) {throw 'recovered data'}
Write-Host 'PASS explicit recovery installation after releasing file lock'
