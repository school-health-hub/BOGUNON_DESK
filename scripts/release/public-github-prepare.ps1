$ErrorActionPreference='Stop'
if($env:GITHUB_REF -cne 'refs/heads/release/public-github-beta16-prep' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Dedicated hosted preparation branch required'}
if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary-safe PowerShell required'}
$root=Join-Path $env:RUNNER_TEMP ('public-release-prep-'+$env:GITHUB_RUN_ID)
if(Test-Path $root){throw 'Owned root already exists'}
$private=Join-Path $root 'private';$export=Join-Path $root 'export';New-Item -ItemType Directory $private,$export|Out-Null
"PUBLIC_PREP_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl $private $acl
$draftId=$null
try{
 if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 2){throw 'Preparation memory unavailable'}
 git diff --exit-code 0d3082963fa3914cfc605220a832f189cab0fbf4 HEAD -- electron-p0 src src-tauri tools config package.json package-lock.json
 if($LASTEXITCODE -ne 0){throw 'Candidate product source differs'}
 $envelope=Join-Path $private 'artifact.zip'
 gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15686946345/zip > $envelope
 if($LASTEXITCODE -ne 0 -or (Get-FileHash $envelope).Hash -cne '97469D93E9613CF3327A789D76B958B977B79A13240A5BDC76ED8A80997F894F'){throw 'Pinned original envelope mismatch'}
 Expand-Archive $envelope (Join-Path $private 'envelope')
 $sum=Get-Content (Join-Path $private 'envelope/ENCRYPTED-SHA256SUMS.txt') -Raw
 if($sum.Trim() -notmatch '^([a-fA-F0-9]{64})\s+\*?candidates\.zip\.bogc$'){throw 'Invalid cipher manifest'}
 $cipherHash=$Matches[1];$cipher=Join-Path $private 'envelope/candidates.zip.bogc'
 if((Get-FileHash $cipher).Hash -ine $cipherHash){throw 'Cipher mismatch'}
 $zip=Join-Path $private 'candidates.zip'
 $raw=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $zip "--expected-sha256=$cipherHash"
 if($LASTEXITCODE -ne 0){throw 'Decryption failed'}
 $auth=$raw|ConvertFrom-Json
 if($auth.authenticatedPasses -ne 2 -or !$auth.committed -or !$auth.inputUnchanged){throw 'Authentication incomplete'}
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $names=@(
 @{name='BOGUNON-DESK-2.0.0-beta.16-win-x64.exe';sha='1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B';bytes=196078151},
 @{name='BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe';sha='5D3FAEBEBC3D99766D32A9C4C540607390917292827461A49200E75DE0D4B26E';bytes=214985074})
 $z=[IO.Compression.ZipFile]::OpenRead($zip)
 try{
  if($z.Entries.Count -ne 2){throw 'Unexpected candidate ZIP contents'}
  foreach($f in $names){
   $entries=@($z.Entries|Where-Object FullName -CEQ $f.name);if($entries.Count -ne 1){throw 'Candidate entry mismatch'}
   $p=Join-Path $private $f.name;[IO.Compression.ZipFileExtensions]::ExtractToFile($entries[0],$p,$false)
   if((Get-FileHash $p).Hash -cne $f.sha -or (Get-Item $p).Length -ne $f.bytes){throw 'Candidate bytes mismatch'}
   $f.authenticode=[string](Get-AuthenticodeSignature $p).Status
   if($f.authenticode -cne 'NotSigned'){throw 'Unexpected signature state'}
  }
 }finally{$z.Dispose()}
 $outer=Join-Path $private 'portable-outer';$runtime=Join-Path $private 'runtime'
 & 7z x (Join-Path $private $names[0].name) "-o$outer" -y|Out-Null;if($LASTEXITCODE -ne 0){throw 'Portable extraction failed'}
 $inner=@(Get-ChildItem $outer -Recurse -File -Filter '*.7z');if($inner.Count -ne 1){throw 'Unexpected Portable payload'}
 & 7z x $inner[0].FullName "-o$runtime" -y|Out-Null;if($LASTEXITCODE -ne 0){throw 'Runtime extraction failed'}
 $asars=@(Get-ChildItem $runtime -Recurse -File -Filter app.asar);if($asars.Count -ne 1){throw 'ASAR count mismatch'}
 $tools=Join-Path $private 'tools'
 npm install --prefix $tools --ignore-scripts --no-package-lock --no-audit --no-fund @electron/asar@4.0.1|Out-Null
 if($LASTEXITCODE -ne 0){throw 'Pinned archive reader unavailable'}
 node scripts/release/public-candidate-inspect.mjs $tools $asars[0].FullName (Join-Path $export 'CANDIDATE-INSPECTION.json')
 if($LASTEXITCODE -ne 0){throw 'Existing candidate config audit failed'}
 $resources=Split-Path $asars[0].FullName -Parent
 foreach($name in @('my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli')){if(!(Test-Path (Join-Path $resources ($name+'/'+$name+'.exe')))){throw 'General edition CLI missing'}}
 if(!(Test-Path (Join-Path $resources 'purchase-ocr'))){throw 'OCR absent'}
 Copy-Item $cipher (Join-Path $export 'candidates.zip.bogc')
 $cipherHash+'  candidates.zip.bogc'|Set-Content (Join-Path $export 'ENCRYPTED-SHA256SUMS.txt')
 $checks=Join-Path $private 'SHA256SUMS.txt';$names|ForEach-Object {$_.sha+'  '+$_.name}|Set-Content $checks
 Copy-Item $checks $export
 # Reuse existing sanitized real Windows screenshots; no app/UI launch.
 $guiZip=Join-Path $private 'gui.zip'
 gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15557654825/zip > $guiZip
 if($LASTEXITCODE -ne 0 -or (Get-FileHash $guiZip).Hash -cne '9A5D2AAB55FA345E3B62E24616FFB7984D852CAAC8A5EFF330167A1B1628575C'){throw 'Screenshot evidence mismatch'}
 $screens=Join-Path $private 'screenshots';New-Item -ItemType Directory $screens|Out-Null
 $g=[IO.Compression.ZipFile]::OpenRead($guiZip)
 try{foreach($name in @('05-desktop-palette.png','08-dock-memo.png')){
  $e=@($g.Entries|Where-Object FullName -CEQ $name);if($e.Count -ne 1){throw 'Approved screenshot absent'}
  [IO.Compression.ZipFileExtensions]::ExtractToFile($e[0],(Join-Path $screens $name),$false)
 }}finally{$g.Dispose()}
 @'
Actual Windows Electron screenshots reused from Actions 46782531333.
Product Source: 1d2069bd7d5379e16b2c6305d06d95e5f049dae2 (earlier UI evidence).
05: Desktop Palette. 08: Dock quick memo with synthetic QA text.
No current beta.16 runtime, live OAuth, or SCHOOL Workspace claim.
Calendar/service fixture screenshots deliberately excluded.
Images unchanged; no UI compositing or personal data added.
'@|Set-Content (Join-Path $screens 'PROVENANCE.txt')
 $screenZip=Join-Path $private 'SCREENSHOTS.zip';Compress-Archive -Path (Join-Path $screens '*') -DestinationPath $screenZip
 Copy-Item $screenZip $export
 Copy-Item docs/release/beta16/INSTALL-KO.md $export
 Copy-Item docs/release/beta16/RELEASE-NOTES.md $export
 $releases=gh api repos/school-health-hub/BOGUNON_DESK/releases?per_page=100|ConvertFrom-Json
 if($LASTEXITCODE -ne 0 -or @($releases|Where-Object {$_.tag_name -in @('v2.0.0-beta.16','desktop-v2.0.0-beta.16')}).Count){throw 'Existing release; no overwrite'}
 $inputFile=Join-Path $private 'draft-input.json'
 @{tag_name='v2.0.0-beta.16';target_commitish='0d3082963fa3914cfc605220a832f189cab0fbf4';name='DRAFT — BOGUNON DESK 2.0 beta.16 — 공개 승인 대기';body=(Get-Content docs/release/beta16/RELEASE-NOTES.md -Raw);draft=$true;prerelease=$true;make_latest='false';generate_release_notes=$false}|ConvertTo-Json -Depth 5|Set-Content $inputFile
 $draft=gh api --method POST repos/school-health-hub/BOGUNON_DESK/releases --input $inputFile|ConvertFrom-Json
 if($LASTEXITCODE -ne 0 -or !$draft.draft){throw 'Draft creation failed'}
 $draftId=$draft.id
 $uploads=@((Join-Path $private $names[0].name),(Join-Path $private $names[1].name),$checks,(Join-Path $export 'INSTALL-KO.md'),(Join-Path $export 'RELEASE-NOTES.md'),$screenZip,(Join-Path $export 'CANDIDATE-INSPECTION.json'))
 foreach($p in $uploads){
  $n=[IO.Path]::GetFileName($p)
  $u=gh api --method POST ("https://uploads.github.com/repos/school-health-hub/BOGUNON_DESK/releases/"+$draftId+"/assets?name="+[Uri]::EscapeDataString($n)) -H 'Content-Type: application/octet-stream' --input $p|ConvertFrom-Json
  if($LASTEXITCODE -ne 0 -or $u.size -ne (Get-Item $p).Length -or $u.digest -ine ('sha256:'+(Get-FileHash $p).Hash)){throw 'Draft upload digest mismatch'}
 }
 $final=gh api ("repos/school-health-hub/BOGUNON_DESK/releases/"+$draftId)|ConvertFrom-Json
 if($LASTEXITCODE -ne 0 -or !$final.draft -or $final.assets.Count -ne 7 -or $final.published_at){throw 'Draft state mismatch'}
 $summary=@{status='DRAFT CANDIDATES READY; NOT PUBLIC';draftId=$draftId;draftUrl=$final.html_url;tag=$final.tag_name;draft=$final.draft;prerelease=$final.prerelease;sourceSha='0d3082963fa3914cfc605220a832f189cab0fbf4';productRebuilt=$false;testsRepeated=$false;storeIncluded=$false;nativeCliCount=5;ocrPresent=$true;files=$names;blockers=@('Public Google OAuth approval not verified','Approved update manifest unavailable','Unsigned beta publication needs explicit final approval');published=$false;mainChanged=$false}
 $summary|ConvertTo-Json -Depth 8|Set-Content (Join-Path $export 'DRAFT-CANDIDATE.json')
 $summary|ConvertTo-Json -Compress -Depth 8|Write-Host
}finally{
 if(Test-Path $private){Remove-Item -LiteralPath $private -Recurse -Force}
 @{privateGeneratedFilesRemoved=!(Test-Path $private);draftId=$draftId;published=$false;productExecution='NOT RUN'}|ConvertTo-Json|Set-Content (Join-Path $export 'CLEANUP.json')
 if(Test-Path $private){throw 'Private cleanup failed'}
}
