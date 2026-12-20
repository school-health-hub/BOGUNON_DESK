param([ValidateSet('fresh','manual','auto')]$scenario)
$ErrorActionPreference='Stop'
$root="$env:RUNNER_TEMP/engine-rc"
$profileDir="$env:APPDATA/BOGUNON-DESK-ELECTRON-P0"
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or (Test-Path $profileDir) -or (Get-Process 'BOGUNON DESK' -ErrorAction SilentlyContinue)) {throw 'clean VM only'}
$hashes=@{'2.0.0-beta.27'='a36cfbbd1f09be1adc9f46de95883c9a8310120f';'2.0.0-beta.28'='f1ce4a96548c56fb8bd6e889d575510b9fbf0b19';'2.0.0'='28952e9fa84f005e9a73e6e343dd6382473dfbff'}
function Install-PackageLocal($v) {
 $pkg="$root/BOGUNON-DESK-Setup-$v-x64.exe"
 $proc=Start-Process -FilePath $pkg -ArgumentList '/S' -PassThru
 if(!$proc.WaitForExit(600000) -or $proc.ExitCode -ne 0){throw 'NSIS exit'}
 Start-Sleep 3
}
function Test-Stage($stage,$v,$next=''){
 $exe=@(Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'BOGUNON DESK.exe')
 if($exe.Count -ne 1 -or $exe[0].VersionInfo.FileVersion -ne $v){throw "PE $v"}
 node scripts/qa/beta27/launch.mjs $exe[0].FullName $stage $v $hashes[$v] $next
 if($LASTEXITCODE){throw "stage $stage"}
}
if($scenario -eq 'fresh'){
 Install-PackageLocal '2.0.0'
 Test-Stage fresh '2.0.0'
 $cli=@(Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'chatgpt-auth-cli.exe')
 if($cli.Count -ne 1){throw 'native CLI'}
 $env:SUDARI_NATIVE_HELPER=$cli[0].FullName
 node node_modules/vitest/vitest.mjs run electron-p0/tests/sudari-native-hold.test.ts --maxWorkers=1 --reporter=verbose
 if ($LASTEXITCODE) {throw 'synthetic block contract'}
 Write-Host 'PASS native AI block before protected storage'
 node --test scripts/build-environment.test.mjs
 if ($LASTEXITCODE) {throw 'Windows local routing'}
 exit 0
}
Install-PackageLocal '2.0.0-beta.27'
Test-Stage seed '2.0.0-beta.27'
if($scenario -eq 'manual'){
 Install-PackageLocal '2.0.0'
 Test-Stage manual '2.0.0'
 exit 0
}
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public class QuitQA{
 public delegate bool Visit(IntPtr h,IntPtr data);
 [DllImport("user32.dll")] public static extern bool EnumWindows(Visit cb,IntPtr d);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
 [DllImport("user32.dll")] static extern int GetClassName(IntPtr h,StringBuilder b,int n);
 [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,IntPtr l,uint flags,uint ms,out IntPtr result);
 [DllImport("kernel32.dll",SetLastError=true)] public static extern bool GetExitCodeProcess(IntPtr proc,out uint code);
 public static void Request(uint pid){EnumWindows((h,d)=>{
 uint id;GetWindowThreadProcessId(h,out id);
 if(id==pid){var b=new StringBuilder(128);GetClassName(h,b,128);
 if(b.ToString().StartsWith("Chrome_WidgetWin_")){IntPtr r;Console.WriteLine("QA session query sent to owned "+b);SendMessageTimeout(h,0x11,IntPtr.Zero,IntPtr.Zero,2,5000,out r);}}
 return true;},IntPtr.Zero);}
}
'@
$result="$profileDir/update-downloads/last-install-result.txt"
$v='2.0.0-beta.27'
foreach($next in @('2.0.0-beta.28','2.0.0')){
 Test-Stage success $v $next
 for($i=0;$i -lt 1200;$i++){
  Start-Sleep 1
  $state=Get-Content $result -Raw -ErrorAction SilentlyContinue
  $detail=Get-Content "$result.diagnostics.txt" -Raw -ErrorAction SilentlyContinue
  $main=@(Get-CimInstance Win32_Process -Filter "Name='BOGUNON DESK.exe'"|Where-Object { $_.CommandLine -notmatch '--type=' })
  if($state -eq "installed:$next" -and $detail -match 'restart=started' -and $main.Count -eq 1 -and (Test-Path "$result.resolved")){break}
  if($state -match 'failed|timeout|rejected'){throw "failed $state"}
 }
 if($i -eq 1200){throw 'restart timeout'}
 Start-Sleep 10
 if(Get-Process 'bogunon-update-helper' -ErrorAction SilentlyContinue){throw 'stuck progress'}
 $child=Get-Process -Id $main[0].ProcessId
 if($child.Path -ne (Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter 'BOGUNON DESK.exe').FullName){throw 'wrong process'}
 $handle=$child.Handle
 Write-Host "Validated $state, helper exited, receipt acknowledged and app restarted"
 [QuitQA]::Request($child.Id)
 if(!$child.WaitForExit(45000)){throw 'normal exit timeout'}
 [uint32]$code=259
 if(![QuitQA]::GetExitCodeProcess($handle,[ref]$code)){throw 'process handle unavailable'}
 Write-Host "Restarted exit code $code"
 if($code -ne 0){throw 'abnormal restarted exit'}
 Write-Host "PASS $v to $next restart, helper and graceful session quit"
 $v=$next
 Test-Stage again $v
}
