$ErrorActionPreference = 'Stop'
$Version = '0.14.2'
$InstallerSha256 = 'f5a1929768f154cc4ce263719a5196d3ce6f58abf7a7135a6543353593e5a487'
$Url = "https://github.com/pblsketch/ieumoffice/releases/download/v$Version/IeumOffice-Setup-$Version.exe"
$Root = Join-Path ([System.IO.Path]::GetTempPath()) ("desk22-engine-" + [Guid]::NewGuid())
$Installer = Join-Path $Root 'IeumOffice.exe'
$Extracted = Join-Path $Root 'extracted'
New-Item -ItemType Directory -Path $Extracted -Force | Out-Null
try {
  Invoke-WebRequest -Uri $Url -OutFile $Installer
  $Actual = (Get-FileHash -Algorithm SHA256 $Installer).Hash.ToLowerInvariant()
  if ($Actual -ne $InstallerSha256) { throw "installer SHA-256 mismatch: $Actual" }
  $SevenZip = (Get-Command 7z.exe -ErrorAction Stop).Source
  & $SevenZip x $Installer "-o$Extracted" -y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "7-Zip extraction failed: $LASTEXITCODE" }
  node (Join-Path $PSScriptRoot 'stage-document-engine.mjs') --source (Join-Path $Extracted 'resources') --target (Join-Path $PSScriptRoot '../../electron-p0/resources/document-engine')
  if ($LASTEXITCODE -ne 0) { throw "metadata staging failed: $LASTEXITCODE" }
} finally {
  Remove-Item -LiteralPath $Root -Recurse -Force -ErrorAction SilentlyContinue
}
