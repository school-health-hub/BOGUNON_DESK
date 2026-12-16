$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$root=$env:RC_PRIVATE
$env:B25_OBSERVE='1'
$env:B22_BASE_VERSION='2.0.0-beta.24'
if($env:TRANSITION -eq 'first'){
$file=Join-Path $root 'previous-setup.exe'
Invoke-WebRequest -Uri 'https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.24/BOGUNON-DESK-Setup-2.0.0-beta.24-x64.exe' -OutFile $file
if((Get-FileHash -LiteralPath $file).Hash -ine 'aabf36193bcf1623dee58054fd842391377c3336b9e2a10d1e7eb6f193891bef'){throw 'Wrong published beta.24 installer'}
}else{
  $file=$env:B22_TARGET_NSIS
  $env:B22_BASE_VERSION='2.0.0-beta.25'
  $env:B22_TARGET_VERSION='2.0.0-beta.25.1'
  # Repackage only the isolated copy with QA version metadata.
  7z x $file "-o$root/outer" -y | Out-Null
  if($LASTEXITCODE){throw 'NSIS extraction failed'}
  $archive=@(Get-ChildItem "$root/outer" -Recurse -Filter '*.7z')
  if($archive.Count -ne 1){throw 'Expected one app archive'}
  7z x $archive[0].FullName "-o$root/private-app" -y | Out-Null
  if($LASTEXITCODE){throw 'App extraction failed'}
  node scripts/qa/beta25/version.mjs
  if($LASTEXITCODE){throw 'QA metadata failed'}
  $exe="$root/private-app/BOGUNON DESK.exe"
  & node_modules/electron-winstaller/vendor/rcedit.exe $exe --set-version-string FileVersion $env:B22_TARGET_VERSION --set-version-string ProductVersion $env:B22_TARGET_VERSION
  if($LASTEXITCODE -or (Get-Item $exe).VersionInfo.FileVersion -ne $env:B22_TARGET_VERSION){throw 'Private version mismatch'}
  npx --no-install electron-builder --config electron-p0/builder.json --prepackaged "$root/private-app" --win nsis --x64 --publish never
  if($LASTEXITCODE){throw 'Private NSIS failed'}
  $env:B22_TARGET_NSIS=(Resolve-Path "release-electron-p0/BOGUNON-DESK-Setup-$env:B22_TARGET_VERSION-x64.exe").Path
  $env:B22_TARGET_HASH=(Get-FileHash $env:B22_TARGET_NSIS).Hash
}
$dest=Join-Path $root 'in-place'
function Install-IsolatedNsis($installer){
  $proc=Start-Process $installer -ArgumentList @('/S',"/D=$dest") -WindowStyle Hidden -PassThru
  if(!$proc.WaitForExit(120000) -or $proc.ExitCode -ne 0){throw 'Isolated NSIS failed'}
  $app=Join-Path $dest 'BOGUNON DESK.exe'
  if(!(Test-Path -LiteralPath $app)){throw 'Installed executable missing'}
  return $app
}
$oldApp=Install-IsolatedNsis $file
  $profile=[Environment]::GetFolderPath([Environment+SpecialFolder]::ApplicationData)
  if(!$profile -or (Test-Path (Join-Path $profile 'BOGUNON-DESK-ELECTRON-P0'))){throw 'Disposable profile was not empty'}
  Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled True
  if(@(Get-NetFirewallProfile -PolicyStore ActiveStore|Where-Object {!$_.Enabled}).Count){throw 'Firewall protection unavailable'}
  $rule='B22 isolated installed app '+$env:GITHUB_RUN_ID
  New-NetFirewallRule -DisplayName $rule -Direction Outbound -Program $oldApp -Action Block -RemoteAddress Any|Out-Null
  if(!(Get-NetFirewallRule -PolicyStore ActiveStore -DisplayName $rule -ErrorAction Stop)){throw 'Outbound isolation unavailable'}
  $env:B22_INSTALLED_EXE=$oldApp
  $env:B22_RUNNER_PROFILE=$profile
$env:B22_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
$watch=Start-Process pwsh -ArgumentList '-NoProfile','-File','scripts/qa/beta25/watch.ps1' -WindowStyle Hidden -PassThru
for($i=0;$i -lt 150 -and !(Test-Path "$env:RC_EVIDENCE/ready.txt");$i++){Start-Sleep -Milliseconds 100}
if(!(Test-Path "$env:RC_EVIDENCE/ready.txt")){throw 'No observer'}
try{
  node scripts/qa/beta25/installed.mjs
  if($LASTEXITCODE){
    Get-ChildItem $root,$env:LOCALAPPDATA/Programs -Recurse -Filter 'BOGUNON DESK.exe' -ErrorAction SilentlyContinue | ForEach-Object {Write-Host "Found EXE $($_.FullName) version [$($_.VersionInfo.FileVersion)]"}
    Get-Content "$env:RC_EVIDENCE/NATIVE-UPDATE-E2E.json";throw 'Update failed'}
  Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
  $expected="$env:B22_TARGET_VERSION 업데이트를 마쳤어요!"
  $until=[DateTime]::UtcNow.AddSeconds(25)
  $confirmed=$false
  do {
    $processes=@(Get-Process -Name 'BOGUNON DESK' | Where-Object Path -EQ $oldApp)
    $desktop=[Windows.Automation.AutomationElement]::RootElement
    $tops=$desktop.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
    foreach($top in $tops){
      try{
        if($top.Current.ProcessId -notin $processes.Id -or $top.Current.IsOffscreen){continue}
        $items=$top.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
        foreach($item in $items){
          if($item.Current.Name -like "*$expected*" -and !$item.Current.IsOffscreen -and $item.Current.BoundingRectangle.Width -gt 0){
            $confirmed=$true
            Write-Host "Visible completion $expected HWND $($top.Current.NativeWindowHandle)"
            break
          }
        }
      }catch [Windows.Automation.ElementNotAvailableException]{continue}
      if($confirmed){break}
    }
    if(!$confirmed){Start-Sleep -Milliseconds 500}
  }until($confirmed -or [DateTime]::UtcNow -gt $until)
  if(!$confirmed){throw 'Visible Sudari completion not observed via UI Automation'}
}finally{
  Set-Content "$env:RC_EVIDENCE/done.txt" 'done'
  if(!$watch.WaitForExit(15000) -or $watch.ExitCode){throw 'Observer failed'}
  Get-Content "$env:RC_EVIDENCE/HWND.json"
}
$report=Get-Content "$env:RC_EVIDENCE/HWND.json" -Raw|ConvertFrom-Json
$report|ConvertTo-Json -Depth 6
if(!$report.samples -or !(Test-Path "$env:RC_EVIDENCE/installer-running.png")){throw 'No installation evidence'}
if($env:TRANSITION -eq 'next'){
  if(!$report.installSamples -or $report.withoutHelper){throw 'Missing helper during installation'}
  if($report.added -match 'Console|CASCADIA'){throw 'Console visible'}
  if(!($report.frames.'installer-running' -match 'BogunonUpdateHelperWindow')){throw 'No progress window'}
}
