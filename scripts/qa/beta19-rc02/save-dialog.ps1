param([int]$OwnerId, [string]$Destination)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$children=[Windows.Automation.TreeScope]::Children
$desc=[Windows.Automation.TreeScope]::Descendants
$test=[Windows.Automation.Condition]::TrueCondition
for($i=0;$i -lt 80;$i++){
 foreach($w in $root.FindAll($children,$test)){
  if($i -eq 0 -and $w.Current.ProcessId -eq $OwnerId){Write-Output ('owned window class '+$w.Current.ClassName)}
  if($w.Current.ProcessId -ne $OwnerId -or $w.Current.ClassName -ne '#32770' ){continue}
  $file=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1001'))
  $save=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1'))
  Write-Output ('owned dialog: edit='+[bool]$file+' save='+[bool]$save)
  if($file -and $save){
    $file.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($Destination)
    $save.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
    exit 0
  }
 }
 Start-Sleep -Milliseconds 150
}
throw 'Owned Save dialog unavailable'
