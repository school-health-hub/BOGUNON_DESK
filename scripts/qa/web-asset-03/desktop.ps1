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
  [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr window);
  [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr window,IntPtr dc);
  [DllImport("gdi32.dll",SetLastError=true)]
  public static extern bool BitBlt(IntPtr target,int x,int y,int width,int height,IntPtr source,int srcX,int srcY,uint rasterOp);
  [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
  public struct DisplayMode {
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string DeviceName;
    public ushort SpecVersion,DriverVersion,Size,DriverExtra;
    public uint Fields;
    public int X,Y;
    public uint Orientation,FixedOutput;
    public short Color,Duplex,YResolution,TTOption,Collate;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string FormName;
    public ushort LogPixels;
    public uint Bits,Width,Height,Flags,Frequency,ICMMethod,ICMIntent,MediaType,DitherType,Reserved1,Reserved2,PanningWidth,PanningHeight;
  }
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  public static extern bool EnumDisplaySettings(string device,int index,ref DisplayMode mode);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  public static extern int ChangeDisplaySettings(ref DisplayMode mode,uint flags);
  public static bool TryFullHD() {
    DisplayMode mode=new DisplayMode();
    mode.Size=(ushort)Marshal.SizeOf(typeof(DisplayMode));
    if (!EnumDisplaySettings(null,-1,ref mode)) return false;
    if (mode.Width==1920 && mode.Height==1080) return true;
    for (int index=0;EnumDisplaySettings(null,index,ref mode);index++) {
      if (mode.Width==1920 && mode.Height==1080 && mode.Bits==32 &&
          ChangeDisplaySettings(ref mode,2)==0 && ChangeDisplaySettings(ref mode,0)==0) return true;
    }
    return false;
  }
}
'@
[void][Scene]::SetProcessDPIAware()
if($Prepare){
  if(![Scene]::TryFullHD()){Write-Warning '1920x1080 is unavailable on this runner. The native display mode is retained.'}
  $shell=New-Object -ComObject Shell.Application
  $shell.MinimizeAll()
}
$bounds=[Windows.Forms.Screen]::PrimaryScreen.Bounds
$img=[Drawing.Bitmap]::new($bounds.Width,$bounds.Height)
$g=[Drawing.Graphics]::FromImage($img)
try {
  if($Prepare){
    $g.Clear([Drawing.Color]::FromArgb(248,244,235))
    $img.Save($Output,[Drawing.Imaging.ImageFormat]::Bmp)
    if(![Scene]::SystemParametersInfo(20,0,$Output,3)){throw 'Could not apply ivory wallpaper'}
  }else{
    $screen=[Scene]::GetDC([IntPtr]::Zero)
    if($screen -eq [IntPtr]::Zero){throw 'Windows desktop is unavailable'}
    try{
      $target=$g.GetHdc()
      try{
        if(![Scene]::BitBlt($target,0,0,$bounds.Width,$bounds.Height,$screen,$bounds.X,$bounds.Y,0x40CC0020)){
          throw 'Windows desktop pixel copy failed'
        }
      }finally{$g.ReleaseHdc($target)}
    }finally{[void][Scene]::ReleaseDC([IntPtr]::Zero,$screen)}
    $img.Save($Output,[Drawing.Imaging.ImageFormat]::Png)
  }
}finally{
  $g.Dispose()
  $img.Dispose()
}
