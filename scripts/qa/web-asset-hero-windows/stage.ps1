param([ValidateSet('Prepare','Check')][string]$Mode)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or !$env:RC_PRIVATE -or !$env:FINAL02_INSTALL_EXE){throw 'Disposable approved Windows runner required'}
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
function Clear-KnownNotice {
  $root=[Windows.Automation.AutomationElement]::RootElement
  $windows=$root.FindAll([Windows.Automation.TreeScope]::Children,[Windows.Automation.Condition]::TrueCondition)
  $dismissed=0
  foreach($win in $windows){
    if($win.Current.Name -ne 'System Properties' -or $win.Current.IsOffscreen){continue}
    $all=$win.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
    $paging=@($all|Where-Object {$_.Current.Name -match 'Windows created a temporary paging file'})
    if(!$paging.Count){throw 'Different System Properties window blocks the capture'}
    $ok=@($all|Where-Object {$_.Current.Name -eq 'OK' -and $_.Current.ControlType -eq [Windows.Automation.ControlType]::Button})
    if($ok.Count -ne 1){throw 'Cannot safely acknowledge the paging informational notice'}
    $ok[0].GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
    $dismissed++
  }
  return $dismissed
}
$count=Clear-KnownNotice
if($Mode -eq 'Check'){
  @{disposition='Only matched informational notice acknowledged; no settings changed';dismissed=$count}|ConvertTo-Json -Compress
  exit
}
$desktop=[Environment]::GetFolderPath('DesktopDirectory')
$common=[Environment]::GetFolderPath('CommonDesktopDirectory')
$hold=Join-Path $env:RC_PRIVATE 'shortcut-hold'
New-Item -ItemType Directory "$hold/user","$hold/common" -Force|Out-Null
foreach($entry in @(@{path=$desktop; bucket='user'},@{path=$common;bucket='common'})){
  Get-ChildItem -LiteralPath $entry.path -File | Where-Object Extension -in '.lnk','.url' | ForEach-Object {
    Move-Item -LiteralPath $_.FullName -Destination (Join-Path $hold $entry.bucket)
  }
}
$folders=@('보건실','학생 건강검사','보건교육','공문 및 보고','보건소식지','감염병 관리','교직원 연수','의약품 관리','교육자료','가정통신문','연수자료','참고문서')
foreach($name in $folders){New-Item -ItemType Directory (Join-Path $desktop $name) -Force|Out-Null}
$shell=New-Object -ComObject WScript.Shell
$targets=@{'BOGUNON DESK'=$env:FINAL02_INSTALL_EXE;'Microsoft Edge'=(Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe');'Excel'=(Join-Path $env:ProgramFiles 'Microsoft Office\root\Office16\EXCEL.EXE')}
$installed=@()
foreach($name in $targets.Keys){if(Test-Path -LiteralPath $targets[$name] -PathType Leaf){
  $link=$shell.CreateShortcut((Join-Path $desktop ($name+'.lnk')))
  $link.TargetPath=$targets[$name];$link.Save();$installed+=$name
}}
@{folders=$folders;installedShortcuts=$installed;dismissed=$count}|ConvertTo-Json -Compress
