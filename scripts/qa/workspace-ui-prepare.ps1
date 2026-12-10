$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable hosted runner required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Guardian RAM below 4GiB'}
$root=Join-Path $env:RUNNER_TEMP ('desk1516-'+$env:GITHUB_RUN_ID)
if(Test-Path $root){throw 'Owned root exists'}
$private=Join-Path $root 'private';$evidence=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$evidence|Out-Null
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl $private $acl
"RC_PRIVATE=$private" >> $env:GITHUB_ENV
"RC_EVIDENCE=$evidence" >> $env:GITHUB_ENV
$env:RC_PRIVATE=$private;$env:RC_EVIDENCE=$evidence
$zip=Join-Path $private 'envelope.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16467473857/zip > $zip
if($LASTEXITCODE -or (Get-FileHash $zip).Hash -ine '71d749626ac9f9d5e6e77cfb8759d3c5fa4d5e2bb01b570cfbb2b6ff1193fe7a'){throw 'Approved envelope mismatch'}
Expand-Archive $zip (Join-Path $private 'envelope')
$cipher=Join-Path $private 'envelope/candidates.zip.bogc'
$plain=Join-Path $private 'candidates.zip'
$auth=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $plain --expected-sha256=D0A9B586FEE3A755E4826E396BF65891920ABDC388D13ECE6D03BEF4152AC688
if($LASTEXITCODE){throw 'Authentication failed'}
$proof=$auth|ConvertFrom-Json
if($proof.authenticatedPasses -ne 2 -or !$proof.committed -or !$proof.inputUnchanged){throw 'Incomplete authentication'}
if((Get-FileHash $plain).Hash -ine 'DC85A0E66D3BDBD4925A23815DD6D86F0CBF06CA13FF38B85420B419B0005E33'){throw 'ZIP mismatch'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$a=[IO.Compression.ZipFile]::OpenRead($plain)
try{$entry=@($a.Entries|Where-Object FullName -CEQ 'BOGUNON-DESK-2.0.0-beta.16-win-x64.exe');if($entry.Count -ne 1){throw 'Portable ambiguous'};$portable=Join-Path $private 'portable.exe';[IO.Compression.ZipFileExtensions]::ExtractToFile($entry[0],$portable,$false)}finally{$a.Dispose()}
if((Get-FileHash $portable).Hash -ine '1AEE3494368CE1B17BD71AB338F1142038F9A5DE43C2F9BFDC8C8BAA043AAA05'){throw 'Portable mismatch'}
& 7z x $portable "-o$private/outer" -y|Out-Null;if($LASTEXITCODE){throw 'Outer extraction failed'}
$inner=@(Get-ChildItem "$private/outer" -Recurse -File -Filter '*.7z');if($inner.Count -ne 1){throw 'Payload ambiguous'}
& 7z x $inner[0].FullName "-o$private/runtime" -y|Out-Null;if($LASTEXITCODE){throw 'Runtime extraction failed'}
$exe=@(Get-ChildItem "$private/runtime" -Recurse -File -Filter 'BOGUNON DESK.exe');if($exe.Count -ne 1){throw 'Runtime ambiguous'}
"RC_APPROVED_EXE=$($exe[0].FullName)" >> $env:GITHUB_ENV
@{sourceSha='330087589eabf020bb702a660353cc54ef61c9ce';encryptedArtifact=16467473857;authenticatedPasses=2;portableSha256=(Get-FileHash $portable).Hash;rebuilt=$false}|ConvertTo-Json|Set-Content "$evidence/PROVENANCE.json"

"TD2_ROOT=$root" >> $env:GITHUB_ENV
"TD2_EVIDENCE_ROOT=$evidence" >> $env:GITHUB_ENV
git diff --exit-code a4166ede8be4e88d396350774891778ab0877c59 HEAD -- tools src-tauri scripts/electron-p0/build-finance.mjs scripts/electron-p0/build-excel.mjs scripts/electron-p0/build-chatgpt.mjs scripts/electron-p0/build-record.mjs scripts/electron-p0/build-official-document.mjs
if($LASTEXITCODE){throw 'Native source changed'}
$resources=Join-Path $exe[0].DirectoryName 'resources'
foreach($cli in @('my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli')){
 $from=Join-Path $resources $cli
 if(!(Test-Path "$from/$cli.exe")){throw 'Native input missing'}
 New-Item -ItemType Directory "build/$cli" -Force|Out-Null
 Copy-Item "$from/*" "build/$cli/" -Recurse
 "$((Get-FileHash "$from/$cli.exe").Hash)  $cli.exe"|Add-Content "$evidence/NATIVE-SHA256SUMS.txt"
}
git config --local core.autocrlf input
git config --local core.eol lf
'src-tauri/src/record_helper_import/** text eol=lf'|Add-Content .git/info/attributes
node -e "const cp=require('child_process'),fs=require('fs');for(const p of cp.execFileSync('git',['ls-files','src-tauri/src/record_helper_import'],{encoding:'utf8'}).trim().split(/\r?\n/))fs.writeFileSync(p,cp.execFileSync('git',['show','HEAD:'+p]));"
if($LASTEXITCODE){throw 'Canonical source checkout failed'}
git add --renormalize -- src-tauri/src/record_helper_import
git diff --cached --exit-code HEAD
if($LASTEXITCODE){throw 'Native source normalization changed code'}
node scripts/release/beta16-general-native-checkout.mjs
if($LASTEXITCODE){throw 'Native provenance contract failed'}

$financeFrom='build/my-finance-cli/my-finance-cli.exe';$financeTo='tools/my-finance-cli/target/debug/my-finance-cli.exe'
if(Test-Path $financeTo){throw 'Existing native QA target preserved'}
New-Item -ItemType Directory (Split-Path $financeTo) -Force|Out-Null
Copy-Item $financeFrom $financeTo
if((Get-FileHash $financeFrom).Hash -cne (Get-FileHash $financeTo).Hash){throw 'Finance QA runtime differs'}
