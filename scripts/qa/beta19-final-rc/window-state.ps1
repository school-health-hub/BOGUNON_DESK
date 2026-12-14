param([int]$ProcessId)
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
    public sealed class State { public string Title; public bool Visible; }
    public static State[] Read(int process) {
        var result=new List<State>();
        EnumWindows((window, context) => {
            uint owner;
            GetWindowThreadProcessId(window, out owner);
            if(owner!=process)return true;
            var title=new StringBuilder(512);
            if(GetWindowText(window,title,title.Capacity)>0)result.Add(new State {Title=title.ToString(), Visible=IsWindowVisible(window)});
            return true;
        },IntPtr.Zero);
        return result.ToArray();
    }
}
'@
ConvertTo-Json -InputObject @([B19Windows]::Read($ProcessId)) -Compress
