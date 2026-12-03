$ErrorActionPreference='Stop'
$root=Join-Path $env:RUNNER_TEMP ("bogunon-store-no-finance-"+$env:GITHUB_RUN_ID+"-"+$env:GITHUB_RUN_ATTEMPT)
if(Test-Path $root){throw 'Trial root already exists'}
$private=Join-Path $root 'private'
$export=Join-Path $root 'export'
New-Item -ItemType Directory $private,$export | Out-Null
"MSIX_TRIAL_ROOT=$root" >> $env:GITHUB_ENV
$security=[Security.AccessControl.DirectorySecurity]::new()
$security.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){
  $rule=[Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
  $security.AddAccessRule($rule)
}
Set-Acl -LiteralPath $private -AclObject $security
try {
  if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 4){throw 'Runner RAM below packaging threshold'}
  if([string]::IsNullOrWhiteSpace($env:BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE)){throw 'Approved artifact secret unavailable'}
  if($PSVersionTable.PSVersion -lt [version]'7.4'){throw 'Binary-safe native redirection requires PowerShell 7.4'}
  $envelope=Join-Path $private 'artifact.zip'
  gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15686946345/zip > $envelope
  if($LASTEXITCODE -ne 0){throw 'Existing encrypted artifact download failed'}
  if((Get-FileHash $envelope).Hash -cne '97469D93E9613CF3327A789D76B958B977B79A13240A5BDC76ED8A80997F894F'){throw 'Envelope hash mismatch'}
  Expand-Archive $envelope (Join-Path $private 'envelope')
  $sum=Get-Content (Join-Path $private 'envelope/ENCRYPTED-SHA256SUMS.txt') -Raw
  if($sum.Trim() -notmatch '^([A-Fa-f0-9]{64})\s+\*?candidates\.zip\.bogc$'){throw 'Cipher manifest invalid'}
  $expected=$Matches[1]
  $cipher=Join-Path $private 'envelope/candidates.zip.bogc'
  if((Get-FileHash $cipher).Hash -ine $expected){throw 'Cipher hash mismatch'}
  $zip=Join-Path $private 'candidates.zip'
  $decryptText=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $zip "--expected-sha256=$expected"
  if($LASTEXITCODE -ne 0){throw 'Two-pass decryption failed'}
  $decrypt=$decryptText|ConvertFrom-Json
  if($decrypt.status -ne 'PASS' -or $decrypt.authenticatedPasses -ne 2 -or -not $decrypt.committed -or -not $decrypt.inputUnchanged){throw 'Authentication result invalid'}
  if((Get-FileHash $zip).Hash -ine $decrypt.plaintextSha256){throw 'Plain ZIP hash mismatch'}
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive=[IO.Compression.ZipFile]::OpenRead($zip)
  try{
    $entries=@($archive.Entries|Where-Object FullName -CEQ 'BOGUNON-DESK-2.0.0-beta.16-win-x64.exe')
    if($entries.Count -ne 1){throw 'Portable entry invalid'}
    $portable=Join-Path $private 'approved-portable.exe'
    [IO.Compression.ZipFileExtensions]::ExtractToFile($entries[0],$portable,$false)
  }finally{$archive.Dispose()}
  if((Get-FileHash $portable).Hash -cne '1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B'){throw 'Portable hash mismatch'}
  $outer=Join-Path $private 'outer'
  & 7z x $portable "-o$outer" -y | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Portable container extraction failed'}
  $inner=@(Get-ChildItem $outer -Recurse -File -Filter '*.7z')
  if($inner.Count -ne 1){throw 'Portable payload count invalid'}
  $payload=Join-Path $private 'payload'
  & 7z x $inner[0].FullName "-o$payload" -y | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Payload extraction failed'}
  $asars=@(Get-ChildItem $payload -Recurse -File -Filter app.asar)
  if($asars.Count -ne 1){throw 'ASAR count invalid'}
  $appRoot=Split-Path (Split-Path $asars[0].FullName -Parent) -Parent
  $exes=@(Get-ChildItem $appRoot -File -Filter '*.exe'|Where-Object Name -NotLike '*Uninstall*')
  if($exes.Count -ne 1){throw 'Application executable ambiguous'}
  npm ci
  if($LASTEXITCODE -ne 0){throw 'Locked dependency installation failed'}
  npx vitest run electron-p0/tests/store-distribution.test.ts electron-p0/tests/finance-ipc.test.ts electron-p0/tests/finance-preload.test.ts electron-p0/tests/ux09-toolbox.test.tsx --no-file-parallelism --maxWorkers=1 --reporter=default --reporter=json "--outputFile=$export/FOCUSED-TESTS.json"
  if($LASTEXITCODE -ne 0){throw 'Distribution and standard Finance regressions failed'}
  node --test scripts/electron-p0/store-specialize.test.mjs
  if($LASTEXITCODE -ne 0){throw 'Store specialization tests failed'}
  node scripts/qa/google-oauth-product-final-01.mjs prepare . (Join-Path $private 'product-oauth.json')
  if($LASTEXITCODE -ne 0){throw 'Approved product config rejected'}
  $env:BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG=Join-Path $private 'product-oauth.json'
  $env:BOGUNON_DISTRIBUTION='store'
  npm run electron:p0:build
  if($LASTEXITCODE -ne 0){throw 'Store typechecks or production build failed'}
  node scripts/qa/bogunon-calendar-config-check.mjs build/electron-p0-app/account-config.json
  if($LASTEXITCODE -ne 0){throw 'BOGUNON public config missing or unsafe'}
  node scripts/electron-p0/store-audit.mjs build/electron-p0-app (Join-Path $export 'STORE-AUDIT.json')
  if($LASTEXITCODE -ne 0){throw 'Store payload or bridge audit failed'}
  node scripts/qa/store-no-finance-prepare.mjs $appRoot $export $private
  if($LASTEXITCODE -ne 0){throw 'Store payload replacement failed'}
  $appRoot=Join-Path $private 'store-electron/win-unpacked'
  $asars=@(Get-ChildItem $appRoot -Recurse -File -Filter app.asar)
  $exes=@(Get-ChildItem $appRoot -File -Filter '*.exe'|Where-Object Name -NotLike '*Uninstall*')
  if($asars.Count -ne 1 -or $exes.Count -ne 1){throw 'Fresh Store package layout invalid'}
  node scripts/qa/store-no-finance-runtime.mjs $exes[0].FullName $private $export
  $runtimePassed=$LASTEXITCODE -eq 0
  if(-not $runtimePassed){Write-Host 'Windows runtime BLOCKED; preserving independent packaging evidence, not GUI PASS'}
  $remaining=@(Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith($appRoot,[StringComparison]::OrdinalIgnoreCase)})
  @{ownedApplicationProcessCount=$remaining.Count;runtimePassed=$runtimePassed}|ConvertTo-Json|Set-Content (Join-Path $export 'STORE-PROCESSES.json')
  if($remaining.Count -ne 0){throw 'Owned QA application processes remain'}
  foreach($cli in @('purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli')){
    if(-not (Test-Path (Join-Path $appRoot "resources/$cli/$cli.exe"))){throw 'Required native CLI absent'}
  }
  if(-not (Test-Path (Join-Path $appRoot 'resources/purchase-ocr'))){throw 'OCR resources absent'}
  $tools=Join-Path $private 'tools'
  npm install --prefix $tools --ignore-scripts --no-audit --no-fund --no-package-lock @electron/asar@4.0.1 | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Pinned ASAR inspection dependency unavailable'}
  node scripts/qa/store-no-finance-inspect.mjs $tools $asars[0].FullName (Join-Path $private 'icon.png') (Join-Path $export 'SOURCE-INSPECTION.json')
  if($LASTEXITCODE -ne 0){throw 'ASAR source or configuration validation failed'}
  $stage=Join-Path $private 'stage'
  New-Item -ItemType Directory (Join-Path $stage 'app'),(Join-Path $stage 'Assets') | Out-Null
  Copy-Item (Join-Path $appRoot '*') (Join-Path $stage 'app') -Recurse
  Add-Type -AssemblyName System.Drawing
  $icon=[Drawing.Image]::FromFile((Join-Path $private 'icon.png'))
  try {
    foreach($size in @(44,50,150)){
      $bitmap=[Drawing.Bitmap]::new($size,$size)
      $graphics=[Drawing.Graphics]::FromImage($bitmap)
      try{
        $graphics.Clear([Drawing.Color]::Transparent)
        $graphics.DrawImage($icon,0,0,$size,$size)
        $bitmap.Save((Join-Path $stage "Assets/Logo$size.png"),[Drawing.Imaging.ImageFormat]::Png)
      }finally{$graphics.Dispose();$bitmap.Dispose()}
    }
  }finally{$icon.Dispose()}
  $exeName=[Security.SecurityElement]::Escape($exes[0].Name)
  $manifest=@"
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
 IgnorableNamespaces="uap uap10 rescap">
 <Identity Name="BogunonDesk.StoreNoFinanceTrial" Publisher="CN=BOGUNON-PRIVATE-QA" Version="2.0.16.0" ProcessorArchitecture="x64"/>
 <Properties><DisplayName>BOGUNON DESK MSIX Trial</DisplayName><PublisherDisplayName>BOGUNON private QA</PublisherDisplayName><Logo>Assets\Logo50.png</Logo></Properties>
 <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
 <Resources><Resource Language="ko-KR"/><Resource Language="en-US"/></Resources>
 <Applications><Application Id="BogunonDesk" Executable="app\$exeName" EntryPoint="Windows.FullTrustApplication" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
 <uap:VisualElements DisplayName="BOGUNON DESK MSIX Trial" Description="Private unsigned packaging feasibility trial" BackgroundColor="transparent" Square150x150Logo="Assets\Logo150.png" Square44x44Logo="Assets\Logo44.png"/>
 </Application></Applications>
 <Capabilities><rescap:Capability Name="runFullTrust"/></Capabilities>
