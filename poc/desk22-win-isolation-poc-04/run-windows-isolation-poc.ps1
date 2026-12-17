# DESK22-WIN-ISOLATION-POC-04. Isolated source-only MSVC build and bounded synthetic test.
# No downloads, firewall/policy changes, privilege manipulation, or actual documents.
[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$WorkRoot,
  [string]$JsonOutput = 'WINDOWS-ISOLATION-QA.actual.json'
)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$schema=[ordered]@{
  schema=1
  source='DESK22-WIN-ISOLATION-POC-04'
  sourceSha=[ordered]@{
    R5='42e5a0c1e033a9ccc4daa4fd13dc3218f60042be'
    beta25='d231581a0072cc047e156544912ccbca40f967e2'
    integrationQA='2db12ff331c6d87442f9d9328e1490eb517c8559'
  }
  runStatus='NOT_RUN'
  engineIncluded=$false
  engineActualRuntime='NOT_RUN'
  productMutation=$false
  osPolicyMutation=$false
  externalNetworkProbes=$false
  cGuardianMinimumFreeBytes=10737418240
  actual=[ordered]@{}
  gates=[ordered]@{S01='NOT_RUN';S02='NOT_RUN';S03='NOT_RUN';S04='NOT_RUN';S05='NOT_RUN';S06='NOT_RUN';S07='NOT_RUN';S08='NOT_RUN';S09='NOT_RUN';S10='NOT_RUN'}
}
$build=$null
try {
  if ($env:OS -ne 'Windows_NT') { throw 'Windows required' }
  $schema.actual.osVersion=[Environment]::OSVersion.Version.ToString()
  $schema.actual.is64BitOS=[Environment]::Is64BitOperatingSystem
  $schema.actual.is64BitProcess=[Environment]::Is64BitProcess
  $resolved=(Get-Item -LiteralPath $WorkRoot -ErrorAction Stop).FullName
  $drive=[System.IO.Path]::GetPathRoot($resolved)
  if ($resolved -eq $drive -or $drive -notmatch '^[A-Za-z]:\\$' -or $resolved -match '\\(Windows|Program Files(?: \(x86\))?|ProgramData)(?:\\|$)') { throw 'Local scratch subdirectory required; not a drive root or system directory' }
  $current=Get-Item -LiteralPath $resolved
  while($current) {
    if(($current.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'Reparse ancestor blocked' }
    $current=$current.Parent
  }
  $di=[System.IO.DriveInfo]::new($drive)
  $schema.actual.availableFreeBytes=[int64]$di.AvailableFreeSpace
  $schema.actual.filesystem=$di.DriveFormat
  if($di.DriveFormat -ne 'NTFS' -or $di.DriveType -ne [IO.DriveType]::Fixed -or $di.AvailableFreeSpace -lt 10737418240) { throw 'C Guardian: local fixed NTFS volume with >=10 GiB free required' }
  $build=Join-Path $resolved ('desk22-win-poc-build-'+[Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $build -ErrorAction Stop | Out-Null
  $sourcePath=Join-Path $PSScriptRoot 'windows-isolation-poc.cpp'
  $exe=Join-Path $build 'windows-isolation-poc.exe'
  $obj=Join-Path $build 'windows-isolation-poc.obj'
  $schema.actual.nativeSourceSha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $sourcePath).Hash.ToLowerInvariant()
  # Invoke only an already installed MSVC toolchain. No downloads/install/admin.
  $cl=Get-Command cl.exe -ErrorAction SilentlyContinue
  if($cl) {
    $compiler=$cl.Source
    $buildLog=& $compiler /nologo /std:c++17 /EHsc /utf-8 /MT /W4 /DUNICODE /D_UNICODE /Fo"$obj" /Fe"$exe" "$sourcePath" 2>&1 | Out-String
    $compilerExit=$LASTEXITCODE
  } else {
    $vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
    if(-not (Test-Path -LiteralPath $vswhere -PathType Leaf)){throw 'MSVC toolchain unavailable; no install attempted'}
    $vsPath=& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if(-not $vsPath){throw 'MSVC build tools unavailable; no install attempted'}
    $vcvars=Join-Path ($vsPath | Select-Object -First 1) 'VC\Auxiliary\Build\vcvars64.bat'
    if(-not (Test-Path -LiteralPath $vcvars -PathType Leaf)){throw 'vcvars64 not available'}
    # All paths are local preselected workspace / installed toolchain paths; command line only fixed compiler arguments.
    # There is no shell invocation of engine/test input and no engine in this probe.
    if(@($vcvars,$sourcePath,$obj,$exe) | Where-Object {$_ -match '[&|<>^%!\r\n"]'}) { throw 'Unsupported special chars in toolchain paths' }
    $cmdFile=Join-Path $build 'compile.cmd'
    @(
      '@echo off',
      ('call "'+$vcvars+'" >nul'),
      'if errorlevel 1 exit /b 1',
      ('cl.exe /nologo /std:c++17 /EHsc /utf-8 /MT /W4 /DUNICODE /D_UNICODE /Fo"'+$obj+'" /Fe"'+$exe+'" "'+$sourcePath+'"'),
      'exit /b %errorlevel%'
    ) | Set-Content -LiteralPath $cmdFile -Encoding ASCII
    $buildLog=& $env:ComSpec /d /c ('"'+$cmdFile+'"') 2>&1 | Out-String
    $compilerExit=$LASTEXITCODE
  }
  $schema.actual.compilerExit=$compilerExit
  if($compilerExit -ne 0 -or -not (Test-Path -LiteralPath $exe -PathType Leaf)){
    $schema.runStatus='BLOCKED_BUILD'
    # Retain compiler messages as bounded synthetic source diagnostics.
    $schema.actual.compilerDiagnostics=$buildLog.Substring(0,[Math]::Min(12000,$buildLog.Length))
    throw 'Native build failed'
  }
  $schema.actual.exeSha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash.ToLowerInvariant()
  $schema.actual.compilerDiagnostics=$buildLog.Substring(0,[Math]::Min(12000,$buildLog.Length))
  $p=New-Object System.Diagnostics.Process
  $p.StartInfo.FileName=$exe
  $p.StartInfo.Arguments='--synthetic-work-root "'+$build+'"'
  $p.StartInfo.WorkingDirectory=$build
  $p.StartInfo.UseShellExecute=$false
  $p.StartInfo.CreateNoWindow=$true
  $p.StartInfo.RedirectStandardOutput=$true
  $p.StartInfo.RedirectStandardError=$true
  # Never give native POC inherited API tokens or other secrets.
  $p.StartInfo.EnvironmentVariables.Clear()
  $p.StartInfo.EnvironmentVariables['SystemRoot']=$env:SystemRoot
  $p.StartInfo.EnvironmentVariables['WINDIR']=$env:WINDIR
  $p.StartInfo.EnvironmentVariables['TEMP']=$build
  $p.StartInfo.EnvironmentVariables['TMP']=$build
  if(-not $p.Start()){throw 'Native probe could not start'}
  $stdoutTask=$p.StandardOutput.ReadToEndAsync()
  $stderrTask=$p.StandardError.ReadToEndAsync()
  if(-not $p.WaitForExit(90000)){
    # A timeout is not a cleanup PASS. Only terminate the owned probe, no global taskkill.
    try { $p.Kill() } catch {}
    $null=$p.WaitForExit(5000)
    $schema.runStatus='BLOCKED_NATIVE_TIMEOUT'
    throw 'Native probe exceeded 90-second external deadline; residual descendant check not proven'
  }
  if(-not $stdoutTask.Wait(5000) -or -not $stderrTask.Wait(5000)) {throw 'Native result pipe timeout'}
  $schema.actual.probeExitCode=$p.ExitCode
  $out=$stdoutTask.Result
  if([string]::IsNullOrWhiteSpace($out)){throw 'Native probe emitted no JSON'}
  $schema.actual.native=$out | ConvertFrom-Json
  $schema.actual.stderrLength=$stderrTask.Result.Length
  if(-not $schema.actual.native.tests){throw 'Native JSON missing test identities'}
  $schema.runStatus='ACTUAL_WINDOWS_NARROW_POC'
  $ids=@{}
  foreach($test in $schema.actual.native.tests){
    if($ids.ContainsKey($test.id)){throw 'Duplicate native test identity'}
    $ids.Add($test.id,$test.status)
  }
  function TestAll([string[]]$names) { foreach($n in $names){if(-not $ids.ContainsKey($n) -or $ids[$n] -ne 'PASS'){return $false}}return $true }
  function TestState([string[]]$names) {
    foreach($n in $names){if($ids.ContainsKey($n) -and $ids[$n] -eq 'FAIL'){return 'FAIL'}}
    if(TestAll $names){return 'POC_PASS_SCOPE_ONLY'}
    return 'BLOCKED'
  }
  $schema.gates.S01=TestState @('S01_POSITIVE_CONTROL','S01_PROCESS_COMMIT_CAP','S01_JOB_COMMIT_CAP','S01_ACTIVE_PROCESS_CAP','S01_ACTIVE_POSITIVE_CONTROL','S01_CONCURRENT_JOB','S01_CONCURRENT_ALLOCATION_0','S01_CONCURRENT_ALLOCATION_1')
  $schema.gates.S02=TestState @('S02_JOB_CLOSE','S02_OWNER_FORCED_EXIT')
  $schema.gates.S03=TestState @('S03_HANDLE_SNAPSHOT','S03_PARENT_RENAME','S03_LEAF_RENAME','S03_NO_CLOBBER','S03_REPARSE_JUNCTION','S03_HARD_LINK')
  $schema.gates.S04=TestState @('S04_ACCESS_CONTRAST','S04_NETWORK_CONTROL','S04_CHILD_EXIT','S04_S05_TOKEN','S04_LOOPBACK_IPV4','S04_LOOPBACK_IPV6')
  $schema.gates.S05=TestState @('S04_S05_TOKEN','S05_LOCAL_ACL','S05_OTHER_WORK')
  $schema.gates.S06=TestState @('S06_PROFILE_CLEANUP','S06_SYNTHETIC_CLEANUP')
  $schema.gates.S07=TestState @('S07_STANDARD_USER')
  if(-not $schema.actual.native.standardUser){$schema.gates.S07='BLOCKED_NOT_STANDARD_USER'}
  # S08-S10 never promoted from this narrow synthetic run.
} catch {
  if($schema.runStatus -eq 'NOT_RUN'){$schema.runStatus='BLOCKED_PRECHECK'}
  $schema.actual.error=$_.Exception.Message
} finally {
  # Do not recursive-delete a failed/stale fixture or unexpected file.
  if($build) {
    foreach($name in @('windows-isolation-poc.exe','windows-isolation-poc.obj','compile.cmd')){
      $file=Join-Path $build $name
      if(Test-Path -LiteralPath $file -PathType Leaf) {
        $item=Get-Item -LiteralPath $file -Force
        if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0){Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue}
      }
    }
    $rest=@(Get-ChildItem -LiteralPath $build -Force -ErrorAction SilentlyContinue)
    $schema.actual.buildDirectoryResidualCount=$rest.Count
    if($rest.Count -eq 0){Remove-Item -LiteralPath $build -ErrorAction SilentlyContinue}
  }
  $schema.releaseDecision='BLOCKED'
  $schema.note='Native synthetic POC is not Electron/IeumOffice parity or production Windows security/release evidence. Even POC_PASS_SCOPE_ONLY requires standard-user and production integration follow-up. External DNS/LAN/SMB prohibited in this run.'
  $json=$schema | ConvertTo-Json -Depth 12
  Set-Content -LiteralPath $JsonOutput -Value $json -Encoding UTF8
  Write-Output 'DESK22_WINDOWS_ISOLATION_QA_BEGIN'
  Write-Output $json
  Write-Output 'DESK22_WINDOWS_ISOLATION_QA_END'
}
# This diagnostic command deliberately reports gate statuses in JSON; workflow checks its scope.
if($schema.runStatus -ne 'ACTUAL_WINDOWS_NARROW_POC'){exit 2}
exit 0
