param([ValidateSet('manual','automatic')][string]$mode)
$ErrorActionPreference='Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted') {throw 'isolated runner only'}
$exe=@(Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'BOGUNON DESK.exe')
if ($exe.Count -ne 1) {throw 'expected isolated installation'}
$target=$exe[0].FullName
$cache="$env:APPDATA/BOGUNON-DESK-ELECTRON-P0/update-downloads"
$result="$cache/last-install-result.txt"
$pkg="$env:RUNNER_TEMP/engine-rc/BOGUNON-DESK-Setup-2.0.0-beta.27-x64.exe"
function Test-Stage($stage){
  node scripts/qa/beta27/update.mjs $target $stage
  if ($LASTEXITCODE) {throw "stage $stage"}
}
if ($mode -eq 'manual'){
  Test-Stage seed
  New-Item -Force -Type Directory $cache | Out-Null
  Set-Content $result 'installed:2.0.0-beta.26' -NoNewline
  if ((Start-Process $pkg -ArgumentList '/S' -Wait -PassThru).ExitCode) { throw 'manual NSIS upgrade' }
  Write-Host 'PASS standalone installer over official beta.26'
} else {
  Test-Stage success
  for ($i=0;$i -lt 480;$i++){
    Start-Sleep 1
    $state=Get-Content $result -Raw -ErrorAction SilentlyContinue
    $detail=Get-Content "$result.diagnostics.txt" -Raw -ErrorAction SilentlyContinue
    $restarted=@(Get-Process 'BOGUNON DESK' -ErrorAction SilentlyContinue|Where-Object Path -EQ $target)
    if($state -eq 'installed:2.0.0-beta.27' -and $detail -match 'restart=started' -and $restarted.Count){break}
    if ((Get-Content $result -Raw -ErrorAction SilentlyContinue) -match 'failed|timeout|rejected'){throw 'installer failed'}
  }
  if($i -ge 480){throw "update timeout $state $detail"}
  Start-Sleep 9
  if(Get-Process 'bogunon-update-helper' -ErrorAction SilentlyContinue){throw 'stuck progress window'}
  if(!(Test-Path "$result.resolved")){throw 'missing receipt acknowledgement'}
  if(!(Get-Process 'BOGUNON DESK' -ErrorAction SilentlyContinue|Where-Object Path -EQ $target)){throw 'restart not stable'}
  Write-Host 'PASS signed automatic upgrade, restart, receipt acknowledged and native helper exited'
  Get-Process 'BOGUNON DESK' -ErrorAction SilentlyContinue|Where-Object Path -EQ $target|Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 3
}
if ((Get-Item $target).VersionInfo.FileVersion -ne '2.0.0-beta.27'){throw 'installed PE mismatch'}
Test-Stage again
Test-Stage after
