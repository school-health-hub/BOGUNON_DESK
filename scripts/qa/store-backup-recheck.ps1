$ErrorActionPreference='Stop'
$root=Join-Path $env:RUNNER_TEMP ('store-backup-recheck-'+$env:GITHUB_RUN_ID)
$private=Join-Path $root 'private';$export=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$export|Out-Null
"STORE_BACKUP_RECHECK_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
Set-Acl -LiteralPath $private -AclObject $acl
try{
 $outer=Join-Path $private 'artifact.zip'
 gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15701181049/zip > $outer
 if($LASTEXITCODE -ne 0 -or (Get-FileHash $outer).Hash -ine 'c322c903866968ba18c6c3ee271c62eac1606c1dbcaf5b348b52dbac6c12913a'){throw 'Pinned artifact mismatch'}
 Expand-Archive $outer (Join-Path $private 'envelope')
 $sum=Get-Content (Join-Path $private 'envelope/ENCRYPTED-SHA256SUMS.txt') -Raw
 if($sum.Trim() -notmatch '^([A-Fa-f0-9]{64})\s+\*?msix-trial\.bogc$'){throw 'Invalid cipher manifest'}
 $expected=$Matches[1];$cipher=Join-Path $private 'envelope/msix-trial.bogc'
 if((Get-FileHash $cipher).Hash -ine $expected){throw 'Cipher mismatch'}
 $msix=Join-Path $private 'source.msix'
 $raw=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $msix "--expected-sha256=$expected"
 if($LASTEXITCODE -ne 0){throw 'GCM decryption failed'}
 $verified=$raw|ConvertFrom-Json
 if($verified.authenticatedPasses -ne 2 -or !$verified.committed -or !$verified.inputUnchanged -or (Get-FileHash $msix).Hash -cne 'B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00'){throw 'Immutable MSIX mismatch'}
 @{productSource=$env:BOGUNON_QA_PRODUCT_SOURCE;sourceMsixSha256=(Get-FileHash $msix).Hash;rebuilt=$false;authenticatedPasses=2}|ConvertTo-Json|Set-Content (Join-Path $export 'REUSE.json')
 npm ci --ignore-scripts --no-audit --no-fund | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Locked QA dependencies unavailable'}
 & ./scripts/qa/store-backup-installed.ps1 -Msix $msix -PrivateRoot $private -Evidence $export
 $result=Get-Content (Join-Path $export 'STORE-BACKUP-INSTALL-QA.json') -Raw|ConvertFrom-Json
 if($result.status -ne 'PASS'){throw 'Installed backup recheck incomplete'}
}finally{
 if(Test-Path $private){Remove-Item -LiteralPath $private -Recurse -Force}
 @{privateFilesRemoved=!(Test-Path $private);productRebuilt=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'RECHECK-CLEANUP.json')
}
