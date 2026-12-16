param([string]$HwpFixture = '')
$ErrorActionPreference = 'Stop'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$Electron = Join-Path $Repo 'node_modules/electron/dist/electron.exe'
$Resources = Join-Path $Repo 'electron-p0/resources/document-engine'
$Evidence = Join-Path $Repo 'reports/desk22-b/evidence/windows'
if (-not (Test-Path $Electron)) { throw 'Run npm ci first; Electron 45.2.1 is missing' }
if (-not (Test-Path (Join-Path $Resources 'cli/genoffice.cjs'))) { throw 'Run stage-document-engine.ps1 first' }
New-Item -ItemType Directory -Path $Evidence -Force | Out-Null
npm run electron:p0:build:internal
if ($LASTEXITCODE -ne 0) { throw "Electron product build failed: $LASTEXITCODE" }
$Harness = Join-Path $Repo 'build/electron-p0-app/main/document-engine/windows-runtime-harness.js'
if (-not (Test-Path $Harness)) { throw "compiled Main harness missing: $Harness" }
$Before = @(Get-CimInstance Win32_Process -Filter "Name = 'electron.exe'" | Select-Object ProcessId,ParentProcessId,ExecutablePath)
$env:ELECTRON_RUN_AS_NODE = '1'
$HarnessArgs = @($Harness,'--resources',$Resources,'--evidence',$Evidence)
if ($HwpFixture) { $HarnessArgs += @('--hwp-fixture',(Resolve-Path $HwpFixture).Path) }
& $Electron @HarnessArgs | Tee-Object (Join-Path $Evidence 'electron-main-harness.stdout.jsonl')
if ($LASTEXITCODE -ne 0) { throw "Electron Main/IPC harness failed: $LASTEXITCODE" }
Start-Sleep -Seconds 2
$After = @(Get-CimInstance Win32_Process -Filter "Name = 'electron.exe'" | Select-Object ProcessId,ParentProcessId,ExecutablePath)
$Residual = @($After | Where-Object { $_.ProcessId -notin $Before.ProcessId })
@{ before=$Before; after=$After; residual=$Residual } | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $Evidence 'process-cleanup.json')
if ($Residual.Count -ne 0) { throw "residual Electron processes: $($Residual.ProcessId -join ',')" }
npx vitest run electron-p0/main/document-engine/document-engine.test.ts electron-p0/main/document-engine/staging.test.ts --no-file-parallelism --maxWorkers=1 --reporter=json --outputFile=(Join-Path $Evidence 'vitest.json')
if ($LASTEXITCODE -ne 0) { throw 'DESK22-B1 Windows tests failed' }
Get-FileHash -Algorithm SHA256 $Electron,(Join-Path $Resources 'cli/genoffice.cjs'),(Join-Path $Resources 'manifest.json') | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $Evidence 'runtime-hashes.json')
