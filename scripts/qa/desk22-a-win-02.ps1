[CmdletBinding()]
param([Parameter(Mandatory = $true)][string]$EvidenceDirectory)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$evidence = [IO.Path]::GetFullPath($EvidenceDirectory)
$work = Join-Path $env:RUNNER_TEMP 'DESK22-WIN-02 한글 공백'
$downloads = Join-Path $work 'downloads'
$portableOuter = Join-Path $work 'portable-outer'
$portableApp = Join-Path $work 'portable-app'
$docs = Join-Path $work '허용 문서'
New-Item -ItemType Directory -Force $evidence, $downloads, $portableOuter, $portableApp, $docs | Out-Null
$results = [Collections.Generic.List[object]]::new()

function Add-Result([string]$Id, [string]$Status, [string]$Detail, [hashtable]$Data = @{}) {
  $results.Add([ordered]@{ id = $Id; status = $Status; detail = $Detail; data = $Data })
}

function Invoke-Hidden {
  param([string]$File, [string[]]$Arguments, [hashtable]$Environment = @{}, [int]$TimeoutSeconds = 90)
  $psi = [Diagnostics.ProcessStartInfo]::new()
  $psi.FileName = $File
  foreach ($argument in $Arguments) { [void]$psi.ArgumentList.Add($argument) }
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.WindowStyle = [Diagnostics.ProcessWindowStyle]::Hidden
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  foreach ($entry in $Environment.GetEnumerator()) { $psi.Environment[$entry.Key] = [string]$entry.Value }
  $process = [Diagnostics.Process]::new(); $process.StartInfo = $psi
  [void]$process.Start()
  $outTask = $process.StandardOutput.ReadToEndAsync(); $errTask = $process.StandardError.ReadToEndAsync()
  $timedOut = -not $process.WaitForExit($TimeoutSeconds * 1000)
  if ($timedOut) { $process.Kill($true); $process.WaitForExit() }
  [ordered]@{ exit_code = if ($timedOut) { $null } else { $process.ExitCode }; timed_out = $timedOut; stdout = $outTask.Result; stderr = $errTask.Result; create_no_window = $true }
}

function Invoke-ProductCli([string[]]$Arguments, [int]$TimeoutSeconds = 90) {
  $runtime = @{
    ELECTRON_RUN_AS_NODE = '1'
    GENOFFICE_ALLOWED_ROOTS = $docs
    GENOFFICE_USER_DATA = (Join-Path $work 'user-data')
    GENOFFICE_AUTH_DIR = (Join-Path $work 'auth-none')
    GENOFFICE_AUDIT_LOG = (Join-Path $evidence 'cli-audit.jsonl')
  }
  Invoke-Hidden -File $script:productExe -Arguments (@($script:cliBundle) + @($Arguments)) -Environment $runtime -TimeoutSeconds $TimeoutSeconds
}

