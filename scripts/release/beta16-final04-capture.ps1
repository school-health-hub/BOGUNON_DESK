param([Parameter(Mandatory)][string]$OutputRoot)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
if(Test-Path $OutputRoot){throw 'Capture root exists'}
New-Item -ItemType Directory $OutputRoot|Out-Null
$rect=[Windows.Forms.Screen]::PrimaryScreen.Bounds
$bitmap=[Drawing.Bitmap]::new($rect.Width,$rect.Height)
$graphics=[Drawing.Graphics]::FromImage($bitmap)
$clock=[Diagnostics.Stopwatch]::StartNew();$rows=[Collections.Generic.List[object]]::new()
try{
 'ready'|Set-Content (Join-Path $OutputRoot 'ready')
 for($i=0;$i -lt 600 -and $clock.Elapsed.TotalSeconds -lt 35;$i++){
  if(Test-Path (Join-Path $OutputRoot 'stop')){break}
  $graphics.CopyFromScreen($rect.Location,[Drawing.Point]::Empty,$rect.Size,[Drawing.CopyPixelOperation]::SourceCopy)
  $name=('frame-{0:D4}.png' -f $i)
  $bitmap.Save((Join-Path $OutputRoot $name),[Drawing.Imaging.ImageFormat]::Png)
  $rows.Add(@{file=$name;elapsedMs=$clock.ElapsedMilliseconds})
  Start-Sleep -Milliseconds 25
 }
 @{bounds=@{x=$rect.X;y=$rect.Y;width=$rect.Width;height=$rect.Height};frames=$rows}|ConvertTo-Json -Depth 5|Set-Content (Join-Path $OutputRoot 'capture.json')
}finally{$graphics.Dispose();$bitmap.Dispose()}
