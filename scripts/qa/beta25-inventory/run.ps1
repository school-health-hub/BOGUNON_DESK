$ErrorActionPreference='Stop'
$root=$env:RC_PRIVATE
$env:FINAL02_TEST_RUN=[guid]::NewGuid().ToString()
$dir=Join-Path $root 'in-place'
function Install-IsolatedNsis($installer) {
 $proc=Start-Process $installer -ArgumentList @('/S',"/D=$dir") -WindowStyle Hidden -PassThru
 if(!$proc.WaitForExit(120000) -or $proc.ExitCode -ne 0){throw 'Isolated NSIS failed'}
 $app=Join-Path $dir 'BOGUNON DESK.exe'
 if(!(Test-Path -LiteralPath $app)){throw 'Installed executable unavailable'}
 return $app
}
if($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $root -ne "$env:RUNNER_TEMP\inventory25"){throw 'Disposable hosted CI only'}
if((Get-PSDrive C).Free -lt 10GB -or (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory -lt 1572864){throw 'Storage Guardian'}
New-Item -Type Directory $root,$env:RC_EVIDENCE | Out-Null
$file="$root\setup.exe"
curl.exe --max-time 120 -qfsSL https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.24/BOGUNON-DESK-Setup-2.0.0-beta.24-x64.exe -o $file
if((Get-FileHash $file).Hash -ne 'aabf36193bcf1623dee58054fd842391377c3336b9e2a10d1e7eb6f193891bef'){throw 'Installer mismatch'}
Write-Host 'Verified beta.24 NSIS'
$env:FINAL02_INSTALL_EXE=Install-IsolatedNsis $file
New-NetFirewallRule -DisplayName 'Inventory QA offline' -Direction Outbound -Program $env:FINAL02_INSTALL_EXE -Action Block | Out-Null
$resources="$dir\resources"
Write-Host 'Installed, network isolated'
node --input-type=module -e "import {extractAll} from '@electron/asar';import {join} from 'node:path';const r=join(process.env.RC_PRIVATE,'in-place','resources');extractAll(join(r,'app.asar'),join(r,'app'))"
if($LASTEXITCODE){throw 'extract'}
if((Get-Content "$resources\app\build-meta.json" -Raw | ConvertFrom-Json).sourceSha -ne 'e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6'){throw 'base mismatch'}
Move-Item "$resources\app.asar" "$root\original.asar"
Move-Item "$resources\app\renderer" "$root\original-renderer"
Copy-Item build/electron-p0-app/main/desktop-surface-controller.js "$resources\app\main\desktop-surface-controller.js" -Force
Copy-Item -Recurse build/electron-p0-app/renderer "$resources\app\renderer"
node scripts/qa/beta25-inventory/ui.mjs
if($LASTEXITCODE){throw 'Windows inventory probe failed'}
if(Get-Process | Where-Object {$_.Path -eq $env:FINAL02_INSTALL_EXE}){throw 'Host still running'}
$env:FINAL02_PROBE_MODE='resume'
node scripts/qa/beta25-inventory/ui.mjs
if($LASTEXITCODE){throw 'Windows relaunch failed'}
