param([int]$ProcessId,[ValidateSet('다시 시도','종료')][string]$Choice)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class B19Dialog {
    delegate bool Callback(IntPtr hwnd,IntPtr param);
    [DllImport("user32.dll")] static extern bool EnumWindows(Callback cb,IntPtr param);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent,Callback cb,IntPtr param);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder text,int size);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint owner);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd,uint msg,IntPtr w,IntPtr l);
    static string Title(IntPtr hwnd) {
        var text=new StringBuilder(512);
        GetWindowText(hwnd,text,text.Capacity);
        return text.ToString().Replace("&","");
    }
    public static string Describe(int process) {
        var result=new StringBuilder();
        EnumWindows((window, context) => {
            uint owner;
            GetWindowThreadProcessId(window,out owner);
            if(owner!=process||!IsWindowVisible(window))return true;
            result.Append("[").Append(Title(window)).Append("] ");
            EnumChildWindows(window,(child,ignored) => {
                if(IsWindowVisible(child))result.Append("{").Append(Title(child)).Append("} ");
                return true;
            },IntPtr.Zero);
            return true;
        },IntPtr.Zero);
        return result.ToString();
    }
    public static bool TryClick(int process,string title,string choice) {
        bool sent=false;
        EnumWindows((window, context) => {
            uint owner;
            GetWindowThreadProcessId(window,out owner);
            if(owner!=process||!IsWindowVisible(window)||Title(window)!=title)return true;
            EnumChildWindows(window,(child,ignored) => {
                if(!IsWindowVisible(child)||Title(child)!=choice)return true;
                sent=PostMessage(child,0x00F5,IntPtr.Zero,IntPtr.Zero);
                return false;
            },IntPtr.Zero);
            return false;
        },IntPtr.Zero);
        return sent;
    }
}
'@
$until=(Get-Date).AddSeconds(28)
do {
  if([B19Dialog]::TryClick($ProcessId,'Desktop Palette 시작 오류',$Choice)){return}
  Start-Sleep -Milliseconds 200
} while((Get-Date) -lt $until)
throw ('Owned dialog or exact button was unavailable. Visible owned windows: '+[B19Dialog]::Describe($ProcessId))
