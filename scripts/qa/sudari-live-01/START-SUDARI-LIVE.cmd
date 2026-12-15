@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -NonInteractive -Command "$c=Get-PSDrive C -ErrorAction Stop; $f=Get-PSDrive F -ErrorAction Stop; $ram=(Get-CimInstance Win32_OperatingSystem -ErrorAction Stop).FreePhysicalMemory * 1KB; if($c.Free -lt 10GB -or $f.Free -lt 30GB -or $ram -lt 768MB -or (Get-Location).Drive.Name -ne 'F'){exit 1}"
if errorlevel 1 (
  echo BLOCKED - Extract to F: and verify C: ^>= 10 GiB, F: ^>= 30 GiB, available RAM ^>= 0.75 GiB.
  pause
  exit /b 1
)
start "" "%~dp0runtime\electron.exe" "%~dp0app"
