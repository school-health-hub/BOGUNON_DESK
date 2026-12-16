$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$dir=Join-Path $env:RUNNER_TEMP "restart-$env:GITHUB_RUN_ID"
New-Item -ItemType Directory $dir | Out-Null
$helper=(Resolve-Path build/update-helper/bogunon-update-helper.exe).Path
$env:BOGUNON_UPDATE_APP="$dir/unlaunchable.exe"
$env:BOGUNON_UPDATE_CURRENT='2.0.0-beta.25'
$env:BOGUNON_UPDATE_PARENT='2147483647'
$env:BOGUNON_UPDATE_INSTALLER="$dir/setup.exe"
# Valid version resource but a DLL cannot be launched as the updated program.
Copy-Item "$env:SystemRoot/System32/version.dll" $env:BOGUNON_UPDATE_APP
$env:BOGUNON_UPDATE_VERSION=(Get-Item $env:BOGUNON_UPDATE_APP).VersionInfo.FileVersion
'class Setup { static void Main(){if(System.Environment.GetEnvironmentVariable("QA_WAIT")=="yes") System.Threading.Thread.Sleep(1260000);} }' | Set-Content "$dir/test.cs"
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /target:winexe "/out:$dir/setup.exe" "$dir/test.cs"
if($LASTEXITCODE){throw 'Fixture compilation failed'}
$env:BOGUNON_UPDATE_SIZE=(Get-Item $env:BOGUNON_UPDATE_INSTALLER).Length
$env:BOGUNON_UPDATE_SHA256=(Get-FileHash $env:BOGUNON_UPDATE_INSTALLER).Hash.ToLowerInvariant()
foreach($case in 'restart-failed','installer-timeout'){
  $env:BOGUNON_UPDATE_RESULT="$dir/$case.txt"
  $limit=15
  if($case -eq 'installer-timeout'){$env:QA_WAIT='yes';$limit=1220}
  $child=Start-Process $helper -PassThru
  $clock=[Diagnostics.Stopwatch]::StartNew()
  do{
    Start-Sleep -Milliseconds 300
    $phase=Get-Content $env:BOGUNON_UPDATE_RESULT -Raw -ErrorAction SilentlyContinue
  }until($phase -eq $case -or $clock.Elapsed.TotalSeconds -gt $limit -or $child.HasExited)
  if($phase -ne $case){throw "Unexpected receipt $phase for $case"}
  if($case -eq 'installer-timeout'){
    if($clock.Elapsed.TotalSeconds -lt 1200 -or !(Get-Process setup | Where-Object Path -EQ $env:BOGUNON_UPDATE_INSTALLER)){throw 'Early timeout or installer terminated'}
  }
  Start-Sleep -Milliseconds 500
  $child.Refresh()
  if(!$child.CloseMainWindow() -or !$child.WaitForExit(5000)){throw 'No responsive error UI'}
  Write-Host "$case PASS after $($clock.Elapsed.TotalSeconds)s"
}
