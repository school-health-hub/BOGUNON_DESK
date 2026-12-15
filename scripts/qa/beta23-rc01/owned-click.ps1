param([int]$ProcessId,[int]$X,[int]$Y,[int]$ToX,[int]$ToY,[switch]$Drag)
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
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left,Top,Right,Bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out RECT rect);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,uint flags);
    public static bool Input(int process,int x,int y,bool drag,int toX,int toY) {
        uint owner;
        var point=new POINT { X=x,Y=y };
        var window=WindowFromPoint(point);
        GetWindowThreadProcessId(window,out owner);
        if(owner!=process)return false;
        if(drag){
            RECT rect;
            if(!GetWindowRect(GetAncestor(window,2),out rect) ||
                toX<rect.Left || toX>=rect.Right || toY<rect.Top || toY>=rect.Bottom)
                throw new InvalidOperationException("Drag end must stay inside the owned window");
        }
        mouse_event(2,0,0,0,UIntPtr.Zero);
        try {
            if(drag)for(int i=1;i<=16;i++){
                if(!SetCursorPos(x+(toX-x)*i/16,y+(toY-y)*i/16))
                    throw new InvalidOperationException("Windows rejected the cursor move");
                System.Threading.Thread.Sleep(24);
            }
        } finally { mouse_event(4,0,0,0,UIntPtr.Zero); }
        return true;
    }
}
'@
if(![OwnedClick]::SetCursorPos($X,$Y)){throw 'Unable to move native Windows cursor'}
$until=(Get-Date).AddSeconds(3)
do {
  Start-Sleep -Milliseconds 220
  if([OwnedClick]::Input($ProcessId,$X,$Y,$Drag.IsPresent,$ToX,$ToY)){return}
} while((Get-Date) -lt $until)
throw 'Owned application window did not receive the cursor'
