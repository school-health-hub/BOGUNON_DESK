$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Hosted isolated runner required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Guardian GUI resource threshold not met'}
git diff --exit-code $env:RC_PRODUCT_SHA HEAD -- electron-p0 src scripts/electron-p0 tools src-tauri config school-workspace package.json package-lock.json
if($LASTEXITCODE){throw 'Frozen product changed; previous package cannot be reused'}
$root=Join-Path $env:RUNNER_TEMP ('general-native-maximum-'+$env:GITHUB_RUN_ID)
if(Test-Path $root){throw 'Owned root exists'}
$private=Join-Path $root 'private';$out=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$out|Out-Null
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl $private $acl
"RC_PRIVATE=$private" >> $env:GITHUB_ENV
"RC_EVIDENCE=$out" >> $env:GITHUB_ENV
$outer=Join-Path $private 'artifact.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16018435728/zip > $outer
if($LASTEXITCODE -or (Get-FileHash $outer).Hash -ine '19ad2fec527c0e2f44a7fa6b63f3aaa0e682a30149a9e2b72d6dcc6ef2da8811'){throw 'Frozen encrypted artifact mismatch'}
Expand-Archive $outer "$private/envelope"
$meta=Get-Content "$private/envelope/CANDIDATES.json" -Raw|ConvertFrom-Json
if($meta.sourceSha -cne $env:RC_PRODUCT_SHA -or $meta.googleCalendar -cne 'EXCLUDED' -or $meta.finance -cne 'INCLUDED'){throw 'Frozen release identity mismatch'}
$cipher="$private/envelope/candidates.zip.bogc"
if((Get-FileHash $cipher).Hash -ine $meta.cipherSha256){throw 'Cipher mismatch'}
$zip="$private/candidates.zip"
$auth=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $zip "--expected-sha256=$($meta.cipherSha256)"
if($LASTEXITCODE){throw 'Authenticated decrypt failed'}
$result=$auth|ConvertFrom-Json
if($result.authenticatedPasses -ne 2 -or !$result.committed -or !$result.inputUnchanged -or (Get-FileHash $zip).Hash -ine $meta.zipSha256){throw 'Plaintext integrity rejected'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z=[IO.Compression.ZipFile]::OpenRead($zip)
try{
 if($z.Entries.Count -ne 2){throw 'Unexpected ZIP contents'}
 foreach($row in $meta.files){
  if([IO.Path]::GetFileName($row.file) -cne $row.file){throw 'Unexpected candidate name'}
  $entries=@($z.Entries|Where-Object FullName -CEQ $row.file)
  if($entries.Count -ne 1){throw 'Candidate missing'}
  $target=Join-Path $private $row.file
  [IO.Compression.ZipFileExtensions]::ExtractToFile($entries[0],$target,$false)
  if((Get-FileHash $target).Hash -ine $row.sha256 -or (Get-Item $target).Length -ne $row.bytes){throw 'EXE integrity rejected'}
 }
}finally{$z.Dispose()}
$portable=@($meta.files|Where-Object file -NotLike '*Setup*')
if($portable.Count -ne 1){throw 'Portable ambiguous'}
& 7z x (Join-Path $private $portable[0].file) "-o$private/outer" -y|Out-Null
if($LASTEXITCODE){throw 'Portable extraction failed'}
$inner=@(Get-ChildItem "$private/outer" -Recurse -File -Filter '*.7z')
if($inner.Count -ne 1){throw 'Portable runtime ambiguous'}
& 7z x $inner[0].FullName "-o$private/runtime" -y|Out-Null
if($LASTEXITCODE){throw 'Runtime extraction failed'}
$asars=@(Get-ChildItem "$private/runtime" -Recurse -File -Filter app.asar)
if($asars.Count -ne 1){throw 'ASAR ambiguous'}
$exe=Join-Path (Split-Path (Split-Path $asars[0].FullName -Parent) -Parent) 'BOGUNON DESK.exe'
"RC_GUI_EXE=$exe" >> $env:GITHUB_ENV
Copy-Item "$private/envelope/CANDIDATES.json" "$out/CANDIDATES.json"
Get-Content "$out/CANDIDATES.json" -Raw|Write-Host
@{originalArtifact=16018435728;originalRun=47721738557;sourceSha=$env:RC_PRODUCT_SHA;productCodeIdentical=$true;authenticatedPasses=2;productRebuilt=$false;scope='native maximization and read-only DPI only'}|ConvertTo-Json|Set-Content "$out/REUSE.json"
