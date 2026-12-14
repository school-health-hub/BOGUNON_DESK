param([switch]$EndToEnd)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$approved=$env:RC_PRODUCT_SHA
$previousSource='47b7839277336e0039fa0afd8c2216c1c8d51916'
$expectedEnvelope='867CD8A455558BE07E698A28B8C35E4D2D2C37F96FFFA91CE37B02E384AC71C2'
$expectedInstaller='EFA3673E0B0CD9BA552C99ED487165911E35C5FB9DA29807146A708EDC1B5F6B'
$old=Join-Path $root 'old-candidate'
$hash=((Get-Content old-envelope/ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
if($hash -cne $expectedEnvelope){throw 'Wrong beta.21 encrypted candidate'}
node scripts/qa/google-oauth-stream-decrypt-01.mjs old-envelope/candidates.zip.bogc "$root/old.zip" "--expected-sha256=$hash"
if($LASTEXITCODE){throw 'beta.21 artifact authentication failed'}
Expand-Archive "$root/old.zip" $old
$file=Join-Path $old 'BOGUNON-DESK-Setup-2.0.0-beta.21-x64.exe'
if((Get-FileHash -LiteralPath $file).Hash -cne $expectedInstaller){throw 'Wrong frozen beta.21 installer'}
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
  $env:B22_BASE_VERSION='2.0.0-beta.21'
  $env:B22_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
  node scripts/qa/b22/installed-update.mjs
  if($LASTEXITCODE){throw 'Actual update E2E did not complete'}
  return
}
New-NetFirewallRule -DisplayName 'B22 manual compatibility offline' -Direction Outbound -Program $oldApp -Action Block|Out-Null
$env:RC_PRODUCT_SHA=$previousSource
$env:FINAL02_INSTALL_EXE=$oldApp
$env:FINAL02_PROBE_MODE='seed'
$env:FINAL02_PHASE='beta21-seed'
$env:RC_EXPECTED_VERSION='2.0.0-beta.21'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.21 synthetic fixtures failed'}
$env:RC_PRODUCT_SHA=$approved
$env:FINAL02_INSTALL_EXE=Install-IsolatedNsis $env:B22_TARGET_NSIS
$env:FINAL02_PHASE='beta22-in-place'
$env:FINAL02_PROBE_MODE='restart'
$env:RC_EXPECTED_VERSION='2.0.0-beta.22'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.22 profile comparison failed'}
