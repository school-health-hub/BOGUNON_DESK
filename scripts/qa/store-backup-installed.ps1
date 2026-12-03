param([Parameter(Mandatory=$true)][string]$Msix,[Parameter(Mandatory=$true)][string]$PrivateRoot,[Parameter(Mandatory=$true)][string]$Evidence)
$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64' -or ![Environment]::UserInteractive){throw 'Disposable interactive hosted x64 required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 1.5){throw 'Guardian GUI RAM threshold'}
$private=Join-Path $PrivateRoot 'installed-backup-qa';New-Item -ItemType Directory $private|Out-Null
$export=$Evidence;$msix=$Msix;$hash=(Get-FileHash $msix).Hash
$source=if($env:BOGUNON_QA_PRODUCT_SOURCE){$env:BOGUNON_QA_PRODUCT_SOURCE}else{$env:GITHUB_SHA}
$thumb=$null;$registered=$false;$packageFullName=$null
$result=@{status='FAIL';sourceSha=$source;originalMsixSha256=$hash;nativePicker='NOT RUN';backupRestore='NOT RUN';corruptProtection='NOT RUN';versionUpdate='NOT RUN'}
try{
 Import-Module Appx -UseWindowsPowerShell -ErrorAction Stop
 if(@(Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial).Count){throw 'Unowned existing package'}
 $normal=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0';$store=Join-Path $env:APPDATA 'BOGUNON-DESK-ELECTRON-P0-STORE'
 if((Test-Path $normal) -or (Test-Path $store)){throw 'Unowned default data exists'}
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

 $result.signedCopySha256=(Get-FileHash $copy).Hash;$result.signedCopyBytes=(Get-Item $copy).Length
 Add-AppxPackage -Path $copy -ErrorAction Stop
 $registered=$true;$pkg=Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial;$packageFullName=$pkg.PackageFullName
 if(!$pkg -or $pkg.Publisher -cne 'CN=BOGUNON-PRIVATE-QA'){throw 'Installed identity mismatch'}
 $runtime=Join-Path $private 'runtime'
 & node scripts/qa/store-backup-installed-runtime.mjs (Join-Path $pkg.InstallLocation 'app/BOGUNON DESK.exe') $runtime $export export $source
 if($LASTEXITCODE -ne 0){throw 'Backup export UI failed'}
 $backup=Join-Path $runtime 'external/data.bogbackup'
 $backupHash=(Get-FileHash $backup).Hash
 $result.externalBackupSha256=$backupHash;$result.externalBackupBytes=(Get-Item $backup).Length
 Remove-AppxPackage -Package $packageFullName -ErrorAction Stop;$registered=$false
 if(@(Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial).Count){throw 'Removal failed'}
 if((Get-FileHash $backup).Hash -cne $backupHash){throw 'External backup changed during uninstall'}
 Add-AppxPackage -Path $copy -ErrorAction Stop;$registered=$true
 $pkg=Get-AppxPackage -Name BogunonDesk.StoreNoFinanceTrial;$packageFullName=$pkg.PackageFullName
 & node scripts/qa/store-backup-installed-runtime.mjs (Join-Path $pkg.InstallLocation 'app/BOGUNON DESK.exe') $runtime $export restore $source
 if($LASTEXITCODE -ne 0){throw 'Backup restore UI failed'}
 $runtimeResult=Get-Content (Join-Path $export 'BACKUP-restore.json') -Raw|ConvertFrom-Json
 if(!$runtimeResult.eventValuesMatch -or !$runtimeResult.corruptRejectedAndDataUnchanged -or !$runtimeResult.automaticRelaunch){throw 'Incomplete live backup restore checks'}
 if(Test-Path $normal){throw 'Standard profile was modified'}
 $result.nativePicker='PASS';$result.backupRestore='PASS';$result.corruptProtection='PASS';$result.automaticRelaunch='PASS';$result.status='PASS'
}catch{
 $result.errorType=$_.Exception.GetType().FullName;$result.reason=($_.FullyQualifiedErrorId -split ',')[0]
}finally{
 $cleanup=@{registrationRemoved=$true;certificateRemoved=$true;trustRemoved=$true;ownedProcesses=0}
 if($registered -and $packageFullName){try{Remove-AppxPackage -Package $packageFullName -ErrorAction Stop}catch{$cleanup.registrationRemoved=$false}}
 if($thumb){foreach($loc in @('Cert:\LocalMachine\TrustedPeople','Cert:\CurrentUser\My')){$path=Join-Path $loc $thumb;if(Test-Path $path){if($loc -like '*\My'){Remove-Item -LiteralPath $path -DeleteKey -Force}else{Remove-Item -LiteralPath $path -Force}}};$cleanup.certificateRemoved=!(Test-Path ('Cert:\CurrentUser\My\'+$thumb));$cleanup.trustRemoved=!(Test-Path ('Cert:\LocalMachine\TrustedPeople\'+$thumb))}
 $compat=@(Get-PSSession|Where-Object Name -eq 'WinPSCompatSession');if($compat.Count){$compat|Remove-PSSession}
 $cleanup.compatSessionsRemaining=@(Get-PSSession|Where-Object Name -eq 'WinPSCompatSession').Count
 $cleanup.ownedProcesses=@(Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -and ($_.ExecutablePath.StartsWith($private,[StringComparison]::OrdinalIgnoreCase) -or ($packageFullName -and $_.ExecutablePath.Contains($packageFullName)))}).Count
 if(!$cleanup.registrationRemoved -or !$cleanup.certificateRemoved -or !$cleanup.trustRemoved -or $cleanup.ownedProcesses -or $cleanup.compatSessionsRemaining){$result.status='FAIL';$result.cleanup='FAIL'}else{$result.cleanup='PASS'}
 $result.originalUnchanged=((Get-FileHash $msix).Hash -ceq $hash)
 $result|ConvertTo-Json -Depth 6|Set-Content (Join-Path $export 'STORE-BACKUP-INSTALL-QA.json')
 $cleanup|ConvertTo-Json|Set-Content (Join-Path $export 'STORE-BACKUP-CLEANUP.json')
 $result|ConvertTo-Json -Depth 6|Write-Host;$cleanup|ConvertTo-Json|Write-Host
}
