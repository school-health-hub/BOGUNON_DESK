[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Executable)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') { throw 'Disposable GitHub-hosted Windows runner only' }
$Executable = (Resolve-Path $Executable).Path
if ([IO.Path]::GetFileName($Executable) -cne 'school-health-desk.exe') { throw 'Unexpected product executable' }
$output = Join-Path (Get-Location) 'artifacts/beta25-dialog-native'
New-Item -ItemType Directory -Force -Path $output | Out-Null
$port = 9223
if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw 'QA CDP port is already occupied' }
$policy = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
$appName = 'school-health-desk.exe'
$key = Get-Item -LiteralPath $policy -ErrorAction SilentlyContinue
$keyExisted = $null -ne $key
$valueExisted = $keyExisted -and @($key.GetValueNames()).Contains($appName)
$oldValue = if ($valueExisted) { $key.GetValue($appName, $null, 'DoNotExpandEnvironmentNames') } else { $null }
$oldKind = if ($valueExisted) { $key.GetValueKind($appName) } else { $null }
$process = $null
try {
  New-Item -Path $policy -Force | Out-Null
  New-ItemProperty -LiteralPath $policy -Name $appName -Value "--remote-debugging-port=$port" -PropertyType String -Force | Out-Null
  $env:QA_EXECUTABLE = $Executable
  $process = Start-Process -FilePath $Executable -PassThru
  $deadline = [DateTime]::UtcNow.AddSeconds(30)
  do {
    $process.Refresh()
    if ($process.HasExited) { throw 'Product exited before WebView QA' }
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { break }
    Start-Sleep -Milliseconds 250
  } while ([DateTime]::UtcNow -lt $deadline)
  if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) { throw 'Owned product CDP listener did not start' }
  node scripts/qa/beta25-dialog-native.mjs "http://127.0.0.1:$port" $output
  if ($LASTEXITCODE -ne 0) { throw 'Windows product dialog probe failed' }
} finally {
  Remove-Item Env:QA_EXECUTABLE -ErrorAction SilentlyContinue
  if ($null -ne $process -and -not $process.HasExited) { taskkill /PID $process.Id /T /F | Out-Null }
  if ($valueExisted) { New-ItemProperty -LiteralPath $policy -Name $appName -Value $oldValue -PropertyType $oldKind -Force | Out-Null }
  else { Remove-ItemProperty -LiteralPath $policy -Name $appName -ErrorAction SilentlyContinue }
  if (-not $keyExisted) {
    $remaining = Get-Item -LiteralPath $policy -ErrorAction SilentlyContinue
    if ($null -ne $remaining -and $remaining.GetValueNames().Count -eq 0) { Remove-Item -LiteralPath $policy -ErrorAction SilentlyContinue }
  }
}