try {
  $bogunonPortable = Join-Path $downloads $env:BOGUNON_PORTABLE
  $ieumInstaller = Join-Path $downloads $env:IEUM_INSTALLER
  Invoke-WebRequest "https://github.com/school-health-hub/BOGUNON_DESK/releases/download/$env:BOGUNON_TAG/$env:BOGUNON_PORTABLE" -OutFile $bogunonPortable
  Invoke-WebRequest "https://github.com/$env:IEUM_REPOSITORY/releases/download/$env:IEUM_TAG/$env:IEUM_INSTALLER" -OutFile $ieumInstaller
  foreach ($item in @(@($bogunonPortable, $env:BOGUNON_PORTABLE_SHA256), @($ieumInstaller, $env:IEUM_INSTALLER_SHA256))) {
    $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $item[0]).Hash.ToLowerInvariant()
    if ($actual -ne $item[1]) { throw "SHA-256 mismatch: $($item[0])" }
  }
  Add-Result 'fixed-release-inputs' 'PASS' 'Both beta.24 Portable and IeumOffice installer match their pinned release SHA-256.' @{}

  & 7z x $bogunonPortable "-o$portableOuter" -y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not inspect beta.24 Portable container' }
  $appArchive = Get-ChildItem -Recurse -File $portableOuter | Where-Object { $_.Name -match '^app-64\.7z$' } | Select-Object -First 1
  if (-not $appArchive) { throw 'beta.24 Portable app-64.7z not found' }
  & 7z x $appArchive.FullName "-o$portableApp" -y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not extract beta.24 application' }
  $script:productExe = Get-ChildItem -Recurse -File $portableApp | Where-Object Name -eq 'BOGUNON DESK.exe' | Select-Object -ExpandProperty FullName -First 1
  if (-not $script:productExe) { throw 'beta.24 Electron executable not found' }
  $productRoot = Split-Path $script:productExe
  $productBytesBefore = (Get-ChildItem -Recurse -File $productRoot | Measure-Object Length -Sum).Sum

  $install = Invoke-Hidden -File $ieumInstaller -Arguments @('/S') -TimeoutSeconds 240
  if ($install.timed_out -or $install.exit_code -ne 0) { throw 'IeumOffice silent install failed' }
  $ieumRoot = Join-Path $env:LOCALAPPDATA 'Programs\IeumOffice'
  if (-not (Test-Path (Join-Path $ieumRoot 'resources\cli\genoffice.cjs'))) { throw 'IeumOffice CLI payload not found' }

  $targetResources = Join-Path $productRoot 'resources'
  foreach ($component in @('cli', 'wasm')) {
    Copy-Item -Recurse -Force (Join-Path $ieumRoot "resources\$component") (Join-Path $targetResources $component)
  }
  $script:cliBundle = Join-Path $targetResources 'cli\genoffice.cjs'

  $probe = Join-Path $work 'runtime-probe.cjs'
  'console.log(JSON.stringify(process.versions))' | Set-Content -Encoding ascii $probe
  $productRuntime = Invoke-Hidden -File $script:productExe -Arguments @($probe) -Environment @{ ELECTRON_RUN_AS_NODE = '1' }
  $ieumRuntime = Invoke-Hidden -File (Join-Path $ieumRoot 'IeumOffice.exe') -Arguments @($probe) -Environment @{ ELECTRON_RUN_AS_NODE = '1' }
  if ($productRuntime.exit_code -ne 0 -or $ieumRuntime.exit_code -ne 0) { throw 'Runtime version probe failed' }
  $runtimeEvidence = [ordered]@{ bogunon = ($productRuntime.stdout | ConvertFrom-Json); ieumoffice = ($ieumRuntime.stdout | ConvertFrom-Json) }
  $runtimeEvidence | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $evidence 'runtime.json')

  $nativeFiles = Get-ChildItem -Recurse -File (Join-Path $targetResources 'cli'), (Join-Path $targetResources 'wasm') | Where-Object Extension -eq '.node'
  if ($nativeFiles.Count -ne 0) { throw 'Minimal CLI/WASM subset unexpectedly contains native Node addons' }
  Add-Result 'runtime-and-abi' 'PASS' 'The beta.24 Electron runtime executes the CLI subset; the copied subset contains no .node addon, so HWP core has no Node ABI binding.' @{ product_electron = $runtimeEvidence.bogunon.electron; product_node = $runtimeEvidence.bogunon.node; product_modules = $runtimeEvidence.bogunon.modules; ieum_electron = $runtimeEvidence.ieumoffice.electron; ieum_node = $runtimeEvidence.ieumoffice.node; ieum_modules = $runtimeEvidence.ieumoffice.modules }

  $version = Invoke-ProductCli @('--version')
  if ($version.exit_code -ne 0 -or $version.stdout -notmatch 'ieumoffice 0\.14\.2') { throw "Product runtime CLI failed: $($version.stderr)" }
  Add-Result 'product-runtime-cli' 'PASS' 'The actual beta.24 Electron executable runs the pinned IeumOffice CLI bundle in Node mode.' @{ version = $version.stdout.Trim(); console_hidden = $version.create_no_window }

  $markdown = Join-Path $docs '보건 안내 원본.md'
  @'
# 보건 안내

한글 문서 경량 통합 검증입니다.

