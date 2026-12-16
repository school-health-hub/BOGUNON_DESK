$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$r=[System.Windows.Forms.SystemInformation]::VirtualScreen
$b=New-Object System.Drawing.Bitmap($r.Width,$r.Height)
$g=[System.Drawing.Graphics]::FromImage($b)
try {$g.CopyFromScreen($r.Left,$r.Top,0,0,$b.Size);$b.Save($env:GUI_CAPTURE_TARGET)} finally {$g.Dispose();$b.Dispose()}
