$ErrorActionPreference='Stop'
$root=Join-Path $env:RUNNER_TEMP ('msix-cli-diag-'+$env:GITHUB_RUN_ID)
$private=Join-Path $root 'private';$export=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$export|Out-Null
"STORE_CLI_DIAG_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
Set-Acl $private $acl
try{
 $envelope=Join-Path $private 'artifact.zip'
 gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15693275189/zip > $envelope
 if($LASTEXITCODE -ne 0){throw 'Original encrypted artifact unavailable'}
 if((Get-FileHash $envelope).Hash -cne 'A74160D057B9FCD6BF4287140AB0D145E8F91169672EDF98F129C08CBFF2FCE9'){throw 'Artifact digest mismatch'}
 Expand-Archive $envelope (Join-Path $private 'envelope')
 $sum=Get-Content (Join-Path $private 'envelope/ENCRYPTED-SHA256SUMS.txt') -Raw
 if($sum.Trim() -notmatch '^([A-Fa-f0-9]{64})\s+\*?msix-trial\.bogc$'){throw 'Cipher checksum manifest invalid'}
 $expected=$Matches[1]
 $cipher=Join-Path $private 'envelope/msix-trial.bogc'
 if((Get-FileHash $cipher).Hash -ine $expected){throw 'Cipher hash mismatch'}
 $msix=Join-Path $private 'original-store-no-finance.msix'
 $text=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $msix "--expected-sha256=$expected"
 if($LASTEXITCODE -ne 0){throw 'Authenticated decryption failed'}
 $decryption=$text|ConvertFrom-Json
 if($decryption.authenticatedPasses -ne 2 -or -not $decryption.committed -or -not $decryption.inputUnchanged){throw 'Incomplete GCM authentication'}
 $hash=(Get-FileHash $msix).Hash
 if($hash -cne 'AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268' -or (Get-Item $msix).Length -ne 264491179){throw 'Approved MSIX bytes mismatch'}
 @{status='PASS';artifactId=15693275189;artifactSha256=(Get-FileHash $envelope).Hash;msixSha256=$hash;bytes=(Get-Item $msix).Length;authenticatedPasses=2;sourceSha='19816a6f13ff3e0659b0ce8f301ee0f93a5ce522';productRebuilt=$false;packageModified=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'HASH-VERIFY.json')

 $sdk=Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits/10/bin'
 $packer=@(Get-ChildItem $sdk -Directory|Where-Object Name -Match '^10\.\d+\.\d+\.\d+$'|Sort-Object {[version]$_.Name} -Descending|ForEach-Object {Join-Path $_.FullName 'arm64/makeappx.exe'}|Where-Object {Test-Path $_})[0]
 $unpacked=Join-Path $private 'unpacked'
 & $packer unpack /p $msix /d $unpacked | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Unpack failed'}
 node scripts/qa/store-msix-test-sign-cli-diagnostic.mjs (Join-Path $unpacked 'app/resources') $private $export unused
}finally{
 Remove-Item -LiteralPath $private -Recurse -Force
 @{privateRemoved=!(Test-Path $private);trustModified=$false;installationAttempted=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'CLEANUP.json')
}
