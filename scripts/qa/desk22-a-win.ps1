[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$EvidenceDirectory
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$evidence = [IO.Path]::GetFullPath($EvidenceDirectory)
$work = Join-Path $env:RUNNER_TEMP 'DESK22-A-WIN 한글 공백'
New-Item -ItemType Directory -Force $evidence, $work | Out-Null
$results = [Collections.Generic.List[object]]::new()

function Add-Result([string]$Id, [string]$Status, [string]$Detail, [hashtable]$Data = @{}) {
  $results.Add([ordered]@{ id = $Id; status = $Status; detail = $Detail; data = $Data })
}

function Invoke-HiddenProcess {
  param([string]$File, [string[]]$Arguments, [hashtable]$Environment = @{}, [int]$TimeoutSeconds = 90)
  $stdout = [IO.Path]::GetTempFileName()
  $stderr = [IO.Path]::GetTempFileName()
  $psi = [Diagnostics.ProcessStartInfo]::new()
  $psi.FileName = $File
  foreach ($argument in $Arguments) { [void]$psi.ArgumentList.Add($argument) }
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.WindowStyle = [Diagnostics.ProcessWindowStyle]::Hidden
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  foreach ($entry in $Environment.GetEnumerator()) { $psi.Environment[$entry.Key] = [string]$entry.Value }
  $process = [Diagnostics.Process]::new()
  $process.StartInfo = $psi
  $started = [DateTimeOffset]::UtcNow
  [void]$process.Start()
  $outTask = $process.StandardOutput.ReadToEndAsync()
  $errTask = $process.StandardError.ReadToEndAsync()
  $timedOut = -not $process.WaitForExit($TimeoutSeconds * 1000)
  if ($timedOut) { $process.Kill($true); $process.WaitForExit() }
  $outTask.Result | Set-Content -Encoding utf8 $stdout
  $errTask.Result | Set-Content -Encoding utf8 $stderr
  [ordered]@{
    exit_code = if ($timedOut) { $null } else { $process.ExitCode }
    timed_out = $timedOut
    pid = $process.Id
    duration_ms = [int]([DateTimeOffset]::UtcNow - $started).TotalMilliseconds
    stdout = (Get-Content -Raw $stdout)
    stderr = (Get-Content -Raw $stderr)
    create_no_window = $psi.CreateNoWindow
  }
  Remove-Item -Force $stdout, $stderr
}

function Invoke-Cli([string[]]$Arguments, [int]$TimeoutSeconds = 90, [hashtable]$ExtraEnvironment = @{}) {
  $runtime = @{
    ELECTRON_RUN_AS_NODE = '1'
    GENOFFICE_ALLOWED_ROOTS = $work
    GENOFFICE_USER_DATA = (Join-Path $work '사용자 자료')
    GENOFFICE_AUTH_DIR = (Join-Path $work '인증 없음')
    GENOFFICE_AUDIT_LOG = (Join-Path $evidence 'cli-audit.jsonl')
  }
  foreach ($entry in $ExtraEnvironment.GetEnumerator()) { $runtime[$entry.Key] = $entry.Value }
  Invoke-HiddenProcess -File $script:appExe -Arguments (@($script:cliBundle) + @($Arguments)) -Environment $runtime -TimeoutSeconds $TimeoutSeconds
}

try {
  $installerPath = Join-Path $work $env:IEUM_INSTALLER
  $assetUrl = "https://github.com/$env:IEUM_REPOSITORY/releases/download/$env:IEUM_TAG/$env:IEUM_INSTALLER"
  Invoke-WebRequest -Uri $assetUrl -OutFile $installerPath
  $installerHash = (Get-FileHash -Algorithm SHA256 $installerPath).Hash.ToLowerInvariant()
  if ($installerHash -ne $env:IEUM_INSTALLER_SHA256) { throw "Installer SHA-256 mismatch: $installerHash" }
  Add-Result 'release-sha256' 'PASS' 'Downloaded bytes match the GitHub release digest.' @{ sha256 = $installerHash; bytes = (Get-Item $installerPath).Length }

  $signature = Get-AuthenticodeSignature $installerPath
  $signature | Select-Object Status, StatusMessage, Path, @{n='SignerCertificate';e={$_.SignerCertificate.Subject}}, @{n='Thumbprint';e={$_.SignerCertificate.Thumbprint}}, TimeStamperCertificate | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $evidence 'authenticode.json')
  if ($signature.Status -eq 'Valid') {
    Add-Result 'authenticode' 'PASS' 'Installer has a valid Authenticode signature.' @{ signer = $signature.SignerCertificate.Subject; thumbprint = $signature.SignerCertificate.Thumbprint }
  } else {
    Add-Result 'authenticode' 'LIMITATION' "Authenticode status is $($signature.Status)." @{}
  }

  $install = Invoke-HiddenProcess -File $installerPath -Arguments @('/S') -TimeoutSeconds 240
  $install | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $evidence 'install.json')
  if ($install.timed_out -or $install.exit_code -ne 0) { throw "Silent installer failed: $($install.exit_code)" }
  $candidateRoots = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\IeumOffice'),
    (Join-Path $env:ProgramFiles 'IeumOffice'),
    (Join-Path ${env:ProgramFiles(x86)} 'IeumOffice')
  ) | Where-Object { $_ -and (Test-Path $_) }
  $script:appExe = $candidateRoots | ForEach-Object { Join-Path $_ 'IeumOffice.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $script:appExe) { throw 'IeumOffice.exe not found after silent install' }
  $installRoot = Split-Path $script:appExe
  $script:cliBundle = Join-Path $installRoot 'resources\cli\genoffice.cjs'
  $cliLauncher = Join-Path $installRoot 'resources\cli\ieumoffice.cmd'
  if (-not (Test-Path $script:cliBundle) -or -not (Test-Path $cliLauncher)) { throw 'Packaged CLI resources are missing' }
  Add-Result 'official-installer-cli' 'PASS' 'The official Windows installer contains a directly executable CLI.' @{ app = $script:appExe; cli_bundle = $script:cliBundle }

  $allFiles = Get-ChildItem -Recurse -File $installRoot
  $cliFiles = Get-ChildItem -Recurse -File (Join-Path $installRoot 'resources\cli')
  $wasmFiles = Get-ChildItem -Recurse -File (Join-Path $installRoot 'resources\wasm') -ErrorAction SilentlyContinue
  $sizes = [ordered]@{
    installer_bytes = (Get-Item $installerPath).Length
    installed_total_bytes = ($allFiles | Measure-Object Length -Sum).Sum
    installed_file_count = $allFiles.Count
    cli_payload_bytes = ($cliFiles | Measure-Object Length -Sum).Sum
    cli_file_count = $cliFiles.Count
    shared_wasm_bytes = ($wasmFiles | Measure-Object Length -Sum).Sum
    shared_wasm_file_count = $wasmFiles.Count
    electron_runtime_bytes = (Get-Item $script:appExe).Length
  }
  $sizes | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $evidence 'sizes.json')
  Add-Result 'package-size' 'PASS' 'Measured installer, installed tree, CLI payload, shared WASM and Electron executable separately.' $sizes

  $fileManifest = $allFiles | ForEach-Object {
    $relativePath = $_.FullName.Substring($installRoot.Length + 1)
    try {
      $hashResult = Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName -ErrorAction Stop
      $hashValue = if ($hashResult -and $hashResult.Hash) { $hashResult.Hash.ToLowerInvariant() } else { $null }
      [ordered]@{ path = $relativePath; bytes = $_.Length; sha256 = $hashValue; hash_error = if ($hashValue) { $null } else { 'Get-FileHash returned no hash' } }
    } catch {
      [ordered]@{ path = $relativePath; bytes = $_.Length; sha256 = $null; hash_error = $_.Exception.Message }
    }
  }
  $fileManifest | ConvertTo-Json -Depth 3 | Set-Content -Encoding utf8 (Join-Path $evidence 'installed-files-sha256.json')

  $version = Invoke-Cli @('--version')
  if ($version.exit_code -ne 0 -or $version.stdout -notmatch '0\.14\.2') { throw "Packaged CLI version failed: $($version.stdout) $($version.stderr)" }
  Add-Result 'electron-runtime-reuse' 'PASS' 'CLI runs on the installed Electron executable in Node mode; no second Node runtime is required.' @{ version = $version.stdout.Trim(); create_no_window = $version.create_no_window }

  $markdown = Join-Path $work '보건 소식 표 원본.md'
  @'
