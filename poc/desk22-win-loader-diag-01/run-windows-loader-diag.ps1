# DESK22-WIN-LOADER-DIAG-01. Isolated source-only MSVC build and bounded synthetic test.
# No downloads, firewall/policy changes, privilege manipulation, or actual documents.
[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$WorkRoot,
  [string]$JsonOutput = 'WINDOWS-LOADER-DIAG-QA.actual.json'
)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$schema=[ordered]@{
  schema=1
  source='DESK22-WIN-LOADER-DIAG-01'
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
  gates=[ordered]@{S01='FAIL_PRIOR_NOT_RERUN';S02='NOT_RUN';S03='NOT_RUN';S04='NOT_RUN';S05='NOT_RUN';S06='NOT_RUN';S07='BLOCKED_PENDING_ACTUAL_STANDARD_USER';S08='NOT_RUN';S09='NOT_RUN';S10='NOT_RUN'}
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
  $build=Join-Path $resolved ('desk22-win-loader-build-'+[Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $build -ErrorAction Stop | Out-Null
  $sourcePath=Join-Path $PSScriptRoot 'windows-loader-diag.cpp'
  $exe=Join-Path $build 'windows-loader-diag.exe'
  $obj=Join-Path $build 'windows-loader-diag.obj'
  $schema.actual.nativeSourceSha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $sourcePath).Hash.ToLowerInvariant()
  # Installed MSVC only. Compile binary matrix and static import tables in unique build.
  $minSource=Join-Path $PSScriptRoot 'loader-entry-min.c'
  $crtExe=Join-Path $build 'loader-entry-crt.exe'
  $crtObj=Join-Path $build 'loader-entry-crt.obj'
  $minExe=Join-Path $build 'loader-entry-nocrt.exe'
  $minObj=Join-Path $build 'loader-entry-nocrt.obj'
  $schema.actual.minSourceSha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $minSource).Hash.ToLowerInvariant()
  $vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if(-not (Test-Path -LiteralPath $vswhere -PathType Leaf)){throw 'MSVC toolchain unavailable; no install attempted'}
  $vsPath=& $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  if(-not $vsPath){throw 'MSVC build tools unavailable; no install attempted'}
  $vcvars=Join-Path ($vsPath | Select-Object -First 1) 'VC\Auxiliary\Build\vcvars64.bat'
  if(-not (Test-Path -LiteralPath $vcvars -PathType Leaf)){throw 'vcvars64 not available'}
  if(@($vcvars,$sourcePath,$minSource,$build) | Where-Object {$_ -match '[&|<>^%!\r\n"]'}) { throw 'Unsupported special chars in toolchain paths' }
  $cmdFile=Join-Path $build 'compile.cmd'
  @(
    '@echo off',
    ('call "'+$vcvars+'" >nul'),
    'if errorlevel 1 exit /b 1',
    ('cd /d "'+$build+'"'),
    'if errorlevel 1 exit /b 1',
    ('cl.exe /nologo /std:c++17 /EHsc /utf-8 /MT /W4 /DUNICODE /D_UNICODE /Fo"'+$obj+'" /Fe"'+$exe+'" "'+$sourcePath+'"'),
    'if errorlevel 1 exit /b 1',
    ('cl.exe /nologo /TC /MT /W4 /DDESK22_CRT_CONTROL /Fo"'+$crtObj+'" /Fe"'+$crtExe+'" "'+$minSource+'"'),
    'if errorlevel 1 exit /b 1',
    ('cl.exe /nologo /TC /c /GS- /Zl /Oi- /W4 /Fo"'+$minObj+'" "'+$minSource+'"'),
    'if errorlevel 1 exit /b 1',
    ('link.exe /nologo /NODEFAULTLIB /ENTRY:LoaderEntry /SUBSYSTEM:CONSOLE /MACHINE:X64 /DYNAMICBASE /NXCOMPAT /OUT:"'+$minExe+'" "'+$minObj+'" kernel32.lib'),
    'if errorlevel 1 exit /b 1',
    ('dumpbin.exe /IMPORTS "'+$exe+'" > original.imports.txt'),
    'if errorlevel 1 exit /b 1',
    ('dumpbin.exe /IMPORTS "'+$crtExe+'" > crt-min.imports.txt'),
    'if errorlevel 1 exit /b 1',
    ('dumpbin.exe /IMPORTS "'+$minExe+'" > nocrt-min.imports.txt'),
    'exit /b %errorlevel%'
  ) | Set-Content -LiteralPath $cmdFile -Encoding ASCII
  $buildLog=& $env:ComSpec /d /c ('"'+$cmdFile+'"') 2>&1 | Out-String
  $compilerExit=$LASTEXITCODE
  $schema.actual.compilerExit=$compilerExit
  $schema.actual.compilerDiagnostics=$buildLog.Substring(0,[Math]::Min(8000,$buildLog.Length))
  if($compilerExit -ne 0 -or @(@($exe,$crtExe,$minExe) | Where-Object {-not (Test-Path -LiteralPath $_ -PathType Leaf)}).Count -ne 0){
    $schema.runStatus='BLOCKED_BUILD'
    throw 'Native build/import inspection failed'
  }
  $schema.actual.binaries=[ordered]@{}
  foreach($spec in @(
      @('original',$exe,'original.imports.txt'),
      @('crtMin',$crtExe,'crt-min.imports.txt'),
      @('noCrtMin',$minExe,'nocrt-min.imports.txt')
  )){
    $imp=Join-Path $build $spec[2]
    $raw=Get-Content -LiteralPath $imp -Raw
    $dlls=@([regex]::Matches($raw,'(?im)^\s+([A-Za-z0-9_.-]+\.dll)\s*$') | ForEach-Object {$_.Groups[1].Value.ToLowerInvariant()} | Sort-Object -Unique)
    $api=@([regex]::Matches($raw,'(?im)^\s+[0-9A-F]+\s+([A-Za-z_][A-Za-z0-9_@?.]*)\s*$') | ForEach-Object {$_.Groups[1].Value} | Sort-Object -Unique)
    $schema.actual.binaries[$spec[0]]=[ordered]@{
      sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $spec[1]).Hash.ToLowerInvariant()
      bytes=(Get-Item -LiteralPath $spec[1]).Length
      importReportSha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $imp).Hash.ToLowerInvariant()
      importedDlls=$dlls
      importedApiNames=$api
      importApiCount=$api.Count
      delayLoadHeading=($raw -match '(?i)delay load imports')
    }
  }
  if($schema.actual.binaries.noCrtMin.importedDlls.Count -ne 1 -or $schema.actual.binaries.noCrtMin.importedDlls[0] -ne 'kernel32.dll' -or $schema.actual.binaries.noCrtMin.importedApiCount -lt 1){throw 'CRT-free import table did not verify kernel32-only dependency'}
  $schema.actual.exeSha256=$schema.actual.binaries.original.sha256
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
  if($schema.actual.probeExitCode -ne 0 -or -not $schema.actual.native.tests){throw 'Native JSON missing test identities'}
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
  $schema.gates.S01='FAIL_PRIOR_NOT_RERUN'
  $schema.gates.S02='NOT_RUN'
  $schema.gates.S03='NOT_RUN'
  $schema.gates.S04=TestState @('S04_ACCESS_CONTRAST','LPAC_ORIGINAL_ENTRY','LPAC_ACCESS_ENTRY','S04_NETWORK_CONTROL','S04_CHILD_EXIT','S04_LOOPBACK_IPV4','S04_LOOPBACK_IPV6')
  $schema.gates.S05=TestState @('LPAC_ORIGINAL_ENTRY','LPAC_ACCESS_ENTRY','S05_FILE_PHASE_MARKER','S05_LOCAL_ACL','S05_OTHER_WORK')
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
    foreach($name in @('windows-loader-diag.exe','windows-loader-diag.obj','loader-entry-crt.exe','loader-entry-crt.obj','loader-entry-nocrt.exe','loader-entry-nocrt.obj','original.imports.txt','crt-min.imports.txt','nocrt-min.imports.txt','compile.cmd')){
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
  Write-Output 'DESK22_WINDOWS_LOADER_DIAG_QA_BEGIN'
  Write-Output $json
  Write-Output 'DESK22_WINDOWS_LOADER_DIAG_QA_END'
}
# This diagnostic command deliberately reports gate statuses in JSON; workflow checks its scope.
if($schema.runStatus -ne 'ACTUAL_WINDOWS_NARROW_POC'){exit 2}
if($schema.gates.S04 -ne 'POC_PASS_SCOPE_ONLY' -or $schema.gates.S05 -ne 'POC_PASS_SCOPE_ONLY' -or $schema.gates.S06 -ne 'POC_PASS_SCOPE_ONLY'){exit 1}
exit 0

