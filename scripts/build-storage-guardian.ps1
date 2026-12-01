param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('SourceGit', 'StaticWeb', 'ExistingApp', 'DesktopApp', 'LimitedAsar', 'Dependencies', 'TypeScriptLint', 'UnitTest', 'WebBuild', 'BrowserGui', 'FirebaseEmulator', 'CargoBuild', 'MultiBrowserGui', 'ElectronPackage')]
  [string]$Task
)

$ErrorActionPreference = 'Stop'

$minimumRamGiB = @{
  SourceGit = 0.0
  StaticWeb = 0.0
  ExistingApp = 0.0
  DesktopApp = 0.75
  LimitedAsar = 0.75
  Dependencies = 1.0
  TypeScriptLint = 0.75
  UnitTest = 0.75
  WebBuild = 1.0
  BrowserGui = 1.5
  FirebaseEmulator = 2.0
  CargoBuild = 2.5
  MultiBrowserGui = 3.0
  ElectronPackage = 4.0
}

$buildTasks = @('WebBuild', 'CargoBuild', 'ElectronPackage')
$os = Get-CimInstance Win32_OperatingSystem
$availableRamGiB = [double]$os.FreePhysicalMemory / 1MB
$memory = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory -ErrorAction SilentlyContinue
$freeCommitGiB = if ($null -ne $memory -and $memory.CommitLimit -gt 0) {
  ([double]$memory.CommitLimit - [double]$memory.CommittedBytes) / 1GB
} else {
  $null
}
$pagesPerSecond = if ($null -ne $memory) { $memory.PagesPersec } else { $null }
$drives = @{}
foreach ($name in @('C', 'F')) {
  $drive = Get-PSDrive -Name $name -ErrorAction Stop
  $drives[$name] = [double]$drive.Free / 1GB
}

$reasons = @()
if ($availableRamGiB -lt $minimumRamGiB[$Task]) {
  $reasons += "RAM $([math]::Round($availableRamGiB, 2)) GiB < $($minimumRamGiB[$Task]) GiB"
}
if ($Task -in $buildTasks) {
  if ($drives.C -lt 10) { $reasons += "C: $([math]::Round($drives.C, 2)) GiB < 10 GiB" }
  if ($drives.F -lt 30) { $reasons += "F: $([math]::Round($drives.F, 2)) GiB < 30 GiB" }
}

$result = [ordered]@{
  task = $Task
  status = if ($reasons.Count -eq 0) { 'GO' } else { 'HOLD' }
  minimumRamGiB = $minimumRamGiB[$Task]
  availableRamGiB = [math]::Round($availableRamGiB, 2)
  freeCommitGiB = if ($null -ne $freeCommitGiB) { [math]::Round($freeCommitGiB, 2) } else { $null }
  pagesPerSecond = $pagesPerSecond
  cFreeGiB = [math]::Round($drives.C, 2)
  fFreeGiB = [math]::Round($drives.F, 2)
  reasons = $reasons
}
$result | ConvertTo-Json -Depth 3
if ($reasons.Count -gt 0) { exit 2 }
