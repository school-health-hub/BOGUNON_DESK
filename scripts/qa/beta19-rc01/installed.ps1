$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable runner required'}
$setup=@(Get-ChildItem release-electron-p0 -File -Filter '*Setup*.exe')
if($setup.Count -ne 1){throw 'Expected one installer'}
$dir=Join-Path $env:RUNNER_TEMP "rc01-installed-$env:GITHUB_RUN_ID"
if(Test-Path $dir){throw 'Install destination exists'}
$receipt=@{version='2.0.0-beta.19';install='NOT RUN';launch='NOT RUN';restart='NOT RUN';updateSignature='NOT SIGNED';windows=@()}
try{
 $inst=Start-Process $setup[0].FullName -ArgumentList @('/S',"/D=$dir") -WindowStyle Hidden -PassThru
 if(!$inst.WaitForExit(120000) -or $inst.ExitCode -ne 0){throw 'RC install failed'}
 $app=Join-Path $dir 'BOGUNON DESK.exe'
 if(!(Test-Path -LiteralPath $app)){throw 'Installed executable missing'}
 $receipt.install='PASS'
 New-NetFirewallRule -DisplayName 'RC01 synthetic offline launch' -Direction Outbound -Program $app -Action Block | Out-Null
 foreach($n in 1,2){
  $proc=Start-Process $app -PassThru
  try{
   for($j=0;$j -lt 60;$j++){Start-Sleep -Seconds 1;$proc.Refresh();if($proc.HasExited){throw 'RC process exited early'};if($proc.MainWindowHandle -ne 0){break}}
   if($proc.MainWindowHandle -eq 0){throw 'No visible main window'}
   $receipt.windows+=@{launch=$n;responding=$proc.Responding;title=$proc.MainWindowTitle}
   if(!$proc.Responding){throw 'Unresponsive window'}
   Add-Type -AssemblyName System.Windows.Forms,System.Drawing
   $bounds=[Windows.Forms.Screen]::PrimaryScreen.Bounds
   $bmp=[Drawing.Bitmap]::new($bounds.Width,$bounds.Height)
   $g=[Drawing.Graphics]::FromImage($bmp)
   try{$g.CopyFromScreen($bounds.Location,[Drawing.Point]::Empty,$bounds.Size);$bmp.Save("$env:GOOGLE_PRODUCT_ROOT/private/installed-$n.png",[Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$bmp.Dispose()}
   if($n -eq 1){$receipt.launch='PASS'}else{$receipt.restart='PASS'}
   [void]$proc.CloseMainWindow()
   if(!$proc.WaitForExit(10000)){throw 'Window close did not terminate app (tray or consent); restart unverified'}
  }finally{if(!$proc.HasExited){$proc.Kill($true);$proc.WaitForExit(10000)|Out-Null}}
 }
}finally{$receipt|ConvertTo-Json -Depth 4|Set-Content "$env:GOOGLE_PRODUCT_ROOT/export/WINDOWS-SMOKE.json"}