</Package>
"@
  [IO.File]::WriteAllText((Join-Path $stage 'AppxManifest.xml'),$manifest,[Text.UTF8Encoding]::new($false))
  Copy-Item (Join-Path $stage 'AppxManifest.xml') (Join-Path $export 'TRIAL-AppxManifest.xml')
  $sdk=Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits/10/bin'
  $packers=@(Get-ChildItem $sdk -Directory|Where-Object Name -Match '^10\.\d+\.\d+\.\d+$'|Sort-Object {[version]$_.Name} -Descending|ForEach-Object {Join-Path $_.FullName 'x64/makeappx.exe'}|Where-Object {Test-Path $_})
  if($packers.Count -eq 0){throw 'Windows SDK MakeAppx unavailable'}
  $makeappx=$packers[0]
  $msix=Join-Path $private 'BOGUNON-DESK-msix-trial-x64.msix'
  & $makeappx pack /d $stage /p $msix /h SHA256 | Out-Null
  if($LASTEXITCODE -ne 0){throw 'MakeAppx semantic validation or packing failed'}
  $unpacked=Join-Path $private 'roundtrip'
  & $makeappx unpack /p $msix /d $unpacked | Out-Null
  if($LASTEXITCODE -ne 0){throw 'MSIX unpack failed'}
  $count=0
  foreach($file in Get-ChildItem (Join-Path $stage 'app') -Recurse -File){
    $relative=[IO.Path]::GetRelativePath($stage,$file.FullName)
    $restored=Join-Path $unpacked $relative
    if(-not (Test-Path $restored) -or (Get-FileHash $file.FullName).Hash -cne (Get-FileHash $restored).Hash){throw 'MSIX payload preservation failed'}
    $count++
  }
  if(@(Get-ChildItem (Join-Path $unpacked 'app') -Recurse -File).Count -ne $count){throw 'Unexpected MSIX payload file count'}
  $result=@{
    status='PASS';scope='WINDOWS PACKAGING ONLY';sourceSha=$env:GITHUB_SHA
    controllerSha=$env:GITHUB_SHA;sourceArtifactId=15686946345;sourcePortableSha256=(Get-FileHash $portable).Hash
    msixSha256=(Get-FileHash $msix).Hash;msixBytes=(Get-Item $msix).Length
    makeappxVersion=(Get-Item $makeappx).VersionInfo.FileVersion;payloadFilesCompared=$count
    payloadByteIdentical=$true;nativeCliCount=4;ocrIncluded=$true
    signature='UNSIGNED';identity='PLACEHOLDER PRIVATE TRIAL';storeSubmission='NOT RUN'
    installation='NOT RUN';windowsGui=$(if($runtimePassed){'UNPACKED STORE ELECTRON PASS; installed MSIX NOT RUN'}else{'BLOCKED'});storeReadiness='BLOCKED: placeholder identity and installed MSIX lifecycle QA pending'
  }
  $result|ConvertTo-Json|Set-Content (Join-Path $export 'MSIX-RESULT.json')
  node scripts/qa/google-oauth-product-final-01.mjs seal $msix (Join-Path $export 'msix-trial.bogc')
  if($LASTEXITCODE -ne 0){throw 'Encrypted trial preservation failed'}
  (Get-FileHash (Join-Path $export 'msix-trial.bogc')).Hash+'  msix-trial.bogc'|Set-Content (Join-Path $export 'ENCRYPTED-SHA256SUMS.txt')
  $result|ConvertTo-Json -Compress|Write-Host
  if(-not $runtimePassed){throw 'Packaging completed but Windows runtime remains BLOCKED'}
} catch {
  @{status='FAIL';scope='WINDOWS PACKAGING ONLY';controllerSha=$env:GITHUB_SHA;installation='NOT RUN';storeSubmission='NOT RUN'}|ConvertTo-Json|Set-Content (Join-Path $export 'FAILURE.json')
  throw
} finally {
  if(Test-Path $private){Remove-Item -LiteralPath $private -Recurse -Force}
  @{privateGeneratedFilesRemoved=(-not (Test-Path $private));applicationExecution='NOT RUN';storeSubmission='NOT RUN'}|ConvertTo-Json|Set-Content (Join-Path $export 'CLEANUP.json')
  if(Test-Path $private){throw 'Private temporary cleanup failed'}
}
