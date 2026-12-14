param([int]$ProcessId,[int]$X,[int]$Y)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class OwnedClick {
    [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT point);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint owner);
    [DllImport("user32.dll")] static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr extra);
    public static bool Click(int process,int x,int y) {
        uint owner;
        var point=new POINT { X=x,Y=y };
        GetWindowThreadProcessId(WindowFromPoint(point),out owner);
        if(owner!=process)return false;
        mouse_event(2,0,0,0,UIntPtr.Zero);
        mouse_event(4,0,0,0,UIntPtr.Zero);
        return true;
    }
}
'@
if(![OwnedClick]::SetCursorPos($X,$Y)){throw 'Unable to move native Windows cursor'}
$until=(Get-Date).AddSeconds(3)
do {
  Start-Sleep -Milliseconds 220
  if([OwnedClick]::Click($ProcessId,$X,$Y)){return}
} while((Get-Date) -lt $until)
throw 'Owned application window did not receive the cursor'
