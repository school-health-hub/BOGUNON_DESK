$ErrorActionPreference='Stop'
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()

$sha19=$env:RC_PRODUCT_SHA
$old=Join-Path $root 'old-candidate'
$hash=((Get-Content old-envelope/ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
node scripts/qa/google-oauth-stream-decrypt-01.mjs old-envelope/candidates.zip.bogc "$root/old.zip" "--expected-sha256=$hash"
if($LASTEXITCODE){throw 'beta20 authentication failed'}
Expand-Archive "$root/old.zip" $old
$file=Join-Path $old 'BOGUNON-DESK-Setup-2.0.0-beta.20-x64.exe'
if((Get-FileHash $file).Hash -ne '6D4261345F65171C3753D9871029F817EDCFE53BFBE0C4B239D35F17CCF989A6'){throw 'beta20 hash mismatch'}
$dir=Join-Path $root 'in-place'
function Install-IsolatedNsis($installer) {
 $proc=Start-Process $installer -ArgumentList @('/S',"/D=$dir") -WindowStyle Hidden -PassThru
 if(!$proc.WaitForExit(120000) -or $proc.ExitCode -ne 0){throw 'Isolated NSIS failed'}
 $app=Join-Path $dir 'BOGUNON DESK.exe'
 if(!(Test-Path -LiteralPath $app)){throw 'Installed executable unavailable'}
 return $app
}
$oldExe=Install-IsolatedNsis $file
New-NetFirewallRule -DisplayName 'Final RC in-place application offline' -Direction Outbound -Program $oldExe -Action Block|Out-Null
$env:RC_PRODUCT_SHA='43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7'
$env:FINAL02_INSTALL_EXE=$oldExe
$env:RC_PRIVATE=Join-Path $root 'original'
$env:FINAL02_PHASE='beta20-seed'
$env:FINAL02_PROBE_MODE='seed'
$env:RC_EXPECTED_VERSION='2.0.0-beta.20'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'Genuine beta20 fixture generation failed'}
$final=Join-Path $root 'files/BOGUNON-DESK-Setup-2.0.0-beta.21-x64.exe'
if($env:GATE_UPDATE_HARNESS -eq 'true'){
 $env:GATE_UPDATE_ROOT=Join-Path $root 'standalone-handoff'
 $env:GATE_UPDATE_NSIS=$final
 $privateProfile=Join-Path $env:RC_PRIVATE 'upgrade-qa'
 $original=@{}
 foreach($key in @('APPDATA','LOCALAPPDATA','TEMP','TMP')){$original[$key]=[Environment]::GetEnvironmentVariable($key)}
 try {
   $env:APPDATA=Join-Path $privateProfile 'appdata'
   $env:LOCALAPPDATA=Join-Path $privateProfile 'localappdata'
   $env:TEMP=Join-Path $privateProfile 'temp'
   $env:TMP=$env:TEMP
   node node_modules/vitest/vitest.mjs run scripts/qa/b21-gate-update-harness.test.mjs --includeTaskLocation
   if($LASTEXITCODE){throw 'Standalone updater harness did not complete'}
   $until=(Get-Date).AddSeconds(25)
   do {
     $restarted=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -eq $oldExe -and $_.CommandLine -notmatch '--type='})
     if($restarted.Count){break}
     Start-Sleep -Milliseconds 200
   } while((Get-Date) -lt $until)
   if(!$restarted.Count){throw 'Verified handoff did not restart the installed executable'}
   @{actualRestart=$true;version=[Diagnostics.FileVersionInfo]::GetVersionInfo($oldExe).FileVersion}|ConvertTo-Json|Set-Content "$env:RC_EVIDENCE/UPDATE-HARNESS-RESTART.json"
   foreach($entry in $restarted){Stop-Process -Id $entry.ProcessId}
 } finally {
   foreach($key in $original.Keys){[Environment]::SetEnvironmentVariable($key,$original[$key])}
 }
 $exe19=$oldExe
}else{
 $exe19=Install-IsolatedNsis $final
}
# Reopen the existing isolated user profile after actual in-place installation.
$env:RC_PRODUCT_SHA=$sha19
$env:FINAL02_INSTALL_EXE=$exe19
$env:FINAL02_PHASE='beta21-in-place'
$env:FINAL02_PROBE_MODE='restart'
$env:RC_EXPECTED_VERSION='2.0.0-beta.21'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'Genuine beta20 profile comparison failed'}