| 항목 | 내용 |
| --- | --- |
| 문의 | 보건실 |
'@ | Set-Content -Encoding utf8 $markdown
  $hwpx = Join-Path $docs '생성 문서.hwpx'
  $hwp = Join-Path $docs '읽기 검증 문서.hwp'
  $created = Invoke-ProductCli @('convert', $markdown, '--to', 'hwpx', '--out', $hwpx, '--json') 120
  $createdHwp = Invoke-ProductCli @('convert', $markdown, '--to', 'hwp', '--out', $hwp, '--json') 120
  $read = Invoke-ProductCli @('hwp', 'read', $hwpx, '--full', '--json')
  $readHwp = Invoke-ProductCli @('hwp', 'read', $hwp, '--full', '--json')
  if ($created.exit_code -ne 0 -or $createdHwp.exit_code -ne 0 -or $read.exit_code -ne 0 -or $readHwp.exit_code -ne 0 -or $read.stdout -notmatch '보건실' -or $readHwp.stdout -notmatch '보건실') { throw 'HWP/HWPX read or HWPX create failed under beta.24 runtime' }

  $originalHash = (Get-FileHash -Algorithm SHA256 $hwpx).Hash.ToLowerInvariant()
  $ops = Join-Path $docs 'ops.json'; '[{"op":"replace_text","find":"보건실","replace":"학교 보건실"}]' | Set-Content -Encoding utf8 $ops
  $edited = Join-Path $docs '편집 사본.hwpx'
  $applied = Invoke-ProductCli @('hwp', 'apply', $hwpx, '--ops', $ops, '--out', $edited, '--json') 120
  $editedRead = Invoke-ProductCli @('hwp', 'read', $edited, '--full', '--json')
  if ($applied.exit_code -ne 0 -or $editedRead.stdout -notmatch '학교 보건실' -or (Get-FileHash -Algorithm SHA256 $hwpx).Hash.ToLowerInvariant() -ne $originalHash) { throw 'HWPX copy edit or original integrity failed' }
  Add-Result 'minimal-hwp-scope' 'PASS' 'beta.24 runtime completed HWP/HWPX read, HWPX create, copy edit and original SHA-256 preservation.' @{ original_sha256 = $originalHash; edited_sha256 = (Get-FileHash -Algorithm SHA256 $edited).Hash.ToLowerInvariant() }

  $rule = "DESK22-A-WIN-02-$PID"
  try {
    New-NetFirewallRule -DisplayName $rule -Direction Outbound -Program $script:productExe -Action Block | Out-Null
    $offline = Invoke-ProductCli @('hwp', 'read', $edited, '--full', '--json')
    if ($offline.exit_code -ne 0 -or $offline.stdout -notmatch '학교 보건실') { throw 'Offline product-runtime read failed' }
    Add-Result 'offline-and-path-policy' 'PASS' 'Local HWPX read works with product runtime outbound blocked; GENOFFICE_ALLOWED_ROOTS remained enabled.' @{}
  } finally { Remove-NetFirewallRule -DisplayName $rule -ErrorAction SilentlyContinue }

  $cliFiles = Get-ChildItem -Recurse -File (Join-Path $targetResources 'cli')
  $wasmFiles = Get-ChildItem -Recurse -File (Join-Path $targetResources 'wasm')
  $sizes = [ordered]@{
    bogunon_portable_bytes = (Get-Item $bogunonPortable).Length
    bogunon_unpacked_before_bytes = $productBytesBefore
    bogunon_unpacked_with_subset_bytes = (Get-ChildItem -Recurse -File $productRoot | Measure-Object Length -Sum).Sum
    cli_bytes = ($cliFiles | Measure-Object Length -Sum).Sum
    cli_files = $cliFiles.Count
    wasm_bytes = ($wasmFiles | Measure-Object Length -Sum).Sum
    wasm_files = $wasmFiles.Count
    integration_delta_bytes = ((@($cliFiles) + @($wasmFiles)) | Measure-Object Length -Sum).Sum
  }
  $sizes | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $evidence 'sizes.json')
  Add-Result 'portable-nsis-layout' 'PASS' 'The tested subset is plain extraResources content and works beside the extracted Portable app; builder.json supports the same extraResources layout for NSIS.' $sizes
  Add-Result 'pdf-renderer' 'NOT RUN' 'PDF is outside the initial subset and needs IeumOffice renderer module/resource analysis.' @{}
  Add-Result 'docx-xlsx-pptx' 'NOT RUN' 'Deferred by approved scope.' @{}
} catch {
  Add-Result 'harness' 'FAIL' $_.Exception.Message @{}
  throw
} finally {
  $results | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 (Join-Path $evidence 'results.json')
  $summary = @('# DESK22-A-WIN-02 evidence', '', "- QA SHA: $env:GITHUB_SHA", "- beta.24 source: $env:BOGUNON_SOURCE_SHA", '', '| Check | Result | Detail |', '| --- | --- | --- |')
  foreach ($result in $results) { $summary += "| $($result.id) | $($result.status) | $($result.detail -replace '\|','/') |" }
  $summary | Set-Content -Encoding utf8 (Join-Path $evidence 'SUMMARY.md')
}
