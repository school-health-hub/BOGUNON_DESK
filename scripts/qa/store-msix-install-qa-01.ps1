$ErrorActionPreference='Stop'
$root=Join-Path $env:RUNNER_TEMP ("store-msix-install-"+$env:GITHUB_RUN_ID+"-"+$env:GITHUB_RUN_ATTEMPT)
if(Test-Path $root){throw 'QA root already exists'}
$private=Join-Path $root 'private'
$export=Join-Path $root 'evidence'
New-Item -ItemType Directory $private,$export | Out-Null
"STORE_INSTALL_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
}
Set-Acl -LiteralPath $private -AclObject $acl
try{
 if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 1){throw 'Insufficient RAM for limited inspection'}
 if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary-safe native redirection unavailable'}
 if([string]::IsNullOrWhiteSpace($env:BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE)){throw 'Approved artifact secret unavailable'}
 $os=Get-CimInstance Win32_OperatingSystem
 @{caption=$os.Caption;version=$os.Version;build=$os.BuildNumber;architecture=$os.OSArchitecture;runner='windows-2022';isolatedDisposableRunner=$true;schoolPcAccess=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'ENVIRONMENT.json')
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
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $zip=[IO.Compression.ZipFile]::OpenRead($msix)
 try{
  $signatureEntries=@($zip.Entries|Where-Object FullName -CEQ 'AppxSignature.p7x')
  $manifestEntries=@($zip.Entries|Where-Object FullName -CEQ 'AppxManifest.xml')
  if($manifestEntries.Count -ne 1){throw 'Manifest missing or duplicated'}
  $reader=[IO.StreamReader]::new($manifestEntries[0].Open())
  try{$manifestText=$reader.ReadToEnd()}finally{$reader.Dispose()}
 }finally{$zip.Dispose()}
 $doc=[xml]$manifestText
 $identity=$doc.Package.Identity
 if($identity.Name -cne 'BogunonDesk.StoreNoFinanceTrial' -or $identity.Publisher -cne 'CN=BOGUNON-PRIVATE-QA' -or $identity.Version -cne '2.0.16.0' -or $identity.ProcessorArchitecture -cne 'x64'){throw 'Unexpected package identity'}
 [IO.File]::WriteAllText((Join-Path $export 'ORIGINAL-AppxManifest.xml'),$manifestText)
 $sdk=Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits/10/bin'
 $packers=@(Get-ChildItem $sdk -Directory|Where-Object Name -Match '^10\.\d+\.\d+\.\d+$'|Sort-Object {[version]$_.Name} -Descending|ForEach-Object {Join-Path $_.FullName 'x64/makeappx.exe'}|Where-Object {Test-Path $_})
 if($packers.Count -eq 0){throw 'SDK package inspector unavailable'}
 $makeappx=$packers[0]
 $unpacked=Join-Path $private 'unpacked'
 & $makeappx unpack /p $msix /d $unpacked | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Existing package unpack inspection failed'}
 $signtool=Join-Path (Split-Path $makeappx -Parent) 'signtool.exe'
 $signature=Get-AuthenticodeSignature -LiteralPath $msix
 $signExit=$null;$noSignatureMessage=$false
 if(Test-Path $signtool){
  $signOutput=& $signtool verify /pa /all $msix 2>&1
  $signExit=$LASTEXITCODE
  $noSignatureMessage=($signOutput -join ' ') -match 'No signature found|not signed|0x800B0100'
 }
 # Read AppX availability/current-user trial registration in Windows PowerShell;
 # do not register, remove, alter trust, or change machine policy.
 $probe=@'
