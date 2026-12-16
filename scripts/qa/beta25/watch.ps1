$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Collections.Generic;
public class Probe {
 delegate bool Callback(IntPtr h,IntPtr p);
 [DllImport("user32.dll")] static extern bool EnumWindows(Callback cb, IntPtr p);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 public static string[] Scan(){
   var result=new List<string>();
   EnumWindows((h,p)=>{
     if(IsWindowVisible(h)){
       var s=new StringBuilder(256);GetClassName(h,s,256);
       uint id;GetWindowThreadProcessId(h,out id);
       if(s.ToString()=="BogunonUpdateHelperWindow" || s.ToString()=="ConsoleWindowClass" || s.ToString().Contains("CASCADIA") || s.ToString().Contains("PseudoConsole"))result.Add(s+":"+id+":"+h);
     }
     return true;
   },IntPtr.Zero);
   return result.ToArray();
 }
}
'@
$dir=$env:RC_EVIDENCE
function Save-DesktopFrame($key){
  $bounds=[Windows.Forms.Screen]::PrimaryScreen.Bounds
  $image=[Drawing.Bitmap]::new($bounds.Width,$bounds.Height)
  $graphics=[Drawing.Graphics]::FromImage($image)
  try{
    $graphics.CopyFromScreen(0,0,0,0,$bounds.Size)
    $image.Save("$dir/$key.png",[Drawing.Imaging.ImageFormat]::Png)
  }finally{$graphics.Dispose();$image.Dispose()}
}
$seen=@{}
$timer=[Diagnostics.Stopwatch]::StartNew()
$receipt=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0/update-downloads/last-install-result.txt'
$frames=@{}
$count=0
$observed=0
$gaps=0
$last=''
while($timer.Elapsed.TotalMinutes -lt 14){
  $windows=[Probe]::Scan()
  $count++
  foreach($w in $windows){$seen[$w]=$true}
  if($count -eq 1){$baseline=@($windows);Set-Content "$dir/ready.txt" 'ready'}
  if([IO.File]::Exists("$dir/capture.txt")){
    try{$key=[IO.File]::ReadAllText("$dir/capture.txt")}catch{continue}
    if($key -match '^[a-z0-9-]+
    try{$stage=[IO.File]::ReadAllText($receipt)}catch{continue}
    if($stage -eq 'installer-running'){
      $observed++
      if(!($windows -match 'BogunonUpdateHelperWindow')){$gaps++}
    }
    if($stage -in @('parent-wait','installer-running','version-verification') -and !$frames[$stage]){
      $frames[$stage]=@($windows)
      Save-DesktopFrame $stage
    }
  }
  if([IO.File]::Exists("$dir/done.txt")){
    Save-DesktopFrame 'restart'
    @{samples=$count;installSamples=$observed;withoutHelper=$gaps;baseline=$baseline;added=@($seen.Keys|Where-Object {$_ -notin $baseline});windows=@($seen.Keys);frames=$frames}|ConvertTo-Json -Depth 5|Set-Content "$dir/HWND.json"
    exit 0
  }
  Start-Sleep -Milliseconds 20
}
throw 'Observer timeout' -and $key -ne $last){
      Save-DesktopFrame "desktop-$key"
      $last=$key
      [IO.File]::WriteAllText("$dir/captured.txt",$key)
    }
  }
  if([IO.File]::Exists($receipt)){
    try{$stage=[IO.File]::ReadAllText($receipt)}catch{continue}
    if($stage -in @('parent-wait','installer-running','version-verification') -and !$frames[$stage]){
      $frames[$stage]=@($windows)
      Save-DesktopFrame $stage
    }
  }
  if([IO.File]::Exists("$dir/done.txt")){
    Save-DesktopFrame 'restart'
    @{samples=$count;baseline=$baseline;added=@($seen.Keys|Where-Object {$_ -notin $baseline});windows=@($seen.Keys);frames=$frames}|ConvertTo-Json -Depth 5|Set-Content "$dir/HWND.json"
    exit 0
  }
  Start-Sleep -Milliseconds 20
}
throw 'Observer timeout'
