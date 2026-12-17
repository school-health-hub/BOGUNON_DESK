[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$ArtifactZip,
  [string]$PrivateRoot='F:\BOGUNON_OAUTH_QA_PRIVATE'
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath($PrivateRoot).TrimEnd('\')
if($root -ine 'F:\BOGUNON_OAUTH_QA_PRIVATE'){throw 'Use the previously approved private root; no ACL changes are performed.'}
$item=Get-Item -LiteralPath $root
if(-not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Private root must be an existing non-reparse directory.'}
$acl=Get-Acl -LiteralPath $root
$sddl=$acl.Sddl
$me=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$trusted=@($me,'S-1-5-18','S-1-5-32-544')
if(-not $acl.AreAccessRulesProtected){throw 'Existing private ACL inheritance protection was not confirmed. Stop; do not change ACL automatically.'}
foreach($rule in $acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])){
 if($rule.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and $rule.IdentityReference.Value -notin $trusted){throw 'Private ACL includes an unapproved reader/writer. Stop without changing permissions.'}
}
$freeBefore=[double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
if($freeBefore -lt 0.75){throw 'Available RAM is below Guardian light/new-desktop threshold. Stop; do not repeat launches.'}
if((Get-Command node -ErrorAction SilentlyContinue) -eq $null){throw 'Existing Node.js is required; do not install automatically.'}
$outerHash=(Get-FileHash -LiteralPath $ArtifactZip -Algorithm SHA256).Hash
if($outerHash -cne '3E164C2E64B1E61F49E32FD249383E1C10D8555ACAF8D23BE7A44E430FA4D24F'){throw 'Preserved artifact SHA-256 mismatch.'}
$run=[guid]::NewGuid().ToString()
$scratch=Join-Path $root ('.stream-private-'+$run)
$verified=Join-Path $root ('verified-'+$run)
$outputZip=Join-Path $root ('candidates-stream-'+$run+'.zip')
New-Item -ItemType Directory -Path $scratch | Out-Null
$success=$false
try{
 Expand-Archive -LiteralPath $ArtifactZip -DestinationPath "$scratch\outer"
 $inner="$scratch\outer\original-encrypted-artifact.zip"
 if((Get-FileHash -LiteralPath $inner).Hash -cne '13F32077510EC98F2B52B26976589163E1D76EB8AF784FDD2D29A057817EFB52'){throw 'Original encrypted envelope hash mismatch.'}
 Expand-Archive -LiteralPath $inner -DestinationPath "$scratch\envelope"
 $sum=Get-Content -LiteralPath "$scratch\envelope\ENCRYPTED-SHA256SUMS.txt" -Raw
 if($sum -notmatch '^([a-fA-F0-9]{64})  candidates\.zip\.bogc\s*$'){throw 'Invalid ciphertext checksum manifest.'}
 $expected=$Matches[1]
 $cipher="$scratch\envelope\candidates.zip.bogc"
 if((Get-FileHash -LiteralPath $cipher).Hash -ine $expected){throw 'Ciphertext checksum mismatch.'}
 $tool=Join-Path $PSScriptRoot 'google-oauth-stream-decrypt-01.mjs'
 $secure=Read-Host 'Existing artifact passphrase (not Google password)' -AsSecureString
 $pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
 $previousEncoding=$OutputEncoding
 try{
  $OutputEncoding=[Text.UTF8Encoding]::new($false)
  $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  $lines=$plain | & node $tool $cipher $outputZip "--expected-sha256=$expected" --password-stdin
  if($LASTEXITCODE -ne 0){throw 'Streaming decryption failed. Do not extract/run partial output.'}
  $result=($lines -join [Environment]::NewLine)|ConvertFrom-Json
 }finally{
  $plain=$null
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  $OutputEncoding=$previousEncoding
  if($secure -is [IDisposable]){$secure.Dispose()}
 }
 if($result.authenticatedPasses -ne 2 -or -not $result.committed){throw 'Both GCM passes must succeed.'}
 if((Get-FileHash -LiteralPath $outputZip).Hash -ine $result.plaintextSha256){throw 'Committed ZIP hash mismatch.'}
 Expand-Archive -LiteralPath $outputZip -DestinationPath $verified
 $expectedFiles=@(
  @{name='BOGUNON-DESK-2.0.0-beta.16-win-x64.exe';hash='7E619C76350BC2E6345AE5406E1303EFFA389C9184F09B99C9C58F32566CF025'},
  @{name='BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe';hash='DFF5C8BCBAC2D8AA593D2EC8FB084613E000656C1C4A013C5A81C17916E50DCA'}
 )
 foreach($file in $expectedFiles){if((Get-FileHash -LiteralPath (Join-Path $verified $file.name)).Hash -cne $file.hash){throw 'Candidate EXE hash mismatch; do not run.'}}
 if((Get-Acl -LiteralPath $root).Sddl -cne $sddl){throw 'Private ACL changed during the operation; stop.'}
 $freeAfter=[double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
 @{status='PASS';authenticatedPasses=2;zipSha256=$result.plaintextSha256;nodePeakRssBytes=$result.nodePeakRssBytes;availableRamBeforeGiB=[math]::Round($freeBefore,2);availableRamAfterGiB=[math]::Round($freeAfter,2);privateAclUnchanged=$true;portable=Join-Path $verified $expectedFiles[0].name;manualLaunch='NOT RUN; recheck Guardian and use one isolated Portable only';runId=$run}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $verified 'LOCAL-STREAM-RESULT.json') -Encoding UTF8
 $success=$true
 Write-Host "PASS: both GCM passes, ZIP/EXE hashes and unchanged private ACL. Peak Node RSS bytes: $($result.nodePeakRssBytes)"
 Write-Host "Verified Portable: $(Join-Path $verified $expectedFiles[0].name)"
 Write-Host "Available RAM after decryption GiB: $([math]::Round($freeAfter,2)). No app was launched."
}finally{
 # Only this invocation's newly created scratch directory. Never touch prior QA/user files.
 if(Test-Path -LiteralPath $scratch){Remove-Item -LiteralPath $scratch -Recurse -Force}
 if(-not $success){Write-Host 'FAIL: do not run any output. Existing artifacts/ACL/profile were not changed.'}
}
