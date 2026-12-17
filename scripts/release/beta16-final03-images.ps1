$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Hosted evidence reader only'}
$root=Join-Path $env:RUNNER_TEMP ('final03-images-'+$env:GITHUB_RUN_ID)
if(Test-Path $root){throw 'Owned evidence folder already exists'}
New-Item -ItemType Directory $root|Out-Null
try{
 $zip=Join-Path $root 'evidence.zip'
 gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16033660662/zip > $zip
 if($LASTEXITCODE -or (Get-FileHash $zip).Hash -ine '66c61b9e5541e78b05584035efd7a9ae530ca89dd56ab753de2cd556bc7ce21d'){throw 'Pinned evidence artifact mismatch'}
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $archive=[IO.Compression.ZipFile]::OpenRead($zip)
 try{
  $gui=@($archive.Entries|Where-Object FullName -CEQ 'WINDOWS-GUI.json')
  $sums=@($archive.Entries|Where-Object FullName -CEQ 'SCREENSHOT-SHA256SUMS.txt')
  if($gui.Count -ne 1 -or $sums.Count -ne 1){throw 'Evidence manifest ambiguity'}
  $reader=[IO.StreamReader]::new($gui[0].Open());try{$report=$reader.ReadToEnd()|ConvertFrom-Json}finally{$reader.Dispose()}
  if($report.sourceSha -cne '76628e322b3faea35b2028aed43aee6b924c9b02' -or $report.status -cne 'PASS' -or !$report.actualPackagedElectron){throw 'Actual package GUI evidence required'}
  $reader=[IO.StreamReader]::new($sums[0].Open());try{$checksums=$reader.ReadToEnd()}finally{$reader.Dispose()}
  foreach($name in @('11-workspace-1280.png','11-workspace-900.png','12-workspace-maximized.png','02-first-visible-0.png','02-first-visible-1.png')){
   $entry=@($archive.Entries|Where-Object FullName -CEQ $name);if($entry.Count -ne 1){throw 'Screenshot ambiguity'}
   $match=[regex]::Match($checksums,'(?m)^([a-fA-F0-9]{64})  '+[regex]::Escape($name)+'\r?$');if(!$match.Success){throw 'Screenshot checksum missing'}
   $path=Join-Path $root $name;[IO.Compression.ZipFileExtensions]::ExtractToFile($entry[0],$path,$false)
   $hash=(Get-FileHash $path).Hash;if($hash -ine $match.Groups[1].Value){throw 'Screenshot bytes differ'}
   # Only synthetic app UI screenshots. Never credentials, binaries or profile databases.
   $bytes=[IO.File]::ReadAllBytes($path)
   Write-Output ('FINAL03_IMAGE='+(@{name=$name;sourceSha=$report.sourceSha;sha256=$hash;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress))
  }
 }finally{$archive.Dispose()}
}finally{Remove-Item -LiteralPath $root -Recurse -Force}
