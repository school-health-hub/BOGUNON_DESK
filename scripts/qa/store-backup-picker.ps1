param([Parameter(Mandatory=$true)][string]$Title,[Parameter(Mandatory=$true)][string]$FilePath)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;using System.Runtime.InteropServices;
public static class BackupPickerFocus{
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);
}
'@
$deadline=(Get-Date).AddSeconds(35);$dialog=$null
while((Get-Date) -lt $deadline){
 $condition=[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::NameProperty,$Title)
 $dialog=[Windows.Automation.AutomationElement]::RootElement.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)
 if($dialog -and $dialog.Current.NativeWindowHandle -ne 0){break}
 Start-Sleep -Milliseconds 250
}
if(!$dialog -or $dialog.Current.NativeWindowHandle -eq 0){throw 'QA exact file dialog not identified'}
$handle=[IntPtr]$dialog.Current.NativeWindowHandle
[BackupPickerFocus]::SetForegroundWindow($handle)|Out-Null
Start-Sleep -Milliseconds 300
if([BackupPickerFocus]::GetForegroundWindow() -ne $handle){throw 'QA file dialog is not foreground; no keyboard input sent'}
# The common Windows file dialog exposes the File name mnemonic even when its
# editable shell host is not enumerated by UIAutomation ValuePattern.
[Windows.Forms.SendKeys]::SendWait('%n')
[Windows.Forms.SendKeys]::SendWait('^a')
if($FilePath -match '[+^%~(){}\[\]]'){throw 'QA fixture path needs unsupported SendKeys escaping'}
[Windows.Forms.SendKeys]::SendWait($FilePath)
Start-Sleep -Milliseconds 250
if([BackupPickerFocus]::GetForegroundWindow() -ne $handle){throw 'QA file dialog focus changed'}
[Windows.Forms.SendKeys]::SendWait('{ENTER}')
@{status='PASS';scope='ACTUAL IDENTIFIED WINDOWS FILE DIALOG KEYBOARD INPUT';title=$Title}|ConvertTo-Json -Compress
