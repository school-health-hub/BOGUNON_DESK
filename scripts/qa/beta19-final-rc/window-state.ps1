param([int]$ProcessId,[string]$CloseTitle)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class B19Windows {
    delegate bool Callback(IntPtr window, IntPtr context);
    [DllImport("user32.dll")] static extern bool EnumWindows(Callback callback, IntPtr context);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window,StringBuilder title,int size);
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int left,top,right,bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window,out RECT rect);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
    public sealed class State { public string Title; public bool Visible; public int Width; public int Height; }
    public static bool Close(int process,string target) {
        bool sent=false;
        EnumWindows((window, context) => {
            uint owner;
            GetWindowThreadProcessId(window,out owner);
            var title=new StringBuilder(512);
            if(owner!=process||!IsWindowVisible(window)||GetWindowText(window,title,title.Capacity)==0||title.ToString()!=target)return true;
            sent=PostMessage(window,0x0010,IntPtr.Zero,IntPtr.Zero);
            return false;
        },IntPtr.Zero);
        return sent;
    }
    public static State[] Read(int process) {
        var result=new List<State>();
        EnumWindows((window, context) => {
            uint owner;
            GetWindowThreadProcessId(window, out owner);
            if(owner!=process)return true;
            var title=new StringBuilder(512);
            RECT rect;
            if(GetWindowText(window,title,title.Capacity)>0&&GetWindowRect(window,out rect))result.Add(new State {Title=title.ToString(), Visible=IsWindowVisible(window),Width=rect.right-rect.left,Height=rect.bottom-rect.top});
            return true;
        },IntPtr.Zero);
        return result.ToArray();
    }
}
'@
if($CloseTitle){
  if(![B19Windows]::Close($ProcessId,$CloseTitle)){throw 'Owned visible window not found for close'}
  return
}
ConvertTo-Json -InputObject @([B19Windows]::Read($ProcessId)) -Compress
