$ErrorActionPreference='Stop'
if($env:RUNNER_ENVIRONMENT -ne 'github-hosted'){throw 'Disposable Windows Cloud runner required'}
if(([double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB) -lt 1.5){throw 'Guardian Electron automation RAM threshold'}
$base=Join-Path $env:RUNNER_TEMP 'desk-electron-devhost'
if(Test-Path $base){throw 'Host root already exists; preserve it'}
New-Item -ItemType Directory "$base/private","$base/runtime","$base/resources","$base/renderer","$base/profiles"|Out-Null
"DESK_QA_BASE=$base" >> $env:GITHUB_ENV
$zip=Join-Path $base 'private/candidate-artifact.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16656585936/zip > $zip
if($LASTEXITCODE -or (Get-FileHash $zip).Hash -ine '29a1cf19d799b9e7962d29a0fe788d1325fcf01568d8bab5badc36a5e5d98848'){throw 'Approved candidate envelope mismatch'}
Expand-Archive $zip "$base/private/envelope"
$cipher="$base/private/envelope/candidates.zip.bogc";$expected=((Get-Content "$base/private/envelope/ENCRYPTED-SHA256SUMS.txt" -Raw).Trim() -split '\s+')[0]
$auth=& node scripts/qa/google-oauth-stream-decrypt-01.mjs $cipher "$base/private/candidates.zip" "--expected-sha256=$expected"
if($LASTEXITCODE){throw 'Candidate authentication failed'}
$proof=$auth|ConvertFrom-Json
if($proof.authenticatedPasses -ne 2 -or !$proof.inputUnchanged){throw 'Incomplete two-pass authentication'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead("$base/private/candidates.zip")
try{$entry=@($archive.Entries|Where-Object FullName -CEQ 'BOGUNON-DESK-2.0.0-beta.18-win-x64.exe');if($entry.Count -ne 1){throw 'Portable ambiguous'};[IO.Compression.ZipFileExtensions]::ExtractToFile($entry[0],"$base/private/BOGUNON-DESK-2.0.0-beta.18-win-x64.exe",$false)}finally{$archive.Dispose()}
if((Get-FileHash "$base/private/BOGUNON-DESK-2.0.0-beta.18-win-x64.exe").Hash -ine '474C83502D526E591E25D7F22DC22BA5DF7224801D2AA2D97E1E55ADDC04B042'){throw 'Approved Portable bytes differ'}
# Read archives only. Do not launch or rename the operating application.
& 7z x "$base/private/BOGUNON-DESK-2.0.0-beta.18-win-x64.exe" "-o$base/private/outer" -y|Out-Null
if($LASTEXITCODE){throw 'Outer read failed'}
$inner=@(Get-ChildItem "$base/private/outer" -Recurse -File -Filter '*.7z');if($inner.Count -ne 1){throw 'Inner archive ambiguous'}
& 7z x $inner[0].FullName "-o$base/private/resource-source" 'resources/*' -r -y|Out-Null
if($LASTEXITCODE){throw 'Resource archive read failed'}
$a=@(Get-ChildItem "$base/private/resource-source" -Recurse -File -Filter app.asar);if($a.Count -ne 1){throw 'Approved ASAR ambiguous'}
$env:DESK_QA_ASAR=$a[0].FullName;$env:DESK_QA_RUNTIME="$base/runtime"
node --input-type=module -e "import fs from 'node:fs/promises';import * as asar from '@electron/asar';import crypto from 'node:crypto';import path from 'node:path';const p=process.env.DESK_QA_ASAR,r=process.env.DESK_QA_RUNTIME;if(crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex')!=='fe0e9589fda73ec9377b5f139d0a70ec7dd09aef27592cf3524e00e5e8d79099')throw Error('ASAR hash');const m=JSON.parse(asar.extractFile(p,'build-meta.json'));if(m.sourceSha!=='954eb97338592e19b6d301166fe7d3fb05a1fe5c'||m.dirty)throw Error('Source binding');asar.extractAll(p,r);for(const e of await fs.readdir(r,{withFileTypes:true})){if(e.isDirectory()&&!['main','preload'].includes(e.name)||e.isFile()&&!e.name.endsWith('.js')&&e.name!=='ai-image-capabilities.json')await fs.rm(path.join(r,e.name),{recursive:true});}await fs.rm(path.join(r,'main/main.mjs'));await fs.writeFile(path.join(r,'package.json'),JSON.stringify({type:'module',name:'isolated-runtime-modules',private:true}));await fs.mkdir('artifacts/electron-host',{recursive:true});await fs.writeFile('artifacts/electron-host/PROVENANCE.json',JSON.stringify({source:m.sourceSha,asarSha256:'fe0e9589fda73ec9377b5f139d0a70ec7dd09aef27592cf3524e00e5e8d79099',mode:'development Host, not operating app',productionEntryRemoved:true,productionConfigsRemoved:true,productExeLaunched:false,resourcesFromApprovedPackage:true}));"
if($LASTEXITCODE){throw 'Runtime module isolation failed'}
foreach($name in @('purchase-excel-cli','official-document-cli','my-finance-cli','record-helper-cli','chatgpt-auth-cli','purchase-ocr')){
 $from=Join-Path $a[0].DirectoryName $name
 if(!(Test-Path $from)){throw 'Required native resource missing'}
 Copy-Item $from "$base/resources/$name" -Recurse
}
if(Get-ChildItem $base -Recurse -File -Filter 'BOGUNON DESK.exe'){throw 'Operating application must not be extracted'}
"DESK_QA_RUNTIME=$base/runtime" >> $env:GITHUB_ENV
"DESK_QA_RESOURCES=$base/resources" >> $env:GITHUB_ENV
"DESK_QA_RENDERER=$base/renderer" >> $env:GITHUB_ENV
# Remove only newly created private input copies; original GitHub artifacts stay unchanged.
Remove-Item "$base/private" -Recurse -Force
