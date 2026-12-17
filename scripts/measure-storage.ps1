# Read-only Windows storage and memory snapshot. PowerShell 5.1+.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$os = Get-CimInstance Win32_OperatingSystem
$drives = foreach ($letter in @('C:','F:')) {
  $d = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$letter'" -ErrorAction SilentlyContinue
  if ($null -ne $d) {
    [pscustomobject]@{
      Drive = $letter
      FreeGiB = [math]::Round(($d.FreeSpace / 1GB), 2)
      TotalGiB = [math]::Round(($d.Size / 1GB), 2)
      FreePercent = [math]::Round((100 * $d.FreeSpace / $d.Size), 1)
    }
  }
}
$root = [Environment]::GetEnvironmentVariable('BOGUNON_BUILD_ROOT','User')
$active = @(Get-Process cargo,rustc,electron,vitest -ErrorAction SilentlyContinue | Select-Object ProcessName,Id)
[pscustomobject]@{
  Timestamp = (Get-Date).ToString('o')
  Drives = @($drives)
  AvailableRamGiB = [math]::Round(($os.FreePhysicalMemory * 1KB / 1GB), 2)
  TotalRamGiB = [math]::Round(($os.TotalVisibleMemorySize * 1KB / 1GB), 2)
  UserBuildRoot = $root
  ProcessBuildRoot = $env:BOGUNON_BUILD_ROOT
  ProcessCargoTargetDir = $env:CARGO_TARGET_DIR
  ActiveBuildProcesses = $active
} | ConvertTo-Json -Depth 5
