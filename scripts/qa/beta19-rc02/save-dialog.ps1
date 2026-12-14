param([int]$OwnerId, [string]$Destination)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$children=[Windows.Automation.TreeScope]::Children
$desc=[Windows.Automation.TreeScope]::Descendants
$test=[Windows.Automation.Condition]::TrueCondition
Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class OwnedWindows {
  delegate bool Callback(IntPtr h,IntPtr p);
  [DllImport("user32")] static extern bool EnumWindows(Callback f,IntPtr p);
  [DllImport("user32")] static extern IntPtr GetWindow(IntPtr h,uint relation);
  [DllImport("user32")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
  [DllImport("user32")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr hwnd,uint id,ref Guid iid,[MarshalAs(UnmanagedType.Interface)] out object accessible);
  public static object Accessible(int handle) {
    if(handle==0) throw new ArgumentException("No control handle");
    Guid iid=new Guid("618736E0-3C3D-11CF-810C-00AA00389B71");
    object value; Marshal.ThrowExceptionForHR(AccessibleObjectFromWindow(new IntPtr(handle),0xFFFFFFFC,ref iid,out value));
    return value;
  }
  [DllImport("user32")] public static extern IntPtr GetForegroundWindow();
  public static IntPtr[] For(int process) {
    var result=new List<IntPtr>();
    EnumWindows((h,p)=>{if(IsWindowVisible(h)){for(var owner=h;owner!=IntPtr.Zero;owner=GetWindow(owner,4)){
      uint id;GetWindowThreadProcessId(owner,out id);if(id==process){result.Add(h);break;}
    }}return true;},IntPtr.Zero);
    return result.ToArray();
  }
}
"@
for($i=0;$i -lt 65;$i++){
 foreach($hwnd in [OwnedWindows]::For($OwnerId)){
  try{
   $w=[Windows.Automation.AutomationElement]::FromHandle($hwnd)
   if($w.Current.ClassName -ne '#32770'){continue}
   $file=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1001'))
   $save=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1'))
   if($file -and $save){
    if($i -lt 2){Write-Output ('id1001='+$file.Current.ControlType.ProgrammaticName+' id1='+$save.Current.ControlType.ProgrammaticName)}
    $pattern=$null
    if(!$file.TryGetCurrentPattern([Windows.Automation.ValuePattern]::Pattern,[ref]$pattern)){
     $edit=[OwnedWindows]::Accessible($file.Current.NativeWindowHandle)
     $button=[OwnedWindows]::Accessible($save.Current.NativeWindowHandle)
     if($edit.accRole(0) -ne 42 -or $button.accRole(0) -ne 43){throw 'Unexpected native accessible roles'}
     if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Keyboard inspection requires disposable runner'}
     if([OwnedWindows]::GetForegroundWindow() -ne $hwnd){throw 'Save dialog does not hold foreground'}
     Add-Type -AssemblyName System.Windows.Forms
     $file.SetFocus()
     if([Windows.Automation.AutomationElement]::FocusedElement.Current.NativeWindowHandle -ne $file.Current.NativeWindowHandle){throw 'Filename does not hold focus'}
     [Windows.Forms.SendKeys]::SendWait('^a')
     [Windows.Forms.Clipboard]::SetText($Destination)
     [Windows.Forms.SendKeys]::SendWait('^v')
     if($edit.accValue(0) -ne $Destination){throw 'Filename did not stick'}
     if([OwnedWindows]::GetForegroundWindow() -ne $hwnd){throw 'Save dialog lost foreground'}
     [Windows.Forms.SendKeys]::SendWait('{ENTER}')
     Write-Output 'Submitted owned native filename'
     exit 0
    }
    $value=$file.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern)
    $value.SetValue($Destination)
    if($value.Current.Value -ne $Destination){throw 'Filename did not stick'}
    $save.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
    exit 0
   }
   if($i -lt 2){Write-Output ('missing file='+(!$file)+' save='+(!$save))}
  }catch{if($i -lt 2){Write-Output $_.Exception.GetType().Name}}
 }
 Start-Sleep -Milliseconds 180
}
throw 'Owned Save dialog unavailable'