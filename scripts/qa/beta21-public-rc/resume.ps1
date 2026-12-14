$ErrorActionPreference='Stop'
$root=Join-Path $env:RUNNER_TEMP "verified-package-$env:GITHUB_RUN_ID"
if(Test-Path $root){throw 'Owned temporary root exists'}
New-Item -ItemType Directory "$root/private","$root/export"|Out-Null
$acl=[Security.AccessControl.DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true,$false)
foreach($sid in @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')){
  $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]$sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
}
Set-Acl "$root/private" $acl
"GOOGLE_PRODUCT_ROOT=$root" >> $env:GITHUB_ENV
$env:GOOGLE_PRODUCT_ROOT=$root
$env:BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG="$root/private/google-calendar-product-oauth.json"
node scripts/qa/google-oauth-product-final-01.mjs prepare . $env:BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG
if($LASTEXITCODE){throw 'Approved OAuth input rejected; values withheld'}
$sha='867CD8A455558BE07E698A28B8C35E4D2D2C37F96FFFA91CE37B02E384AC71C2'
$proof=node scripts/qa/google-oauth-stream-decrypt-01.mjs envelope/candidates.zip.bogc "$root/private/candidates.zip" "--expected-sha256=$sha"
if($LASTEXITCODE){throw 'Original candidate authentication failed'}
$receipt=$proof|ConvertFrom-Json
if($receipt.authenticatedPasses -ne 2 -or !$receipt.committed -or !$receipt.inputUnchanged){throw 'Two-pass authentication incomplete'}
Expand-Archive "$root/private/candidates.zip" "$root/private/files"
$expected=[ordered]@{
  'PORTABLE'=@('BOGUNON-DESK-2.0.0-beta.21-win-x64.exe','F1FE237819154A71BE02CB86B2E7EC4AECCE78B1240C2C3FBD864F6FCE78A9C6')
  'NSIS'=@('BOGUNON-DESK-Setup-2.0.0-beta.21-x64.exe','EFA3673E0B0CD9BA552C99ED487165911E35C5FB9DA29807146A708EDC1B5F6B')
}
if(@(Get-ChildItem "$root/private/files" -File).Count -ne 2){throw 'Unexpected candidate count'}
$signatures=@(foreach($kind in $expected.Keys){
  $name,$hash=$expected[$kind]
  $file=Join-Path "$root/private/files" $name
  if((Get-FileHash $file).Hash -cne $hash){throw "Original candidate hash mismatch: $kind"}
  $outer="$root/private/$kind-outer"
  $payload="$root/private/$kind-payload"
  & 7z x $file "-o$outer" -y|Out-Null
  if($LASTEXITCODE){throw "Outer extraction failed: $kind"}
  $inner=@(Get-ChildItem $outer -Recurse -File -Filter '*.7z')
  if($inner.Count -ne 1){throw "Unexpected application archive count: $kind"}
  & 7z x $inner[0].FullName "-o$payload" -y|Out-Null
  if($LASTEXITCODE){throw "Payload extraction failed: $kind"}
  $asar=@(Get-ChildItem $payload -Recurse -File -Filter app.asar)
  if($asar.Count -ne 1){throw "Unexpected ASAR count: $kind"}
  [Environment]::SetEnvironmentVariable("MRC_$($kind)_ASAR",$asar[0].FullName)
  @{file=$name;status=(Get-AuthenticodeSignature $file).Status.ToString();publicRelease='NOT APPROVED'}
})
Copy-Item envelope/NATIVE-SHA256SUMS.txt "$root/export/"
node -e "require('@electron/asar').extractAll(process.env.MRC_PORTABLE_ASAR,'build/electron-p0-app')"
if($LASTEXITCODE){throw 'Extract packaged modules for runtime inspection failed'}
node scripts/qa/beta21-public-rc/package-inspect.mjs
if($LASTEXITCODE){throw 'Embedded candidate contract failed'}
node scripts/qa/bogunon-calendar-config-check.mjs $env:MRC_PORTABLE_ASAR
if($LASTEXITCODE){throw 'Packaged account config unsafe'}
$signatures|ConvertTo-Json|Set-Content "$root/export/AUTHENTICODE.json"
$signatures|ConvertTo-Json -Compress|Write-Host
@{run=49333608563;artifact=16778918481;cipherSha256=$sha;authenticatedPasses=2;rebuilt=$false;repackaged=$false}|ConvertTo-Json|Set-Content "$root/export/RESUME-PROVENANCE.json"
