$ErrorActionPreference='Stop'
# No build: immutable encrypted candidates from the single final packaging run.
$private=$env:RC_PRIVATE;$out=$env:RC_EVIDENCE
git diff --exit-code 7d3a67acd998ceae0661e7ef77af7d28d9d051a9 HEAD -- electron-p0 src package.json package-lock.json config tools src-tauri
if($LASTEXITCODE){throw 'Frozen product differs'}
$envelope=Join-Path $private 'final02-envelope.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16026202390/zip > $envelope
if($LASTEXITCODE -or (Get-FileHash $envelope).Hash -ine '9a16affa9251164d82e3ff908e382c35a8a33ef5ad10757d0b92849d0650dd66'){throw 'Frozen artifact envelope mismatch'}
$contents=Join-Path $private 'final02-envelope';Expand-Archive $envelope $contents
$cipher=Join-Path $contents 'candidates.zip.bogc'
$cipherHash='59985983576BFC8EEB98020F929461F9BBB9A7B8D8249318B18ACE7BC668854C'
if((Get-FileHash $cipher).Hash -cne $cipherHash){throw 'Frozen cipher mismatch'}
$zip=Join-Path $private 'final02.zip'
$raw=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher $zip "--expected-sha256=$cipherHash"
if($LASTEXITCODE){throw 'Frozen authentication failed'}
$auth=$raw|ConvertFrom-Json
if($auth.authenticatedPasses -ne 2 -or !$auth.committed -or !$auth.inputUnchanged){throw 'Both GCM authentications required'}
if((Get-FileHash $zip).Hash -cne 'BFCEC70D3D985B46F1AB4DBD3A6E59AC4D6A49CC716F1E23665C0156E431DDBB'){throw 'Frozen plaintext ZIP mismatch'}
$dest=Join-Path (Get-Location) 'release-electron-p0'
New-Item -ItemType Directory $dest|Out-Null
$names=@(
 @{file='BOGUNON-DESK-2.0.0-beta.16-win-x64.exe';bytes=196088396;sha='8B6F4E779BC187E3AF6AE408BE97A5A6467CFFE2A217327006D3BA2254226355'},
 @{file='BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe';bytes=214988678;sha='684174A2B1EB74DDFA860EE3DDF75B77327D10AF6DA80E0997F8C56A2453CAAD'})
$archive=[IO.Compression.ZipFile]::OpenRead($zip)
try{
 if($archive.Entries.Count -ne 2){throw 'Frozen ZIP entry count'}
 foreach($f in $names){
  $e=@($archive.Entries|Where-Object FullName -CEQ $f.file);if($e.Count -ne 1){throw 'Frozen entry identity'}
  $p=Join-Path $dest $f.file;[IO.Compression.ZipFileExtensions]::ExtractToFile($e[0],$p,$false)
  if((Get-Item $p).Length -ne $f.bytes -or (Get-FileHash $p).Hash -cne $f.sha){throw 'Frozen executable mismatch'}
 }
}finally{$archive.Dispose()}
$portable=Join-Path $dest $names[0].file
$outer=Join-Path $private 'final02-portable-outer'
& 7z x $portable "-o$outer" -y|Out-Null;if($LASTEXITCODE){throw 'Frozen Portable outer extraction'}
$inner=@(Get-ChildItem $outer -Recurse -File -Filter '*.7z');if($inner.Count -ne 1){throw 'Frozen payload ambiguous'}
$runtime=Join-Path $dest 'win-unpacked'
& 7z x $inner[0].FullName "-o$runtime" -y|Out-Null;if($LASTEXITCODE){throw 'Frozen runtime extraction'}
if(!(Test-Path "$runtime/BOGUNON DESK.exe") -or !(Test-Path "$runtime/resources/app.asar")){throw 'Frozen runtime layout'}
"FINAL02_PORTABLE=$portable" >> $env:GITHUB_ENV
Copy-Item "$contents/CANDIDATES.json" "$out/CANDIDATES.json"
@{sourceSha=$env:RC_PRODUCT_SHA;controllerSha=$env:GITHUB_SHA;artifact=16026202390;envelopeVerified=$true;authenticatedPasses=2;productUnchanged=$true;rebuilt=$false;repackaged=$false}|ConvertTo-Json|Set-Content "$out/FROZEN-REUSE.json"
