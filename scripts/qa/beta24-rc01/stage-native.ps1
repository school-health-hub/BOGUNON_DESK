$ErrorActionPreference='Stop'
$root=Join-Path $env:GOOGLE_PRODUCT_ROOT 'private'
$base='fce5267497bb34a2a4c71d40db613a39365550a4'
$nativeSource='033052617b320c08a87a9dd3d109b8e74e4434bf'
$approvedAddon='f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073'
git diff --exit-code $base HEAD -- tools/my-finance-cli tools/purchase-excel-cli tools/official-document-cli tools/record-helper-cli src-tauri/src/record_helper_import
if($LASTEXITCODE){throw 'Previously approved helper source changed'}
git diff --exit-code $nativeSource HEAD -- tools/chatgpt-auth-cli src-tauri/src/chatgpt electron-p0/ai-image-capabilities.json
if($LASTEXITCODE){throw 'Approved ChatGPT Rust source changed'}
node scripts/qa/google-oauth-stream-decrypt-01.mjs "$root/b22/candidates.zip.bogc" "$root/b22.zip" --expected-sha256=e1d98b741072f5e812a8e419c8a4801a809ddfa1c58c9a084a5e2a2381878fe8
if($LASTEXITCODE){throw 'Frozen beta.22 envelope could not be authenticated'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead("$root/b22.zip")
try{
  $entry=$zip.GetEntry('BOGUNON-DESK-2.0.0-beta.22-win-x64.exe')
  if(!$entry){throw 'Frozen Portable missing'}
  [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,"$root/b22-portable.exe",$false)
}finally{$zip.Dispose()}
if((Get-FileHash "$root/b22-portable.exe").Hash -ine '2b09aa81d8bceb2a7ddc8d2cf0f2df065f6e08d6e177384daba74dd462678228'){throw 'Frozen Portable mismatch'}
& 7z x "$root/b22-portable.exe" "-o$root/b22-outer" -y | Out-Null
if($LASTEXITCODE){throw 'Cannot extract frozen Portable'}
$payload=@(Get-ChildItem "$root/b22-outer" -Recurse -File -Filter '*.7z')
if($payload.Count -ne 1){throw 'Frozen payload ambiguous'}
& 7z x $payload[0].FullName "-o$root/b22-runtime" -y | Out-Null
if($LASTEXITCODE){throw 'Cannot extract frozen embedded runtime'}
$baseAsar=@(Get-ChildItem "$root/b22-runtime" -Recurse -File -Filter 'app.asar')
if($baseAsar.Count -ne 1){throw 'Frozen resource root ambiguous'}
git config --local core.autocrlf input
git config --local core.eol lf
'src-tauri/src/record_helper_import/** text eol=lf'|Add-Content .git/info/attributes
node -e "const cp=require('child_process'),fs=require('fs');for(const p of cp.execFileSync('git',['ls-files','src-tauri/src/record_helper_import'],{encoding:'utf8'}).trim().split(/\r?\n/))fs.writeFileSync(p,cp.execFileSync('git',['show','HEAD:'+p]));"
if($LASTEXITCODE){throw 'Canonical Record source checkout failed'}
git add --renormalize -- src-tauri/src/record_helper_import
git diff --cached --exit-code HEAD
if($LASTEXITCODE){throw 'Record source normalization changed code'}
$manifest=[ordered]@{}
foreach($cli in @('my-finance-cli','purchase-excel-cli','official-document-cli','record-helper-cli')){
  $from=Join-Path $baseAsar[0].DirectoryName $cli
  if(!(Test-Path "$from/$cli.exe")){throw 'Approved helper missing'}
  New-Item -ItemType Directory "build/$cli" -Force | Out-Null
  Copy-Item "$from/*" "build/$cli/" -Recurse
  $manifest[$cli]=(Get-FileHash "build/$cli/$cli.exe").Hash.ToLowerInvariant()
}
$pin=Get-Content "$root/addon/chatgpt-native-integrity.json" -Raw | ConvertFrom-Json
if($pin.sourceSha -cne $nativeSource -or $pin.sha256 -cne $approvedAddon -or (Get-FileHash "$root/addon/chatgpt_main.node").Hash -ine $approvedAddon){throw 'AI-04 addon provenance mismatch'}
# The frozen source predates the generated addon's local ignore rule.
'/build/chatgpt-main/' | Add-Content .git/info/exclude
New-Item -ItemType Directory 'build/chatgpt-main','build/chatgpt-auth-cli','build/electron-p0-app/main' -Force | Out-Null
Copy-Item "$root/addon/chatgpt_main.node" 'build/chatgpt-main/'
@{format=1;sourceSha=$env:PRODUCT_SOURCE_SHA;sha256=$approvedAddon} | ConvertTo-Json -Compress | Set-Content 'build/electron-p0-app/main/chatgpt-native-integrity.json'
$manifest['chatgpt-main']=$approvedAddon
$manifest | ConvertTo-Json | Set-Content "$env:GOOGLE_PRODUCT_ROOT/export/NATIVE-REUSE.json"
$env:CARGO_BUILD_JOBS='2'
$env:CARGO_TARGET_DIR=Join-Path $root 'cargo-auth'
cargo build --locked --release --manifest-path tools/chatgpt-auth-cli/Cargo.toml --bin chatgpt-auth-cli
if($LASTEXITCODE){throw 'Auth CLI build failed'}
Copy-Item "$env:CARGO_TARGET_DIR/release/chatgpt-auth-cli.exe" 'build/chatgpt-auth-cli/'
node --input-type=module -e "import {coreHashes,adapterHashes,sha,verifyChatGptPackage} from './scripts/electron-p0/chatgpt-package.mjs'; import {readFile,writeFile} from 'node:fs/promises'; const executable='chatgpt-auth-cli.exe',root='build/chatgpt-auth-cli'; await writeFile(root+'/manifest.json',JSON.stringify({format:1,dirty:false,sourceSha:process.env.PRODUCT_SOURCE_SHA,executable,executableSha256:sha(await readFile(root+'/'+executable)),coreSha256:await coreHashes(),adapterSha256:await adapterHashes(),tauriDependency:false,credentialProtection:'Windows DPAPI user-scope'}));await verifyChatGptPackage();"
if($LASTEXITCODE){throw 'Auth CLI provenance failed'}

$env:RC_EVIDENCE=Join-Path $env:GOOGLE_PRODUCT_ROOT 'export'
node scripts/release/beta16-general-native-checkout.mjs
if($LASTEXITCODE){throw 'Approved helper provenance does not match the checkout'}
$dirty=git status --porcelain
if($LASTEXITCODE -or $dirty){throw "Source checkout differs after native staging: $dirty"}