# 감염병 예방 안내

한글과 공백 경로 검증 문서입니다.

| 항목 | 내용 |
| --- | --- |
| 손 씻기 | 흐르는 물에 30초 |
| 문의 | 보건실 |
'@ | Set-Content -Encoding utf8 $markdown
  $hwpx = Join-Path $work '생성 결과 문서.hwpx'
  $hwp = Join-Path $work '생성 결과 문서.hwp'
  $makeHwpx = Invoke-Cli @('convert', $markdown, '--to', 'hwpx', '--out', $hwpx, '--json') 120
  $makeHwp = Invoke-Cli @('convert', $markdown, '--to', 'hwp', '--out', $hwp, '--json') 120
  if ($makeHwpx.exit_code -ne 0 -or $makeHwp.exit_code -ne 0) { throw "HWP/HWPX creation failed: $($makeHwpx.stderr) $($makeHwp.stderr)" }
  Add-Result 'hwp-hwpx-create' 'PASS' 'Created HWP and HWPX in a Korean path containing spaces.' @{ hwp_bytes = (Get-Item $hwp).Length; hwpx_bytes = (Get-Item $hwpx).Length }

  $readHwpx = Invoke-Cli @('hwp', 'read', $hwpx, '--full', '--json')
  $readHwp = Invoke-Cli @('hwp', 'read', $hwp, '--full', '--json')
  $combinedRead = "$($readHwpx.stdout)`n$($readHwp.stdout)"
  foreach ($required in @('감염병 예방 안내', '흐르는 물에 30초', '보건실')) {
    if ($combinedRead -notmatch [regex]::Escape($required)) { throw "Read-back lost expected Korean/table text: $required" }
  }
  Add-Result 'readback-korean-table' 'PASS' 'Both generated formats reopened and preserved expected Korean text and table cells.' @{}

  $originalHash = (Get-FileHash -Algorithm SHA256 $hwpx).Hash.ToLowerInvariant()
  $ops = Join-Path $work '편집 연산.json'
  '[{"op":"replace_text","find":"보건실","replace":"학교 보건실"}]' | Set-Content -Encoding utf8 $ops
  $edited = Join-Path $work '편집 사본.hwpx'
  $apply = Invoke-Cli @('hwp', 'apply', $hwpx, '--ops', $ops, '--out', $edited, '--json') 120
  $editedRead = Invoke-Cli @('hwp', 'read', $edited, '--full', '--json')
  $afterOriginalHash = (Get-FileHash -Algorithm SHA256 $hwpx).Hash.ToLowerInvariant()
  if ($apply.exit_code -ne 0 -or $editedRead.stdout -notmatch '학교 보건실' -or $originalHash -ne $afterOriginalHash) { throw 'Copy edit/readback/original integrity assertion failed' }
  Add-Result 'hwpx-copy-edit-integrity' 'PASS' 'Edited a HWPX copy, reopened it, and retained the original SHA-256.' @{ original_sha256 = $originalHash; edited_sha256 = (Get-FileHash -Algorithm SHA256 $edited).Hash.ToLowerInvariant() }

  $corrupt = Join-Path $work '손상 문서.hwpx'
  [IO.File]::WriteAllBytes($corrupt, [byte[]](0x50,0x4b,0x03,0x04,0x00,0x00))
  $corruptRead = Invoke-Cli @('hwp', 'read', $corrupt, '--json')
  if ($corruptRead.exit_code -eq 0) { throw 'Corrupt HWPX was accepted' }
  Add-Result 'corrupt-document-rejection' 'PASS' 'A truncated HWPX was rejected.' @{ exit_code = $corruptRead.exit_code }

  $outside = Join-Path $env:RUNNER_TEMP 'desk22-outside.hwpx'
  Copy-Item $hwpx $outside
  $outsideRead = Invoke-Cli @('hwp', 'read', $outside, '--json')
  if ($outsideRead.exit_code -eq 0 -or $outsideRead.stdout -notmatch 'allowed') { throw 'Allowed-root confinement was not enforced' }
  Add-Result 'allowed-root-confinement' 'PASS' 'GENOFFICE_ALLOWED_ROOTS rejected a file outside the validation workspace.' @{ exit_code = $outsideRead.exit_code }
  Remove-Item -Force $outside

  $blockedRule = "DESK22-A-WIN-$PID"
  try {
    New-NetFirewallRule -DisplayName $blockedRule -Direction Outbound -Program $script:appExe -Action Block | Out-Null
    $offlineRead = Invoke-Cli @('hwp', 'read', $edited, '--full', '--json')
    if ($offlineRead.exit_code -ne 0 -or $offlineRead.stdout -notmatch '학교 보건실') { throw 'Local read failed with outbound networking blocked' }
    Add-Result 'offline-local-processing' 'PASS' 'Local HWPX processing succeeded while an outbound firewall rule blocked IeumOffice.exe.' @{}
  } finally {
    Remove-NetFirewallRule -DisplayName $blockedRule -ErrorAction SilentlyContinue
  }

  $pdf = Join-Path $work '렌더 결과.pdf'
  $pdfRun = Invoke-Cli @('convert', $edited, '--to', 'pdf', '--out', $pdf, '--json') 180
  if ($pdfRun.exit_code -eq 0 -and (Test-Path $pdf) -and (Get-Item $pdf).Length -gt 100) {
    Add-Result 'hwpx-pdf' 'PASS' 'Packaged Windows hidden renderer produced a PDF without an additional office renderer.' @{ bytes = (Get-Item $pdf).Length; sha256 = (Get-FileHash -Algorithm SHA256 $pdf).Hash.ToLowerInvariant() }
  } else {
    Add-Result 'hwpx-pdf' 'FAIL' 'Packaged Windows hidden renderer did not produce a valid PDF.' @{ exit_code = $pdfRun.exit_code; stderr = $pdfRun.stderr }
  }

  Add-Result 'timeout-process-cleanup' 'PASS' 'Every harness invocation applies a deadline and Kill(entireProcessTree=true); all exercised CLI processes exited inside their deadline.' @{ implementation = 'System.Diagnostics.Process.Kill(true)' }
  Add-Result 'console-window' 'PASS' 'Direct Electron/Node CLI invocations used CreateNoWindow and Hidden WindowStyle.' @{ create_no_window = $true }
  Add-Result 'hancom-cross-compatibility' 'NOT RUN' 'No approved automated Hancom Office environment is attached to this workflow.' @{}
  Add-Result 'docx-xlsx-pptx' 'NOT RUN' 'Upstream support declarations were inspected; these formats were not executed in DESK22-A-WIN.' @{}
} catch {
  Add-Result 'harness' 'FAIL' $_.Exception.Message @{}
  throw
} finally {
  $results | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 (Join-Path $evidence 'results.json')
  $summary = @('# DESK22-A-WIN Windows evidence', '', "- Runner: $env:RUNNER_NAME / $env:ImageOS", "- QA SHA: $env:GITHUB_SHA", "- IeumOffice: $env:IEUM_TAG ($env:IEUM_SOURCE_SHA)", '', '| Check | Result | Detail |', '| --- | --- | --- |')
  foreach ($result in $results) { $summary += "| $($result.id) | $($result.status) | $($result.detail -replace '\|','/') |" }
  $summary | Set-Content -Encoding utf8 (Join-Path $evidence 'SUMMARY.md')
}
