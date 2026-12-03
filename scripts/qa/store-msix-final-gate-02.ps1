$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows'){throw 'Disposable hosted Windows required'}
$os=Get-CimInstance Win32_OperatingSystem
if($env:PROCESSOR_ARCHITECTURE -ne 'AMD64' -or -not [Environment]::UserInteractive -or [Diagnostics.Process]::GetCurrentProcess().SessionId -eq 0){throw 'Interactive x64 Windows required'}
$root=Join-Path $env:RUNNER_TEMP ('msix-final-gate-'+$env:GITHUB_RUN_ID)
$private=Join-Path $root 'private';$export=Join-Path $root 'evidence'
if(Test-Path $root){throw 'QA root exists'}
New-Item -ItemType Directory $private,$export|Out-Null
"STORE_TEST_SIGN_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
Set-Acl -LiteralPath $private -AclObject $acl
$thumb=$null;$registered=$false;$packageFullName=$null
$result=@{verdict='HOLD';controllerSha=$env:GITHUB_SHA;productSource='19816a6f13ff3e0659b0ce8f301ee0f93a5ce522';signing='NOT RUN';install='NOT RUN';runtime='NOT RUN';reinstall='NOT RUN';versionUpdate='NOT RUN';nativeCliExecution='NOT RUN';ocrExecution='NOT RUN'}
try{
 # Appx on Server2022 requires Windows PowerShell; use the supported compatibility bridge.
 Import-Module Appx -UseWindowsPowerShell -ErrorAction Stop
 $existing=@(Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial -ErrorAction Stop)
 if($existing.Count){throw 'Preexisting package not owned by this run'}
 $normalProfile=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0'
 $defaultStore=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0-STORE'
 if((Test-Path $normalProfile) -or (Test-Path $defaultStore)){throw 'Disposable default-profile experiment requires no preexisting profiles'}
 if(([double]$os.FreePhysicalMemory/1MB) -lt 1.5){throw 'Guardian RAM below single GUI threshold'}
 @{availableRamGiB=([double]$os.FreePhysicalMemory/1MB);guiMinimumGiB=1.5;normalProfilePreexisting=$false;storeProfilePreexisting=$false}|ConvertTo-Json|Set-Content (Join-Path $export 'GUARDIAN.json')
 @{caption=$os.Caption;version=$os.Version;architecture=$os.OSArchitecture;imageVersion=$env:ImageVersion;disposable=$true;interactive=[Environment]::UserInteractive}|ConvertTo-Json|Set-Content (Join-Path $export 'ENVIRONMENT.json')
 if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary safe redirection required'}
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
 $signers=@(Get-ChildItem $sdk -Directory|Where-Object Name -Match '^10\.\d+\.\d+\.\d+$'|Sort-Object {[version]$_.Name} -Descending|ForEach-Object {Join-Path $_.FullName 'x64/signtool.exe'}|Where-Object {Test-Path $_})
 if(!$signers.Count){throw 'Native SignTool unavailable'}
 $signtool=$signers[0]
 $copy=Join-Path $private 'signed-qa-copy.msix';Copy-Item -LiteralPath $msix -Destination $copy
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $zip=[IO.Compression.ZipFile]::OpenRead($copy)
 try{$reader=[IO.StreamReader]::new($zip.GetEntry('AppxManifest.xml').Open());try{$manifest=[xml]$reader.ReadToEnd()}finally{$reader.Dispose()}}finally{$zip.Dispose()}
 if($manifest.Package.Identity.Publisher -cne 'CN=BOGUNON-PRIVATE-QA' -or $manifest.Package.Identity.Name -cne 'BogunonDesk.StoreNoFinanceTrial'){throw 'Publisher mismatch'}
 $cert=New-SelfSignedCertificate -Type Custom -Subject 'CN=BOGUNON-PRIVATE-QA' -KeyUsage DigitalSignature -FriendlyName ('BOGUNON disposable QA '+$env:GITHUB_RUN_ID) -CertStoreLocation Cert:\CurrentUser\My -KeyExportPolicy NonExportable -HashAlgorithm SHA256 -KeyLength 2048 -KeyAlgorithm RSA -NotAfter (Get-Date).AddDays(1) -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3','2.5.29.19={text}CA=false')
 $thumb=$cert.Thumbprint
 & $signtool sign /fd SHA256 /sha1 $thumb /s My $copy | Out-Null
 if($LASTEXITCODE -ne 0){throw 'SignTool signing failed'}
 $public=Join-Path $private 'qa-public-only.cer'
 Export-Certificate -Cert $cert -FilePath $public | Out-Null
 Import-Certificate -FilePath $public -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
 & $signtool verify /pa /all $copy | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Signature trust verification failed'}
 $sig=Get-AuthenticodeSignature -LiteralPath $copy
 if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -cne 'CN=BOGUNON-PRIVATE-QA' -or $sig.SignerCertificate.Thumbprint -cne $thumb){throw 'Signature publisher mismatch'}
 if((Get-FileHash $msix).Hash -cne $hash){throw 'Original MSIX changed'}
 $result.signing='PASS';$result.signedCopySha256=(Get-FileHash $copy).Hash;$result.signedCopyBytes=(Get-Item $copy).Length;$result.originalUnchanged=$true
 $result|ConvertTo-Json|Set-Content (Join-Path $export 'SIGNATURE.json')
 # No AllowUnsigned, loose registration, policy changes or forced application shutdown.
 Add-AppxPackage -Path $copy -ErrorAction Stop
 $pkg=Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial -ErrorAction Stop
 if(!$pkg -or $pkg.Publisher -cne 'CN=BOGUNON-PRIVATE-QA'){throw 'Registered identity mismatch'}
 $registered=$true;$packageFullName=$pkg.PackageFullName;$result.install='PASS'
 $result.installedVersion=[string]$pkg.Version;$result.packageFullName=$packageFullName
 $tools=Join-Path $private 'tools'
 npm install --prefix $tools --ignore-scripts --no-audit --no-fund --no-package-lock @playwright/test@1.58.2 | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Pinned Electron QA tool unavailable'}

 $exe=Join-Path $pkg.InstallLocation 'app/BOGUNON DESK.exe'
 $profileRoot=Join-Path $private 'runtime'
 node scripts/qa/store-msix-final-gate-runtime.mjs $tools $exe $profileRoot $export first
 if($LASTEXITCODE -ne 0){throw 'x64 first launch failed'}
 node scripts/qa/store-msix-final-gate-runtime.mjs $tools $exe $profileRoot $export restart
 if($LASTEXITCODE -ne 0){throw 'x64 restart failed'}
 $result.runtime='PASS'
 $runtime=Get-Content (Join-Path $export 'X64-restart.json') -Raw|ConvertFrom-Json
 # Inspect only this run's synthetic Store profile and its own package container.
 $container=Join-Path $env:LOCALAPPDATA ('Packages/'+$pkg.PackageFamilyName)
 $logical=$runtime.eventFile
 $files=@()
 if(Test-Path $logical){$files+=Get-Item -LiteralPath $logical}
 if(Test-Path $container){$files+=@(Get-ChildItem -LiteralPath $container -Filter events.json -File -Recurse -ErrorAction Stop)}
 $files=@($files|Sort-Object FullName -Unique|Where-Object {(Get-FileHash -LiteralPath $_.FullName).Hash -ieq $runtime.eventSha256})
 $before=@($files|ForEach-Object {@{path=$_.FullName;sha256=(Get-FileHash -LiteralPath $_.FullName).Hash;bytes=$_.Length;insidePackageContainer=$_.FullName.StartsWith($container,[StringComparison]::OrdinalIgnoreCase)}})
 @{logicalPaths=$runtime.paths;physicalMatches=$before;eventVisibleInsideAppHash=$runtime.eventSha256;packageContainer=$container}|ConvertTo-Json -Depth 6|Set-Content (Join-Path $export 'DATA-BEFORE-REMOVE.json')
 Get-Content (Join-Path $export 'DATA-BEFORE-REMOVE.json') -Raw|Write-Host
 Remove-AppxPackage -Package $packageFullName -ErrorAction Stop
 $registered=$false
 if(@(Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial).Count){throw 'Owned package removal failed'}
 $after=@($before|ForEach-Object {@{path=$_.path;exists=(Test-Path -LiteralPath $_.path);insidePackageContainer=$_.insidePackageContainer}})
 @{files=$after;containerExists=(Test-Path $container);normalProfileCreated=(Test-Path $normalProfile)}|ConvertTo-Json -Depth 5|Set-Content (Join-Path $export 'DATA-AFTER-REMOVE.json')
 Get-Content (Join-Path $export 'DATA-AFTER-REMOVE.json') -Raw|Write-Host
 Add-AppxPackage -Path $copy -ErrorAction Stop
 $registered=$true
 $pkg=Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial
 $packageFullName=$pkg.PackageFullName
 node scripts/qa/store-msix-final-gate-runtime.mjs $tools (Join-Path $pkg.InstallLocation 'app/BOGUNON DESK.exe') $profileRoot $export reinstall
 if($LASTEXITCODE -ne 0){throw 'x64 reinstall launch failed'}
 $r=Get-Content (Join-Path $export 'X64-reinstall.json') -Raw|ConvertFrom-Json
 $result.reinstall='PASS'
 $result.defaultStoreDataAfterReinstall=$r.data
 $result.physicalDataMatches=$before.Count
 $result.normalProfileCreated=(Test-Path $normalProfile)
 if($result.normalProfileCreated){throw 'Standard profile unexpectedly created'}
 $result.verdict='CONDITIONAL'
}catch{
 $result.errorType=$_.Exception.GetType().FullName;$result.errorHresult=$_.Exception.HResult
 $result.errorCode=($_.FullyQualifiedErrorId -split ',')[0]
 $result.errorSummary=$_.Exception.Message.Replace($root,'[QA_ROOT]')
 $result.errorSummary=$_.Exception.Message.Replace($root,'[QA_ROOT]')
 Write-Host ('QA stopped safely: '+$result.errorType+' HRESULT='+$result.errorHresult)
}finally{
 $cleanup=@{certificateCreated=($null -ne $thumb);ownedRegistrationRemoved=$true;certificateRemoved=$true;trustRemoved=$true;privateFilesRemoved=$false;ownedProcesses=0}
 if($registered -and $packageFullName){try{Remove-AppxPackage -Package $packageFullName -ErrorAction Stop}catch{$cleanup.ownedRegistrationRemoved=$false}}
 if($thumb){
  foreach($store in @('Cert:\LocalMachine\TrustedPeople','Cert:\CurrentUser\My')){
   $path=Join-Path $store $thumb
   if(Test-Path $path){if($store -like '*\My'){Remove-Item -LiteralPath $path -DeleteKey -Force}else{Remove-Item -LiteralPath $path -Force}}
  }
  $cleanup.certificateRemoved=!(Test-Path ('Cert:\CurrentUser\My\'+$thumb))
  $cleanup.trustRemoved=!(Test-Path ('Cert:\LocalMachine\TrustedPeople\'+$thumb))
 }
 $cleanup.ownedProcesses=@(Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -and ($_.ExecutablePath.StartsWith($private,[StringComparison]::OrdinalIgnoreCase) -or ($packageFullName -and $_.ExecutablePath.Contains($packageFullName)))}).Count
 if($cleanup.ownedProcesses -eq 0){Remove-Item -LiteralPath $private -Recurse -Force;$cleanup.privateFilesRemoved=!(Test-Path $private)}
 if(!$cleanup.ownedRegistrationRemoved -or !$cleanup.certificateRemoved -or !$cleanup.trustRemoved -or !$cleanup.privateFilesRemoved -or $cleanup.ownedProcesses){$result.verdict='FAIL';$result.cleanup='FAIL'}else{$result.cleanup='PASS'}
 $compat=@(Get-PSSession|Where-Object Name -eq 'WinPSCompatSession')
 if($compat.Count){$compat|Remove-PSSession -ErrorAction Stop}
 $cleanup.compatSessionsRemaining=@(Get-PSSession|Where-Object Name -eq 'WinPSCompatSession').Count
 if($cleanup.compatSessionsRemaining){$result.verdict='FAIL';$result.cleanup='FAIL'}
 $result|ConvertTo-Json -Depth 5|Set-Content (Join-Path $export 'RESULT.json')
 $cleanup|ConvertTo-Json|Set-Content (Join-Path $export 'CLEANUP.json')
 $result|ConvertTo-Json -Depth 5|Write-Host
 $cleanup|ConvertTo-Json|Write-Host
}
