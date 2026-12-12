import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { win32 } from 'node:path';

const run = promisify(execFile);
const script = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class SudariShell {
    [DllImport("shell32.dll")]
    public static extern int SHQueryUserNotificationState(out int state);
}
'@
[int]$state = 0
if ([SudariShell]::SHQueryUserNotificationState([ref]$state) -ne 0) { exit 1 }
Write-Output $state
`;

/** Query the Windows shell only when a new notice could be displayed. */
export async function systemAllowsSudariNotice(): Promise<boolean> {
  if (process.platform !== 'win32') return true;
  const root = process.env.SystemRoot;
  if (!root || !win32.isAbsolute(root)) return false;
  try {
    const { stdout } = await run(join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
      { encoding: 'utf8', windowsHide: true, timeout: 5000, maxBuffer: 1024 });
    return stdout.trim() === '5';
  } catch {
    return false;
  }
}
