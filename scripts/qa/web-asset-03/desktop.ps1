param([Parameter(Mandatory)][string]$Output,[switch]$Prepare)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or !$env:RC_PRIVATE){throw 'Only disposable Windows CI is supported'}
if(![IO.Path]::GetFullPath($Output).StartsWith($env:RC_PRIVATE+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Output must be inside the owned runner directory'}
Add-Type -AssemblyName System.Drawing,System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Scene {
  [DllImport("user32.dll", CharSet=CharSet.Unicode)]
  public static extern bool SystemParametersInfo(uint action,uint param,string path,uint flags);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
'@
[void][Scene]::SetProcessDPIAware()
$bounds=[Windows.Forms.Screen]::PrimaryScreen.Bounds
$img=[Drawing.Bitmap]::new($bounds.Width,$bounds.Height)
$g=[Drawing.Graphics]::FromImage($img)
try {
  if($Prepare){
    $g.Clear([Drawing.Color]::FromArgb(248,244,235))
    $img.Save($Output,[Drawing.Imaging.ImageFormat]::Bmp)
    if(![Scene]::SystemParametersInfo(20,0,$Output,3)){throw 'Could not apply ivory wallpaper'}
  }else{
    $g.CopyFromScreen($bounds.Location,[Drawing.Point]::Empty,$bounds.Size)
    $img.Save($Output,[Drawing.Imaging.ImageFormat]::Png)
  }
}finally{
  $g.Dispose()
  $img.Dispose()
}
