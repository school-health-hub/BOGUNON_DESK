# Read-only supply-chain probe. No installer execution, no product-file modification.
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$expectedAsset='f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487'
$expectedManifest='db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5'
# Windows checkout can translate LF to CRLF. Hash the exact pinned Git blob,
# never the transformed working-tree copy, before parsing. No normalization bypass.
$manifestGitPath='electron-p0/resources/document-engine/manifest.json'
$manifestBlob=(& git rev-parse ('HEAD:'+$manifestGitPath)).Trim()
if($LASTEXITCODE -ne 0 -or $manifestBlob -ne '494c376ffb4161eb0cac51442cf1ba9f5b8fad7b'){throw 'Unexpected manifest Git blob'}
$psi=[Diagnostics.ProcessStartInfo]::new()
$psi.FileName=(Get-Command git.exe -ErrorAction Stop).Source
$psi.WorkingDirectory=$env:GITHUB_WORKSPACE
$psi.UseShellExecute=$false
$psi.RedirectStandardOutput=$true
$psi.ArgumentList.Add('cat-file')
$psi.ArgumentList.Add('blob')
$psi.ArgumentList.Add($manifestBlob)
$gitProcess=[Diagnostics.Process]::Start($psi)
$mem=[IO.MemoryStream]::new()
try{
  $gitProcess.StandardOutput.BaseStream.CopyTo($mem)
  $gitProcess.WaitForExit()
  if($gitProcess.ExitCode -ne 0){throw 'Manifest Git blob read failed'}
  $manifestBytes=$mem.ToArray()
}finally{$mem.Dispose();$gitProcess.Dispose()}
if([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($manifestBytes)).ToLowerInvariant() -ne $expectedManifest){throw 'Pinned raw manifest hash mismatch'}
$manifest=[Text.Encoding]::UTF8.GetString($manifestBytes)|ConvertFrom-Json
$rootBase=[IO.Path]::GetFullPath($env:RUNNER_TEMP)
if(-not [IO.Directory]::Exists($rootBase)){throw 'No runner temp'}
$drive=[IO.DriveInfo]::new([IO.Path]::GetPathRoot($rootBase))
if($drive.AvailableFreeSpace -lt 10GB){throw 'GUARDIAN_BLOCKED: runner temp drive below 10 GiB'}
$root=Join-Path $rootBase ('desk22-license-02-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $root
$installer=Join-Path $root 'source.exe'
$outer=Join-Path $root 'outer'
$inner=Join-Path $root 'inner'
$version='0.14.2'
$assetUrl="https://github.com/pblsketch/ieumoffice/releases/download/v$version/IeumOffice-Setup-$version.exe"
try{
  $null=New-Item -ItemType Directory -Path $outer
  Invoke-WebRequest -Uri $assetUrl -OutFile $installer -TimeoutSec 240
  $actual=(Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant()
  if($actual -ne $expectedAsset -or (Get-Item -LiteralPath $installer).Length -ne 292485126){throw 'Pinned source asset mismatch'}
  $seven=(Get-Command 7z.exe -ErrorAction Stop).Source
  & $seven x $installer "-o$outer" -y | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Archive extraction failed'}
  $candidates=@(Get-ChildItem -LiteralPath $outer -Recurse -File -Filter 'genoffice.cjs' | Where-Object {$_.FullName -match '[\\/]resources[\\/]cli[\\/]genoffice\.cjs$'})
  if($candidates.Count -eq 0){
    $archives=@(Get-ChildItem -LiteralPath $outer -Recurse -File -Filter 'app-64.7z')
    if($archives.Count -ne 1){throw 'Expected exactly one nested payload'}
    $null=New-Item -ItemType Directory -Path $inner
    & $seven x $archives[0].FullName "-o$inner" -y | Out-Null
    if($LASTEXITCODE -ne 0){throw 'Nested archive extraction failed'}
    $candidates=@(Get-ChildItem -LiteralPath $inner -Recurse -File -Filter 'genoffice.cjs' | Where-Object {$_.FullName -match '[\\/]resources[\\/]cli[\\/]genoffice\.cjs$'})
  }
  if($candidates.Count -ne 1){throw 'Expected exactly one CLI bundle'}
  $resources=Split-Path -Parent (Split-Path -Parent $candidates[0].FullName)
  $targets=@('cli/genoffice.cjs','wasm/pdfium.wasm','wasm/rhwp_bg.wasm','wasm/hwp5_bg.wasm','licenses/LICENSE.txt','licenses/NOTICE.txt','licenses/LICENSE-UNICODE.txt','licenses/THIRD-PARTY-NOTICES.txt')
  $records=@(foreach($path in $targets){
    $entries=@($manifest.files | Where-Object {$_.path -eq $path})
    if($entries.Count -ne 1){throw 'Manifest target identity mismatch'}
    # Existing fixed stage-document-engine.mjs copies source-root license files
    # into the staged licenses/ directory, not from source-root/licenses/.
    $originalRelative=if($path.StartsWith('licenses/',[StringComparison]::Ordinal)){$path.Substring(9)}else{$path}
    $file=Join-Path $resources ($originalRelative.Replace('/','\'))
    $item=Get-Item -LiteralPath $file
    if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected reparse target'}
    $sha=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
    $actualBytes=$item.Length
    if($sha -ne $entries[0].sha256 -or $actualBytes -ne $entries[0].bytes){throw "Manifest target mismatch: $path"}
    [ordered]@{path=$path;bytes=$actualBytes;sha256=$sha;match=$true}
  })
  # Upstream build.mjs uses this same shape to locate generated module headers.
  # It is evidence of module annotations, NOT a complete esbuild metafile.
  $headers=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  foreach($line in [IO.File]::ReadLines($candidates[0].FullName)){
    if($line -cmatch '^\s*// ((?:\.\./|src/|node_modules/)\S+)$'){
      $null=$headers.Add($Matches[1])
    }
  }
  $pkg=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  foreach($header in $headers){
    $m=[regex]::Matches($header,'(?:^|/)node_modules/((?:@[^/]+/)?[^/]+)')
    foreach($hit in $m){$null=$pkg.Add($hit.Groups[1].Value)}
  }
  $o=[ordered]@{task='DESK22-LICENSE-CLOSURE-02';source='bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91';assetId=879654545;assetSha256=$actual;assetBytes=292485126;manifestSha256=$expectedManifest;verifiedFiles=$records;observedModuleHeaderCount=$headers.Count;observedNodePackageNames=@($pkg | Sort-Object);headerEvidence='candidate path annotations only; not dependency completeness or license approval';exeExecuted=$false;productFilesModified=$false}
  $json=$o|ConvertTo-Json -Depth 8 -Compress
  $data=[Text.Encoding]::UTF8.GetBytes($json)
  $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($data)).ToLowerInvariant()
  $b64=[Convert]::ToBase64String($data)
  Write-Output "DESK22_LICENSE_SHA256=$digest"
  for($offset=0;$offset -lt $b64.Length;$offset+=1800){
    $n=[Math]::Min(1800,$b64.Length-$offset)
    Write-Output ("DESK22_LICENSE_CHUNK="+($offset/1800).ToString()+":"+$b64.Substring($offset,$n))
  }
  Write-Output "DESK22_LICENSE_TARGETS_VERIFIED=$($records.Count);HEADER_COUNT=$($headers.Count);PACKAGE_CANDIDATES=$($pkg.Count)"
} finally {
  if(Test-Path -LiteralPath $root){Remove-Item -LiteralPath $root -Recurse -Force}
}
