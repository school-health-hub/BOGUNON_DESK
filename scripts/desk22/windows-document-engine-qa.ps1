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
$psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName=$Electron;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.Environment['ELECTRON_RUN_AS_NODE']='1';foreach($argument in $HarnessArgs){[void]$psi.ArgumentList.Add($argument)}
$process=[Diagnostics.Process]::Start($psi);$observed=@{};$peak=0L;$visible=@()
while(-not $process.HasExited){foreach($item in @(Get-Process electron -ErrorAction SilentlyContinue|Where-Object Path -eq $Electron)){if($item.Id -notin $Before.ProcessId){$observed[$item.Id]=$true;$peak=[Math]::Max($peak,$item.WorkingSet64);if($item.MainWindowHandle -ne 0){$visible+=@{pid=$item.Id;handle=$item.MainWindowHandle;title=$item.MainWindowTitle}}};};Start-Sleep -Milliseconds 100}
$stdout=$process.StandardOutput.ReadToEnd();$stderr=$process.StandardError.ReadToEnd();$stdout|Set-Content -Encoding utf8 (Join-Path $Evidence 'electron-main-harness.stdout.jsonl');$stderr|Set-Content -Encoding utf8 (Join-Path $Evidence 'electron-main-harness.stderr.log')
@{createNoWindow=$psi.CreateNoWindow;observedProcessIds=@($observed.Keys);peakWorkingSetBytes=$peak;visibleWindows=$visible;exitCode=$process.ExitCode}|ConvertTo-Json -Depth 5|Set-Content -Encoding utf8 (Join-Path $Evidence 'process-observation.json')
if ($process.ExitCode -ne 0 -or $visible.Count -ne 0) { throw "Electron Main/IPC harness failed or displayed a window: $($process.ExitCode)" }
Write-Host 'DESK22_RUNTIME_HARNESS_BEGIN'
Write-Host $stdout
Write-Host 'DESK22_RUNTIME_HARNESS_END'
Start-Sleep -Seconds 2
$After = @(Get-CimInstance Win32_Process -Filter "Name = 'electron.exe'" | Select-Object ProcessId,ParentProcessId,ExecutablePath)
$Residual = @($After | Where-Object { $_.ProcessId -notin $Before.ProcessId })
@{ before=$Before; after=$After; residual=$Residual } | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $Evidence 'process-cleanup.json')
if ($Residual.Count -ne 0) { throw "residual Electron processes: $($Residual.ProcessId -join ',')" }
Get-FileHash -Algorithm SHA256 $Electron,(Join-Path $Resources 'cli/genoffice.cjs'),(Join-Path $Resources 'manifest.json') | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $Evidence 'runtime-hashes.json')
$VitestJson=Join-Path $Evidence 'vitest.json'
npx vitest run electron-p0/main/document-engine/document-engine.test.ts electron-p0/main/document-engine/staging.test.ts --no-file-parallelism --maxWorkers=1 --reporter=json "--outputFile=$VitestJson"
if ($LASTEXITCODE -ne 0) { Get-Content -LiteralPath $VitestJson -Raw | Write-Host; throw 'DESK22-B1 Windows tests failed' }
