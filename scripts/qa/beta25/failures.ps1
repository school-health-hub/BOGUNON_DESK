$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable Windows only'}
$dir=Join-Path $env:RUNNER_TEMP "helper-$env:GITHUB_RUN_ID"
New-Item -ItemType Directory $dir | Out-Null
$helper=(Resolve-Path build/update-helper/bogunon-update-helper.exe).Path
$env:BOGUNON_UPDATE_APP="$dir/missing.exe"
$env:BOGUNON_UPDATE_CURRENT='2.0.0-beta.25'
$env:BOGUNON_UPDATE_VERSION='2.0.0-beta.25.1'
$env:BOGUNON_UPDATE_PARENT="$PID"
$env:BOGUNON_UPDATE_INSTALLER="$dir/setup.exe"
Copy-Item "$env:SystemRoot/System32/whoami.exe" $env:BOGUNON_UPDATE_INSTALLER
$env:BOGUNON_UPDATE_SIZE=(Get-Item $env:BOGUNON_UPDATE_INSTALLER).Length
$env:BOGUNON_UPDATE_SHA256=(Get-FileHash $env:BOGUNON_UPDATE_INSTALLER).Hash.ToLowerInvariant()
function Start-ProbeCase($name){
  $env:BOGUNON_UPDATE_RESULT="$dir/$name.txt"
  Start-Process $helper -PassThru
}
function Assert-Phase($name,$phase,$seconds){
  $limit=[DateTime]::UtcNow.AddSeconds($seconds)
  while([DateTime]::UtcNow -lt $limit){
    if([IO.File]::Exists("$dir/$name.txt") -and [IO.File]::ReadAllText("$dir/$name.txt") -eq $phase){Write-Host "$name $phase PASS";return}
    Start-Sleep -Milliseconds 100
  }
  throw "Missing $phase"
}
function Close-ProbeCase($child){
  $child.Refresh()
  if(!$child.MainWindowHandle -or !$child.CloseMainWindow() -or !$child.WaitForExit(5000)){throw 'Recovery UI missing or unresponsive'}
}
$waiter=Start-ProbeCase wait
Assert-Phase wait parent-wait 5
$duplicate=Start-ProbeCase duplicate
Assert-Phase duplicate duplicate-update 5
if(!$duplicate.WaitForExit(3000) -or $waiter.HasExited){throw 'Duplicate displaced active owner'}
Assert-Phase wait parent-timeout 125
Close-ProbeCase $waiter
$env:BOGUNON_UPDATE_PARENT='2147483647'
$failure=Start-ProbeCase failed
Assert-Phase failed installer-exit-failed 10
Close-ProbeCase $failure
$env:BOGUNON_UPDATE_SHA256='0'*64
$rejected=Start-ProbeCase rejected
Assert-Phase rejected rejected-hash 5
Close-ProbeCase $rejected
if(Test-Path $env:BOGUNON_UPDATE_APP){throw 'Unexpected app launch target'}
