$ErrorActionPreference = 'Stop'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$Electron = Join-Path $Repo 'node_modules/electron/dist/electron.exe'
$Cli = Join-Path $Repo 'electron-p0/resources/document-engine/cli/genoffice.cjs'
$Evidence = Join-Path $Repo 'reports/desk22-b/evidence/windows'
if (-not (Test-Path $Electron)) { throw 'Electron 45.2.1 runtime is not installed by npm ci' }
if (-not (Test-Path $Cli)) { throw 'Run stage-document-engine.ps1 first' }
New-Item -ItemType Directory -Path $Evidence -Force | Out-Null
$env:ELECTRON_RUN_AS_NODE = '1'
$env:GENOFFICE_AUDIT_LOG = 'off'
$env:GENOFFICE_RHWP_WASM = Join-Path $Repo 'electron-p0/resources/document-engine/wasm/rhwp_bg.wasm'
$env:GENOFFICE_HWP5_WASM_PATH = Join-Path $Repo 'electron-p0/resources/document-engine/wasm/hwp5_bg.wasm'
& $Electron $Cli --version | Tee-Object (Join-Path $Evidence 'electron-runtime-version.txt')
if ($LASTEXITCODE -ne 0) { throw 'Electron-as-Node engine probe failed' }
npx vitest run electron-p0/main/document-engine/document-engine.test.ts --no-file-parallelism --maxWorkers=1 --reporter=json --outputFile=(Join-Path $Evidence 'vitest.json')
if ($LASTEXITCODE -ne 0) { throw 'DESK22-B Windows tests failed' }
Get-FileHash -Algorithm SHA256 $Electron,$Cli,(Join-Path $Repo 'electron-p0/resources/document-engine/manifest.json') | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $Evidence 'runtime-hashes.json')
Get-AuthenticodeSignature (Join-Path $Repo 'IeumOffice-Setup-0.14.2.exe') -ErrorAction SilentlyContinue | Select-Object Status,StatusMessage,SignerCertificate | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $Evidence 'authenticode.json')
