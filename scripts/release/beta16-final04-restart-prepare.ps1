$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable hosted runner required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Guardian RAM below 4GiB'}
$root=Join-Path $env:RUNNER_TEMP ('final04-restart-'+$env:GITHUB_RUN_ID)
if(Test-Path $root){throw 'Owned root exists'}
$private=Join-Path $root 'private';$evidence=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$evidence|Out-Null
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl $private $acl
"RC_PRIVATE=$private" >> $env:GITHUB_ENV
"RC_EVIDENCE=$evidence" >> $env:GITHUB_ENV
$zip=Join-Path $private 'envelope.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16036970724/zip > $zip
if($LASTEXITCODE -or (Get-FileHash $zip).Hash -ine '62e19135e676a7bf8d3b8de3d8dbc47f0c1e38294aac04ba0e6a2924656446ba'){throw 'Approved envelope mismatch'}
Expand-Archive $zip (Join-Path $private 'envelope')
$cipher=Join-Path $private 'envelope/candidates.zip.bogc'
$plain=Join-Path $private 'candidates.zip'
$auth=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $plain --expected-sha256=FB81828DBD0BF5D1E9ECC4AB5F1AE2161B5F294B2B9C7D7FCDF35A528D9C4057
if($LASTEXITCODE){throw 'Authentication failed'}
$proof=$auth|ConvertFrom-Json
if($proof.authenticatedPasses -ne 2 -or !$proof.committed -or !$proof.inputUnchanged){throw 'Incomplete authentication'}
if((Get-FileHash $plain).Hash -ine 'F2AC0149242A2B68074C85695E680D33A8C13BAB5F2019372E0561D669CB4B03'){throw 'ZIP mismatch'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$a=[IO.Compression.ZipFile]::OpenRead($plain)
try{$entry=@($a.Entries|Where-Object FullName -CEQ 'BOGUNON-DESK-2.0.0-beta.16-win-x64.exe');if($entry.Count -ne 1){throw 'Portable ambiguous'};$portable=Join-Path $private 'portable.exe';[IO.Compression.ZipFileExtensions]::ExtractToFile($entry[0],$portable,$false)}finally{$a.Dispose()}
if((Get-FileHash $portable).Hash -ine 'DE933C1840823B234120F824754298A8BFDB3A2F5F39177E9D641A7C843C4958'){throw 'Portable mismatch'}
& 7z x $portable "-o$private/outer" -y|Out-Null;if($LASTEXITCODE){throw 'Outer extraction failed'}
$inner=@(Get-ChildItem "$private/outer" -Recurse -File -Filter '*.7z');if($inner.Count -ne 1){throw 'Payload ambiguous'}
& 7z x $inner[0].FullName "-o$private/runtime" -y|Out-Null;if($LASTEXITCODE){throw 'Runtime extraction failed'}
$exe=@(Get-ChildItem "$private/runtime" -Recurse -File -Filter 'BOGUNON DESK.exe');if($exe.Count -ne 1){throw 'Runtime ambiguous'}
"RC_GUI_EXE=$($exe[0].FullName)" >> $env:GITHUB_ENV
@{sourceSha='a4166ede8be4e88d396350774891778ab0877c59';encryptedArtifact=16036970724;authenticatedPasses=2;portableSha256=(Get-FileHash $portable).Hash;rebuilt=$false}|ConvertTo-Json|Set-Content "$evidence/PROVENANCE.json"
