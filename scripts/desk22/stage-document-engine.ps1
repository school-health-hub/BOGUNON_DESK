$ErrorActionPreference = 'Stop'
$Version = '0.14.2'
$InstallerSha256 = 'f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487'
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
  $Candidates = @(Get-ChildItem -LiteralPath $Extracted -Recurse -File -Filter 'genoffice.cjs' | Where-Object { $_.FullName -match '[\\/]resources[\\/]cli[\\/]genoffice\.cjs$' })
  if ($Candidates.Count -ne 1) { throw "expected one extracted resources/cli/genoffice.cjs, found $($Candidates.Count)" }
  $Resources = Split-Path -Parent (Split-Path -Parent $Candidates[0].FullName)
  node (Join-Path $PSScriptRoot 'stage-document-engine.mjs') --source $Resources --target (Join-Path $PSScriptRoot '../../electron-p0/resources/document-engine')
  if ($LASTEXITCODE -ne 0) { throw "metadata staging failed: $LASTEXITCODE" }
} finally {
  Remove-Item -LiteralPath $Root -Recurse -Force -ErrorAction SilentlyContinue
}
