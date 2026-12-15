param([switch]$EndToEnd)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$approved=$env:RC_PRODUCT_SHA
$previousSource='bb1a9cc373c1ed1be5f80d8396653d15173f0586'
$file=Join-Path $root 'previous-setup.exe'
Invoke-WebRequest -Uri 'https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.23/BOGUNON-DESK-Setup-2.0.0-beta.23-x64.exe' -OutFile $file
if((Get-FileHash -LiteralPath $file).Hash -ine '2f1861e1adaa928ed8d7156e5319376b40f2a603e465cb8e70eba5157ef3b06e'){throw 'Wrong published beta.23 installer'}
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
  $env:B22_BASE_VERSION='2.0.0-beta.23'
  $env:B22_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
  node scripts/qa/b22/installed-update.mjs
  if($LASTEXITCODE){throw 'Actual update E2E did not complete'}
  return
}
New-NetFirewallRule -DisplayName 'B22 manual compatibility offline' -Direction Outbound -Program $oldApp -Action Block|Out-Null
$env:RC_PRODUCT_SHA=$previousSource
$env:FINAL02_INSTALL_EXE=$oldApp
$env:FINAL02_PROBE_MODE='seed'
$env:FINAL02_PHASE='beta23-seed'
$env:RC_EXPECTED_VERSION='2.0.0-beta.23'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.23 synthetic fixtures failed'}
$env:RC_PRODUCT_SHA=$approved
$env:FINAL02_INSTALL_EXE=Install-IsolatedNsis $env:B22_TARGET_NSIS
$env:FINAL02_PHASE='beta24-in-place'
$env:FINAL02_PROBE_MODE='restart'
$env:RC_EXPECTED_VERSION='2.0.0-beta.24'
node scripts/qa/beta21-public-rc/compat-probe.mjs
if($LASTEXITCODE){throw 'beta.23 profile comparison failed'}
