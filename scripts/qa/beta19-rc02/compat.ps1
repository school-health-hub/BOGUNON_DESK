$ErrorActionPreference='Stop'
$root=$env:RC_PRIVATE
$exe19=$env:FINAL02_INSTALL_EXE
$sha19=$env:RC_PRODUCT_SHA
$old=Join-Path $root 'old-candidate'
$hash=((Get-Content old-envelope/ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
node scripts/qa/google-oauth-stream-decrypt-01.mjs old-envelope/candidates.zip.bogc "$root/old.zip" "--expected-sha256=$hash"
if($LASTEXITCODE){throw 'beta18 authentication failed'}
Expand-Archive "$root/old.zip" $old
$file=Join-Path $old 'BOGUNON-DESK-Setup-2.0.0-beta.18-x64.exe'
if((Get-FileHash $file).Hash -ne '62E974D699247A3B5123304DE1044F0B772580672CAE883EB012A808469EC938'){throw 'beta18 hash mismatch'}
& 7z x $file "-o$old/outer" -y|Out-Null
if($LASTEXITCODE){throw 'beta18 package extraction failed'}
$inner=@(Get-ChildItem "$old/outer" -Recurse -File -Filter '*.7z')
if($inner.Count -ne 1){throw 'Unexpected beta18 package shape'}
& 7z x $inner[0].FullName "-o$old/payload" -y|Out-Null
if($LASTEXITCODE){throw 'beta18 payload unavailable'}
$exe=@(Get-ChildItem "$old/payload" -Recurse -File -Filter 'BOGUNON DESK.exe')
if($exe.Count -ne 1){throw 'beta18 executable unavailable'}
New-NetFirewallRule -DisplayName 'RC02 beta18 offline' -Direction Outbound -Program $exe[0].FullName -Action Block|Out-Null
$env:RC_PRODUCT_SHA='954eb97338592e19b6d301166fe7d3fb05a1fe5c'
$env:FINAL02_INSTALL_EXE=$exe[0].FullName
$env:RC_PRIVATE=Join-Path $root 'original'
$env:FINAL02_PHASE='beta18-seed'
$env:FINAL02_PROBE_MODE='seed'
$probe='scripts/qa/beta19-rc02/beta18-seed.mjs'
(Get-Content scripts/qa/beta19-rc01/probe.mjs -Raw).Replace("'2.0.0-beta.19'","'2.0.0-beta.18'")|Set-Content -Encoding utf8 $probe
if($env:RC_PREFERENCES_ONLY -eq 'true'){$probe='scripts/qa/beta19-rc02/preferences.mjs'}
node $probe
if($LASTEXITCODE){throw 'Genuine beta18 generation failed'}
$env:RC_PRIVATE=Join-Path $root 'copy'
Copy-Item -LiteralPath "$root/original" -Destination $env:RC_PRIVATE -Recurse
$env:RC_PRODUCT_SHA=$sha19
$env:FINAL02_INSTALL_EXE=$exe19
$env:FINAL02_PHASE='beta19-copy'
$env:FINAL02_PROBE_MODE='restart'
if($env:RC_PREFERENCES_ONLY -eq 'true'){node scripts/qa/beta19-rc02/preferences.mjs}else{node scripts/qa/beta19-rc01/probe.mjs}
if($LASTEXITCODE){throw 'Genuine beta18 profile comparison failed'}
