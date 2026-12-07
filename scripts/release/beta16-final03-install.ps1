$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable hosted runner only'}
$entries=@(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -like 'BOGUNON*'})
$normalData=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0'
if($entries.Count -or (Test-Path $normalData)){throw 'Existing installation/profile detected; installation QA BLOCKED without modification'}
$private=$env:RC_PRIVATE;$out=$env:RC_EVIDENCE
$old=Join-Path $private 'beta15-setup.exe'
Invoke-WebRequest -Uri 'https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.15/BOGUNON-DESK-Setup-2.0.0-beta.15-x64.exe' -OutFile $old
if((Get-FileHash $old).Hash -ine 'fbb3c7093b862abf4920dba0c60973b6f4ee5e249692bffa39aecf82a49615a4'){throw 'Published beta15 hash mismatch'}
$new=@(Get-ChildItem release-electron-p0 -File -Filter '*Setup*.exe')
if($new.Count -ne 1){throw 'Final NSIS ambiguous'}
$approved=(Get-FileHash $new[0].FullName).Hash
$target=Join-Path $private 'installed'
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$rows=[Collections.Generic.List[object]]::new()
$installed=$false
function Install([string]$file,[string]$stage){
 $p=Start-Process -FilePath $file -ArgumentList @('/S',"/D=$target") -PassThru
 if(!$p.WaitForExit(180000)){throw 'QA installer timed out; no force termination'}
 if($p.ExitCode -ne 0){throw "Installer failed: $stage"}
 $script:installed=$true
 if(!(Test-Path $target)){
  $e=@(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -eq 'BOGUNON DESK'})
  if($e.Count -ne 1 -or !$e[0].InstallLocation){throw 'QA installation identity unknown'}
  $candidate=[IO.Path]::GetFullPath($e[0].InstallLocation)
  $allowed=[IO.Path]::GetFullPath($env:LOCALAPPDATA).TrimEnd([char]92)+[char]92
  if(!$candidate.StartsWith($allowed,[StringComparison]::OrdinalIgnoreCase)){throw 'New installation escaped fresh runner profile'}
  $script:target=$candidate
 }
 $exe=Join-Path $target 'BOGUNON DESK.exe'
 if(!(Test-Path $exe) -or !(Test-Path "$target/resources/app.asar")){throw 'Installed runtime missing'}
 $env:FINAL02_INSTALL_EXE=$exe
 $rows.Add(@{stage=$stage;result='PASS';installerSha256=(Get-FileHash $file).Hash})
}
function Probe([string]$mode,[string]$phase){
 $env:FINAL02_PROBE_MODE=$mode;$env:FINAL02_PHASE=$phase
 node scripts/release/beta16-final03-installed-probe.mjs
 if($LASTEXITCODE){throw "Installed data check failed: $phase"}
 $rows.Add(@{stage=$phase;result='PASS';mode=$mode})
}
function UninstallQa(){
 $u=@(Get-ChildItem -LiteralPath $target -File -Filter '*Uninstall*.exe')
 if($u.Count -ne 1){throw 'QA uninstaller ambiguous'}
 $p=Start-Process -FilePath $u[0].FullName -ArgumentList '/S' -PassThru
 if(!$p.WaitForExit(180000) -or $p.ExitCode -ne 0){throw 'QA uninstall failed'}
 for($i=0;$i -lt 50 -and (Test-Path "$target/BOGUNON DESK.exe");$i++){Start-Sleep -Milliseconds 200}
 if(Test-Path "$target/BOGUNON DESK.exe"){throw 'QA runtime still installed'}
 $script:installed=$false
}
try{
 Install $old 'beta15-install'
 Probe 'seed' 'beta15-synthetic-data'
 Install $new[0].FullName 'beta16-inplace-upgrade'
 Probe 'verify' 'beta16-upgraded-data'
 Probe 'verify' 'beta16-relaunch-data'
 Install $new[0].FullName 'beta16-same-version-reinstall'
 Probe 'verify' 'beta16-reinstall-data'
 UninstallQa
 $rows.Add(@{stage='qa-uninstall';result='PASS'})
 Install $new[0].FullName 'beta16-install-after-removal'
 Probe 'verify' 'beta16-removal-reinstall-isolated-profile'
 if((Get-FileHash $new[0].FullName).Hash -cne $approved){throw 'Final installer changed'}
 if(Test-Path $normalData){throw 'Normal data path unexpectedly created'}
}finally{
 if($installed){try{UninstallQa;$rows.Add(@{stage='qa-final-uninstall';result='PASS'})}catch{$rows.Add(@{stage='qa-final-uninstall';result='FAIL';reason=$_.Exception.Message})}}
 for($attempt=0;$attempt -lt 300;$attempt++){
  $remaining=@(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -like 'BOGUNON*'})
  if(!$remaining.Count){break};Start-Sleep -Milliseconds 200
 }
 $remaining=@(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -like 'BOGUNON*'})
 @{sourceSha=$env:RC_PRODUCT_SHA;controllerSha=$env:GITHUB_SHA;scope='Actual NSIS install/update/reinstall; synthetic explicit QA userData, not an operating profile';steps=$rows;registryEntriesRemaining=$remaining.Count;normalProfileCreated=(Test-Path $normalData);operatingDataUsed=$false;autoUpdaterUsed=$false}|ConvertTo-Json -Depth 6|Set-Content "$out/NSIS-UPGRADE.json"
 if($remaining.Count){throw 'QA registration cleanup incomplete'}
 if(@($rows|Where-Object result -EQ 'FAIL').Count){throw 'QA uninstall incomplete'}
 Write-Host 'Final NSIS install upgrade relaunch reinstall data and cleanup PASS'
}
