$ErrorActionPreference='Stop'
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$exe19=$env:FINAL02_INSTALL_EXE
$sha19=$env:RC_PRODUCT_SHA
$old=Join-Path $root 'old-candidate'
$hash=((Get-Content old-envelope/ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
node scripts/qa/google-oauth-stream-decrypt-01.mjs old-envelope/candidates.zip.bogc "$root/old.zip" "--expected-sha256=$hash"
if($LASTEXITCODE){throw 'beta18 authentication failed'}
Expand-Archive "$root/old.zip" $old
$file=Join-Path $old 'BOGUNON-DESK-Setup-2.0.0-beta.18-x64.exe'
if((Get-FileHash $file).Hash -ne '62E974D699247A3B5123304DE1044F0B772580672CAE883EB012A808469EC938'){throw 'beta18 hash mismatch'}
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
$env:RC_PRODUCT_SHA='954eb97338592e19b6d301166fe7d3fb05a1fe5c'
$env:FINAL02_INSTALL_EXE=$oldExe
$env:RC_PRIVATE=Join-Path $root 'original'
$env:FINAL02_PHASE='beta18-seed'
$env:FINAL02_PROBE_MODE='seed'
$probe='scripts/qa/beta19-final-rc/beta18-seed.mjs'
(Get-Content scripts/qa/beta19-rc01/probe.mjs -Raw).Replace("'2.0.0-beta.19'","'2.0.0-beta.18'")|Set-Content -Encoding utf8 $probe
node $probe
if($LASTEXITCODE){throw 'Genuine beta18 generation failed'}
$final=Join-Path $root 'files/BOGUNON-DESK-Setup-2.0.0-beta.19-x64.exe'
$exe19=Install-IsolatedNsis $final
# Reopen the existing isolated user profile after actual in-place installation.
$env:RC_PRODUCT_SHA=$sha19
$env:FINAL02_INSTALL_EXE=$exe19
$env:FINAL02_PHASE='beta19-in-place'
$env:FINAL02_PROBE_MODE='restart'
node scripts/qa/beta19-final-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'Genuine beta18 profile comparison failed'}
