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
  public static IntPtr[] For(int process) {
    var result=new List<IntPtr>();
    EnumWindows((h,p)=>{if(IsWindowVisible(h)){for(var owner=h;owner!=IntPtr.Zero;owner=GetWindow(owner,4)){
      uint id;GetWindowThreadProcessId(owner,out id);if(id==process){result.Add(h);break;}
    }}return true;},IntPtr.Zero);
    return result.ToArray();
  }
}
"@
for($i=0;$i -lt 80;$i++){
 foreach($hwnd in [OwnedWindows]::For($OwnerId)){
  $w=[Windows.Automation.AutomationElement]::FromHandle($hwnd)
  if($i -eq 0){Write-Output ('owned window class '+$w.Current.ClassName)}
  if($w.Current.Name -ne '승인된 완성 이미지 출력'){continue}
  $file=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1001'))
  $save=$w.FindFirst($desc,[Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty,'1'))
  if($file -and $save){
    $file.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($Destination)
    $save.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
    exit 0
  }
 }
 Start-Sleep -Milliseconds 150
}
throw 'Owned Save dialog unavailable'