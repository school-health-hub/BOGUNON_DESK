param([switch]$EndToEnd)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$approved=$env:RC_PRODUCT_SHA
$previousSource='fce5267497bb34a2a4c71d40db613a39365550a4'
$expectedEnvelope='E1D98B741072F5E812A8E419C8A4801A809DDFA1C58C9A084A5E2A2381878FE8'
$expectedInstaller='E8E8E30FC7371D949E7770EA07AE0DADE434C095EA2A859450E998F8EDA68B01'
$old=Join-Path $root 'old-candidate'
$hash=((Get-Content old-envelope/ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
if($hash -cne $expectedEnvelope){throw 'Wrong beta.22 encrypted candidate'}
node scripts/qa/google-oauth-stream-decrypt-01.mjs old-envelope/candidates.zip.bogc "$root/old.zip" "--expected-sha256=$hash"
if($LASTEXITCODE){throw 'beta.22 artifact authentication failed'}
Expand-Archive "$root/old.zip" $old
$file=Join-Path $old 'BOGUNON-DESK-Setup-2.0.0-beta.22-x64.exe'
if((Get-FileHash -LiteralPath $file).Hash -cne $expectedInstaller){throw 'Wrong frozen beta.22 installer'}
$dest=Join-Path $root 'in-place'
function Install-IsolatedNsis($installer){
  $proc=Start-Process $installer -ArgumentList @('/S',"/D=$dest") -WindowStyle Hidden -PassThru
  if(!$proc.WaitForExit(120000) -or $proc.ExitCode -ne 0){throw 'Isolated NSIS failed'}
  $app=Join-Path $dest 'BOGUNON DESK.exe'
  if(!(Test-Path -LiteralPath $app)){throw 'Installed executable missing'}
  return $app
}
$oldApp=Install-IsolatedNsis $file
if($EndToEnd){
  $profile=[Environment]::GetFolderPath([Environment+SpecialFolder]::ApplicationData)
  if(!$profile -or (Test-Path (Join-Path $profile 'BOGUNON-DESK-ELECTRON-P0'))){throw 'Disposable profile was not empty'}
  Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled True
  if(@(Get-NetFirewallProfile -PolicyStore ActiveStore|Where-Object {!$_.Enabled}).Count){throw 'Firewall protection unavailable'}
  $rule='B22 isolated installed app '+$env:GITHUB_RUN_ID
  New-NetFirewallRule -DisplayName $rule -Direction Outbound -Program $oldApp -Action Block -RemoteAddress Any|Out-Null
  if(!(Get-NetFirewallRule -PolicyStore ActiveStore -DisplayName $rule -ErrorAction Stop)){throw 'Outbound isolation unavailable'}
  $env:B22_INSTALLED_EXE=$oldApp
  $env:B22_RUNNER_PROFILE=$profile
  $env:B22_BASE_VERSION='2.0.0-beta.22'
  $env:B22_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
  node scripts/qa/b22/installed-update.mjs
  if($LASTEXITCODE){throw 'Actual update E2E did not complete'}
  return
}
New-NetFirewallRule -DisplayName 'B22 manual compatibility offline' -Direction Outbound -Program $oldApp -Action Block|Out-Null
$env:RC_PRODUCT_SHA=$previousSource
$env:FINAL02_INSTALL_EXE=$oldApp
$env:FINAL02_PROBE_MODE='seed'
$env:FINAL02_PHASE='beta22-seed'
$env:RC_EXPECTED_VERSION='2.0.0-beta.22'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.22 synthetic fixtures failed'}
$env:RC_PRODUCT_SHA=$approved
$env:FINAL02_INSTALL_EXE=Install-IsolatedNsis $env:B22_TARGET_NSIS
$env:FINAL02_PHASE='beta23-in-place'
$env:FINAL02_PROBE_MODE='restart'
$env:RC_EXPECTED_VERSION='2.0.0-beta.23'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.22 profile comparison failed'}
