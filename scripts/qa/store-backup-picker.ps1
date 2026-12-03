param([Parameter(Mandatory=$true)][string]$Title,[Parameter(Mandatory=$true)][string]$FilePath)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$deadline=(Get-Date).AddSeconds(35)
$dialog=$null
while((Get-Date) -lt $deadline){
 $condition=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,$Title)
 $dialog=[Windows.Automation.AutomationElement]::RootElement.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)
 if($dialog){break}
 Start-Sleep -Milliseconds 250
}
if(!$dialog){throw 'QA file dialog not found'}
$controlDeadline=(Get-Date).AddSeconds(15)
$chosen=$null
while((Get-Date) -lt $controlDeadline){
$edits=$dialog.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty,[Windows.Automation.ControlType]::Edit))
foreach($edit in $edits){if($edit.Current.AutomationId -eq '1001' -or $edit.Current.Name -match 'File name'){$chosen=$edit;break}}
if($chosen){break};Start-Sleep -Milliseconds 250
}
if(!$chosen){throw 'QA file-name control not found'}
$value=$chosen.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern)
$value.SetValue($FilePath)
$button=$dialog.FindFirst([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1'))
if(!$button){throw 'QA file dialog primary button not found'}
$button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
@{status='PASS';scope='ACTUAL WINDOWS FILE PICKER UI AUTOMATION';title=$Title}|ConvertTo-Json -Compress
