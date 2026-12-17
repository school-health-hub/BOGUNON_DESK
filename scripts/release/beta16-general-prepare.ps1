$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:GITHUB_REF -cne 'refs/heads/release/beta16-general-no-google'){throw 'Hosted candidate branch required'}
if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary-safe PowerShell required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Guardian packaging RAM below 4GiB'}
$root=Join-Path $env:RUNNER_TEMP ('beta16-general-'+$env:GITHUB_RUN_ID)
$private=Join-Path $root 'private';$export=Join-Path $root 'evidence'
if(Test-Path $root){throw 'Owned root exists'}
New-Item -ItemType Directory $private,$export|Out-Null
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl $private $acl
"RC_ROOT=$root" >> $env:GITHUB_ENV
"RC_EVIDENCE=$export" >> $env:GITHUB_ENV
"RC_PRIVATE=$private" >> $env:GITHUB_ENV
$env:RC_EVIDENCE=$export
$env:RC_PRIVATE=$private
$env:RC_ROOT=$root
git diff --exit-code 0d3082963fa3914cfc605220a832f189cab0fbf4 HEAD -- tools src-tauri package.json package-lock.json
if($LASTEXITCODE){throw 'Native/dependency source changed; approved reuse forbidden'}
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

$resources=Split-Path $asars[0].FullName -Parent
foreach($cli in @('my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli')){
 $from=Join-Path $resources $cli
 if(!(Test-Path "$from/$cli.exe") -or ($cli -in @('chatgpt-auth-cli','record-helper-cli') -and !(Test-Path "$from/manifest.json"))){throw 'Native provenance missing'}
 New-Item -ItemType Directory "build/$cli" -Force|Out-Null
 Copy-Item "$from/*" "build/$cli/" -Recurse
 "$((Get-FileHash "$from/$cli.exe").Hash)  $cli.exe"|Add-Content "$export/NATIVE-SHA256.txt"
}
@{approvedSource='0d3082963fa3914cfc605220a832f189cab0fbf4';newSource=$env:GITHUB_SHA;originalEnvelopeHashVerified=$true;authenticatedPasses=2;nativeSourceUnchanged=$true;nativeCliCount=5;rustRebuilt=$false}|ConvertTo-Json|Set-Content "$export/NATIVE-REUSE.json"

"RC_APPROVED_EXE=$(Join-Path (Split-Path $resources -Parent) 'BOGUNON DESK.exe')" >> $env:GITHUB_ENV
# Canonical extraction bytes, identical Git blobs and index; existing native contract.
git config --local core.autocrlf input
git config --local core.eol lf
'src-tauri/src/record_helper_import/** text eol=lf'|Add-Content .git/info/attributes
node -e "const cp=require('child_process'),fs=require('fs');for(const p of cp.execFileSync('git',['ls-files','src-tauri/src/record_helper_import'],{encoding:'utf8'}).trim().split(/\r?\n/))fs.writeFileSync(p,cp.execFileSync('git',['show','HEAD:'+p]));"
if($LASTEXITCODE){throw 'Canonical source checkout failed'}
git add --renormalize -- src-tauri/src/record_helper_import
git diff --cached --exit-code HEAD
if($LASTEXITCODE){throw 'Canonical checkout changed source tree'}

node scripts/release/beta16-general-native-checkout.mjs
if($LASTEXITCODE){throw 'Exact approved native source/provenance unavailable'}