$ErrorActionPreference='Stop'
$result=@{addAvailable=[bool](Get-Command Add-AppxPackage -ErrorAction SilentlyContinue);removeAvailable=[bool](Get-Command Remove-AppxPackage -ErrorAction SilentlyContinue);queryAvailable=[bool](Get-Command Get-AppxPackage -ErrorAction SilentlyContinue)}
try{$result.existingTrialRegistrations=@(Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial -ErrorAction Stop).Count;$result.querySucceeded=$true}catch{$result.querySucceeded=$false;$result.queryErrorHresult=$_.Exception.HResult}
$result.services=@(Get-Service AppXSvc,ClipSVC,StateRepository -ErrorAction SilentlyContinue|ForEach-Object{@{name=$_.Name;status=[string]$_.Status}})
$result|ConvertTo-Json -Depth 5 -Compress
'@
 $probeFile=Join-Path $private 'appx-readonly-probe.ps1'
 [IO.File]::WriteAllText($probeFile,$probe,[Text.UTF8Encoding]::new($false))
 $winPs=Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/powershell.exe'
 $probeText=& $winPs -NoProfile -NonInteractive -File $probeFile
 if($LASTEXITCODE -ne 0){throw 'Read-only AppX environment probe failed'}
 $availability=$probeText|ConvertFrom-Json
 $availability|ConvertTo-Json -Depth 6|Set-Content (Join-Path $export 'APPX-ENVIRONMENT.json')
 if($availability.querySucceeded -and $availability.existingTrialRegistrations -ne 0){throw 'Preexisting trial registration: ownership not ours; no changes permitted'}
 $tools=Join-Path $private 'tools'
 npm install --prefix $tools --ignore-scripts --no-audit --no-fund --no-package-lock @electron/asar@4.0.1 | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Pinned inspection tool unavailable'}
 node scripts/qa/store-msix-install-inspect.mjs $tools $unpacked (Join-Path $export 'PACKAGE-INSPECTION.json')
 if($LASTEXITCODE -ne 0){throw 'Package content/source mismatch'}
 $trust=@{signatureStatus=[string]$signature.Status;signatureFootprintPresent=($signatureEntries.Count -eq 1);signerCertificatePresent=($null -ne $signature.SignerCertificate);signtoolExitCode=$signExit;signtoolReportsNoSignature=$noSignatureMessage;name=[string]$identity.Name;publisher=[string]$identity.Publisher;version=[string]$identity.Version;architecture=[string]$identity.ProcessorArchitecture;identityIsStoreAssigned=$false;trustStoreModified=$false;certificateCreatedOrPurchased=$false}
 $trust|ConvertTo-Json|Set-Content (Join-Path $export 'TRUST-IDENTITY.json')
 # This immutable candidate is expected to be unsigned. Never turn the missing
 # signature into an install success through AllowUnsigned or loose registration.
 if($signatureEntries.Count -ne 0 -or $signature.Status -eq 'Valid'){throw 'Unexpected signing state of pinned unsigned candidate; manual review required'}
 $result=@{
  verdict='HOLD';verificationProcedure='PASS';controllerSha=$env:GITHUB_SHA;sourceSha='19816a6f13ff3e0659b0ce8f301ee0f93a5ce522'
  msixSha256=$hash;signatureStatus=[string]$signature.Status;signatureFootprintPresent=$false;signtoolExitCode=$signExit
  packageAnalysis='PASS';installation='NOT RUN';installedExecution='NOT RUN';financeInstalledRuntime='NOT RUN';googleInstalledRuntime='NOT RUN'
  normalDataNonAccessRuntime='NOT RUN';restart='NOT RUN';uninstall='NOT RUN';samePackageReinstall='NOT RUN';versionUpdate='NOT RUN'
  reasonCode='UNSIGNED_PACKAGE_AND_PLACEHOLDER_IDENTITY';registrationAttempted=$false;packageRebuilt=$false;packageResigned=$false
  allowUnsignedUsed=$false;looseRegistrationUsed=$false;developerModeChanged=$false;storeSubmission='NOT RUN';existingInstallationsModified=$false
 }
 $result|ConvertTo-Json|Set-Content (Join-Path $export 'RESULT.json')
 $result|ConvertTo-Json -Compress|Write-Host
}finally{
 $owned=@(Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith($private,[StringComparison]::OrdinalIgnoreCase)})
 if($owned.Count -ne 0){throw 'Unexpected process using private QA payload; no force termination'}
 if(Test-Path $private){Remove-Item -LiteralPath $private -Recurse -Force}
 @{privateGeneratedFilesRemoved=(-not (Test-Path $private));ownedApplicationProcesses=$owned.Count;applicationLaunched=$false;existingInstallationsModified=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'CLEANUP.json')
 if(Test-Path $private){throw 'Private QA cleanup failed'}
}
