param([int]$ProcessId,[ValidateSet('다시 시도','종료')][string]$Choice)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -AssemblyName System.Drawing
$ae=[System.Windows.Automation.AutomationElement]
$scope=[System.Windows.Automation.TreeScope]
$condition=[System.Windows.Automation.PropertyCondition]::new($ae::ProcessIdProperty,$ProcessId)
$until=(Get-Date).AddSeconds(15)
do {
  $windows=$ae::RootElement.FindAll($scope::Children,$condition)
  $dialog=$windows | Where-Object {$_.Current.Name -eq 'Desktop Palette 시작 오류'} | Select-Object -First 1
  if($dialog){break}
  Start-Sleep -Milliseconds 250
} while((Get-Date) -lt $until)
if(!$dialog){throw 'Owned Palette recovery dialog not found'}
$rect=$dialog.Current.BoundingRectangle
if(!$rect.IsEmpty){
  $bmp=[Drawing.Bitmap]::new([int]$rect.Width,[int]$rect.Height)
  $graphics=[Drawing.Graphics]::FromImage($bmp)
  try{
    $graphics.CopyFromScreen([int]$rect.X,[int]$rect.Y,0,0,$bmp.Size)
    $label=if($Choice -eq '종료'){'exit'}else{'retry'}
    $bmp.Save((Join-Path $env:RC_EVIDENCE "palette-failure-$label.png"),[Drawing.Imaging.ImageFormat]::Png)
  } finally {$graphics.Dispose();$bmp.Dispose()}
}
$button=$dialog.FindFirst($scope::Descendants,[System.Windows.Automation.PropertyCondition]::new($ae::NameProperty,$Choice))
if(!$button){throw 'Requested owned dialog action not found'}
$button.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
