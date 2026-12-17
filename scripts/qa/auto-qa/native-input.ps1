# Only for synthetic interaction on a disposable GitHub Windows desktop.
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted') { throw 'Disposable Windows desktop required' }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Threading;
public static class QaPointer {
  [StructLayout(LayoutKind.Sequential)] struct Point { public int x,y; public Point(int a,int b){x=a;y=b;} }
  [DllImport("user32")] static extern IntPtr WindowFromPoint(Point p);
  [DllImport("user32")] static extern IntPtr GetAncestor(IntPtr h,uint flag);
  [DllImport("user32")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
  [DllImport("user32")] static extern bool SetCursorPos(int x,int y);
  [DllImport("user32")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32")] static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr info);
  [StructLayout(LayoutKind.Sequential)] struct GuiInfo { public int size,flags; public IntPtr active,focus,capture,menu,move,caret; public int l,t,r,b; }
  [DllImport("user32")] static extern bool GetGUIThreadInfo(uint tid,ref GuiInfo info);
  [DllImport("user32",CharSet=CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h,uint msg,IntPtr count,System.Text.StringBuilder text);
  public static bool FocusIs(IntPtr edit,IntPtr dialog){
    var info=new GuiInfo();info.size=Marshal.SizeOf(typeof(GuiInfo));uint pid;
    return edit!=IntPtr.Zero && GetForegroundWindow()==dialog && GetGUIThreadInfo(GetWindowThreadProcessId(dialog,out pid),ref info) && info.focus==edit;
  }
  public static string ReadField(IntPtr edit){var text=new System.Text.StringBuilder(1024);SendMessage(edit,13,new IntPtr(text.Capacity),text);return text.ToString();}
  public static void Move(int x,int y){ if(!SetCursorPos(x,y))throw new Exception("Cursor unavailable"); }
  public static bool Owned(int x,int y,int pid){uint id;GetWindowThreadProcessId(WindowFromPoint(new Point(x,y)),out id);return id==pid;}
  public static void ClickInWindow(int x,int y,IntPtr dialog){
    var hit=WindowFromPoint(new Point(x,y));
    if(GetAncestor(hit,2)!=dialog || GetForegroundWindow()!=dialog)throw new Exception("Dialog not in foreground at target");
    Move(x,y); mouse_event(2,0,0,0,UIntPtr.Zero); mouse_event(4,0,0,0,UIntPtr.Zero);
  }
  public static void Drag(int x,int y,int tx,int ty,int pid){
    Move(x,y);Thread.Sleep(400);
    if(!Owned(x,y,pid))throw new Exception("Palette not under pointer");
    mouse_event(2,0,0,0,UIntPtr.Zero);
    try { for(int i=1;i<=22;i++){Move(x+(tx-x)*i/22,y+(ty-y)*i/22);Thread.Sleep(32);}Thread.Sleep(200); }
    finally { mouse_event(4,0,0,0,UIntPtr.Zero); }
  }
}
"@
