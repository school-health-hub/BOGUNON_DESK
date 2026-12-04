$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64'){throw 'Disposable hosted x64 required'}
if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary-safe PowerShell required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Signing encryption RAM capacity'}
$root=Join-Path $env:RUNNER_TEMP ('store-school-sign-'+$env:GITHUB_RUN_ID+'-'+$env:GITHUB_RUN_ATTEMPT)
if(Test-Path $root){throw 'Existing root; do not overwrite'}
$private=Join-Path $root 'private';$export=Join-Path $root 'export'
New-Item -ItemType Directory $private,$export|Out-Null
"STORE_SCHOOL_SIGN_ROOT=$root" >> $env:GITHUB_ENV
$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
Set-Acl -LiteralPath $private -AclObject $acl
$env:BOGUNON_QA_PRODUCT_SOURCE='ff507430f757164c95d65ea765d406b419de0eca'
$thumb=$null;$trustAdded=$false;$success=$false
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

 $originalHash=(Get-FileHash $msix).Hash
 $bundle=Join-Path $private 'handoff';New-Item -ItemType Directory $bundle|Out-Null
 $signed=Join-Path $bundle 'BOGUNON-STORE-QA-signed-x64.msix';Copy-Item -LiteralPath $msix -Destination $signed
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 function Inspect-Zip([string]$file){
  $z=[IO.Compression.ZipFile]::OpenRead($file);$items=@{}
  try{foreach($entry in $z.Entries){
   if($items.ContainsKey($entry.FullName)){throw 'Duplicate archive entry'}
   $s=$entry.Open();try{$h=[Security.Cryptography.SHA256]::Create();try{$digest=[Convert]::ToHexString($h.ComputeHash($s))}finally{$h.Dispose()}}finally{$s.Dispose()}
   $items[$entry.FullName]=@{bytes=$entry.Length;sha256=$digest}
  };return ,$items}finally{$z.Dispose()}
 }
 function Read-ZipText([string]$file,[string]$name){
  $z=[IO.Compression.ZipFile]::OpenRead($file);try{$e=$z.GetEntry($name);if(!$e){throw 'Required ZIP entry absent'};$r=[IO.StreamReader]::new($e.Open());try{return $r.ReadToEnd()}finally{$r.Dispose()}}finally{$z.Dispose()}
 }
 $before=Inspect-Zip $msix
 if($before.ContainsKey('AppxSignature.p7x')){throw 'Source must be unsigned'}
 $manifest=[xml](Read-ZipText $msix 'AppxManifest.xml');$id=$manifest.Package.Identity
 if($id.Name -cne 'BogunonDesk.StoreNoFinanceTrial' -or $id.Publisher -cne 'CN=BOGUNON-PRIVATE-QA' -or $id.Version -cne '2.0.16.0' -or $id.ProcessorArchitecture -cne 'x64'){throw 'Identity mismatch'}
 $sdk=Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits/10/bin'
 $tools=@(Get-ChildItem $sdk -Directory|Where-Object Name -Match '^10\.\d+\.\d+\.\d+$'|Sort-Object {[version]$_.Name} -Descending|ForEach-Object {Join-Path $_.FullName 'x64/signtool.exe'}|Where-Object {Test-Path $_})
 if(!$tools.Count){throw 'Native SignTool unavailable'}
 $signer=$tools[0]
 $cert=New-SelfSignedCertificate -Type Custom -Subject 'CN=BOGUNON-PRIVATE-QA' -KeyUsage DigitalSignature -FriendlyName ('BOGUNON school QA '+$env:GITHUB_RUN_ID) -CertStoreLocation Cert:\CurrentUser\My -KeyExportPolicy NonExportable -HashAlgorithm SHA256 -KeyLength 2048 -KeyAlgorithm RSA -NotAfter (Get-Date).AddDays(7) -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3','2.5.29.19={text}CA=false')
 $thumb=$cert.Thumbprint
 & $signer sign /fd SHA256 /sha1 $thumb /s My $signed | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Signing failed'}
 $cer=Join-Path $bundle 'BOGUNON-STORE-QA-public.cer';Export-Certificate -Cert $cert -FilePath $cer|Out-Null
 $public=[Security.Cryptography.X509Certificates.X509Certificate2]::new($cer)
 if($public.HasPrivateKey -or $public.Thumbprint -cne $thumb){throw 'Public-only certificate mismatch'}
 $trustPath='Cert:\LocalMachine\TrustedPeople\'+$thumb
 if(Test-Path $trustPath){throw 'Unowned existing trust'}
 Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople|Out-Null;$trustAdded=$true
 & $signer verify /pa /all $signed|Out-Null
 if($LASTEXITCODE -ne 0){throw 'Signature verification failed'}
 $sig=Get-AuthenticodeSignature -LiteralPath $signed
 if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Thumbprint -cne $thumb -or $sig.SignerCertificate.Subject -cne $id.Publisher){throw 'Signature identity mismatch'}
 $after=Inspect-Zip $signed
 $added=@($after.Keys|Where-Object {!$before.ContainsKey($_)}|Sort-Object)
 if(!$after.ContainsKey('AppxSignature.p7x') -or @($added|Where-Object {$_ -cnotin @('AppxSignature.p7x','AppxMetadata/CodeIntegrity.cat')}).Count){throw 'Unexpected signed entry set'}
 if($after.Count -ne $before.Count+$added.Count){throw 'Source entries removed'}
 $compared=0
 foreach($name in $before.Keys){
  if(!$after.ContainsKey($name)){throw 'Source entry removed'}
  if($name -ceq '[Content_Types].xml'){continue}
  if($before[$name].bytes -ne $after[$name].bytes -or $before[$name].sha256 -cne $after[$name].sha256){throw 'Payload changed'}
  $compared++
 }
 # Only documented signature / SignTool-generated code-integrity footprint registrations may differ.
 function ContentTypes([string]$file,[bool]$signedFile){
  $x=[xml](Read-ZipText $file '[Content_Types].xml');$rows=@();$signatureRows=0
  foreach($n in $x.DocumentElement.ChildNodes){
   if($n.NodeType -ne [Xml.XmlNodeType]::Element){continue}
   if(($n.LocalName -eq 'Override' -and $n.GetAttribute('PartName') -ceq '/AppxSignature.p7x') -or ($n.LocalName -eq 'Default' -and $n.GetAttribute('Extension') -ceq 'p7x')){
    if($n.GetAttribute('ContentType') -cne 'application/vnd.ms-appx.signature'){throw 'Unexpected signature content type'};$signatureRows++;continue
   }
   if($n.LocalName -eq 'Override' -and $n.GetAttribute('PartName') -ceq '/AppxMetadata/CodeIntegrity.cat'){
    if($n.GetAttribute('ContentType') -cne 'application/vnd.ms-pkiseccat' -or !$signedFile -or !$after.ContainsKey('AppxMetadata/CodeIntegrity.cat')){throw 'Unexpected code integrity type'}
    continue
   }
   $attrs=@($n.Attributes|ForEach-Object {$_.Name+'='+$_.Value}|Sort-Object)
   $rows+=($n.NamespaceURI+'|'+$n.LocalName+'|'+($attrs -join '|'))
  }
  if($signedFile -and $signatureRows -ne 1){throw 'Missing signature type'}
  if(!$signedFile -and $signatureRows){throw 'Unexpected unsigned signature type'}
  return (($rows|Sort-Object) -join "`n")
 }
 if((ContentTypes $msix $false) -cne (ContentTypes $signed $true)){throw 'Unrelated content type modification'}
 if((Get-FileHash $msix).Hash -cne $originalHash){throw 'Original changed'}
 $report=[ordered]@{
  status='PASS';scope='SIGNING COPY ONLY; NO BUILD OR INSTALL';controllerSha=$env:GITHUB_SHA;sourceSha='ff507430f757164c95d65ea765d406b419de0eca'
  originalSha256=$originalHash;originalBytes=(Get-Item $msix).Length;signedSha256=(Get-FileHash $signed).Hash;signedBytes=(Get-Item $signed).Length
  publicCerSha256=(Get-FileHash $cer).Hash;thumbprint=$thumb;subject=$cert.Subject;notBeforeUtc=$cert.NotBefore.ToUniversalTime().ToString('o');notAfterUtc=$cert.NotAfter.ToUniversalTime().ToString('o')
  identity=$id.Name;publisher=$id.Publisher;version=$id.Version;architecture=$id.ProcessorArchitecture
  payloadEntriesCompared=$compared;payloadUnchanged=$true;manifestAndAsarUnchanged=$true;signature='Valid on disposable issuing VM';privateKeyExported=$false
  addedFootprints=$added;codeIntegritySha256=if($after.ContainsKey('AppxMetadata/CodeIntegrity.cat')){$after['AppxMetadata/CodeIntegrity.cat'].sha256}else{$null};allowedChanges=@('AppxSignature.p7x and optional AppxMetadata/CodeIntegrity.cat added','[Content_Types].xml signature/catalog registration only');schoolInstallation='NOT RUN';schoolTrustChange='NOT RUN';productRebuilt=$false
 }
 $report|ConvertTo-Json -Depth 6|Set-Content (Join-Path $bundle 'SIGNING-MANIFEST.json')
 Copy-Item (Join-Path $bundle 'SIGNING-MANIFEST.json') (Join-Path $export 'SIGNING-MANIFEST.json')
 @((Get-FileHash $signed).Hash+'  BOGUNON-STORE-QA-signed-x64.msix',(Get-FileHash $cer).Hash+'  BOGUNON-STORE-QA-public.cer')|Set-Content (Join-Path $bundle 'SHA256SUMS.txt')
 if(@(Get-ChildItem $bundle -File).Count -ne 4 -or @(Get-ChildItem $bundle -Recurse -File|Where-Object Extension -in @('.pfx','.key','.pem')).Count){throw 'Bundle allowlist mismatch'}
 $zip=Join-Path $private 'school-qa-signed.zip'
 Compress-Archive -LiteralPath @($signed,$cer,(Join-Path $bundle 'SIGNING-MANIFEST.json'),(Join-Path $bundle 'SHA256SUMS.txt')) -DestinationPath $zip
 node scripts/qa/google-oauth-product-final-01.mjs seal $zip (Join-Path $export 'school-qa-signed.zip.bogc')
 if($LASTEXITCODE -ne 0){throw 'Encryption failed'}
 $report.bundleZipSha256=(Get-FileHash $zip).Hash;$report.bundleZipBytes=(Get-Item $zip).Length
 $report.cipherSha256=(Get-FileHash (Join-Path $export 'school-qa-signed.zip.bogc')).Hash
 $report.cipherBytes=(Get-Item (Join-Path $export 'school-qa-signed.zip.bogc')).Length
 $report|ConvertTo-Json -Depth 6|Set-Content (Join-Path $export 'SIGNING-RESULT.json')
 $report.cipherSha256+'  school-qa-signed.zip.bogc'|Set-Content (Join-Path $export 'ENCRYPTED-SHA256SUMS.txt')
 $success=$true;$report|ConvertTo-Json -Compress -Depth 6|Write-Host
}catch{
 Write-Host ('Signing stage failed: line '+$_.InvocationInfo.ScriptLineNumber+'; code '+($_.FullyQualifiedErrorId -split ',')[0])
 throw 'Signing step failed; values withheld'
}finally{
 $cleanup=@{privateFilesRemoved=$false;privateKeyRemoved=$false;trustRemoved=$false;schoolModified=$false}
 if($thumb){
  $p='Cert:\LocalMachine\TrustedPeople\'+$thumb
  if($trustAdded -and (Test-Path $p)){Remove-Item -LiteralPath $p -Force}
  $pkey='Cert:\CurrentUser\My\'+$thumb
  if(Test-Path $pkey){Remove-Item -LiteralPath $pkey -DeleteKey -Force}
  $cleanup.privateKeyRemoved=!(Test-Path $pkey);$cleanup.trustRemoved=!(Test-Path $p)
 }else{$cleanup.privateKeyRemoved=$true;$cleanup.trustRemoved=$true}
 if(Test-Path $private){Remove-Item -LiteralPath $private -Recurse -Force}
 $cleanup.privateFilesRemoved=!(Test-Path $private)
 $cleanup|ConvertTo-Json|Set-Content (Join-Path $export 'SIGNING-CLEANUP.json');$cleanup|ConvertTo-Json -Compress|Write-Host
 if(!$success -or !$cleanup.privateKeyRemoved -or !$cleanup.trustRemoved -or !$cleanup.privateFilesRemoved){
  $c=Join-Path $export 'school-qa-signed.zip.bogc';if(Test-Path $c){Remove-Item -LiteralPath $c -Force}
  if(!$cleanup.privateKeyRemoved -or !$cleanup.trustRemoved -or !$cleanup.privateFilesRemoved){throw 'Private cleanup incomplete; no handoff candidate'}
 }
}
