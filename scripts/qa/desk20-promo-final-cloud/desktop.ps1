param([switch]$ClearRunnerWindows)
if($ClearRunnerWindows){
 if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner only'}
 (New-Object -ComObject Shell.Application).MinimizeAll()
 Add-Type -Namespace Capture -Name Window -MemberDefinition '[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr handle, int command);'
 Get-Process | Where-Object {$_.MainWindowTitle -eq 'System Properties' -and $_.MainWindowHandle -ne 0} | ForEach-Object {[void][Capture.Window]::ShowWindow($_.MainWindowHandle,6)}
 return
}
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$b=[System.Windows.Forms.SystemInformation]::VirtualScreen
$image=New-Object System.Drawing.Bitmap($b.Width,$b.Height)
$g=[System.Drawing.Graphics]::FromImage($image)
try{$g.CopyFromScreen($b.Left,$b.Top,0,0,$image.Size);$image.Save((Join-Path $PSScriptRoot 'desktop.png'),[System.Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$image.Dispose()}
