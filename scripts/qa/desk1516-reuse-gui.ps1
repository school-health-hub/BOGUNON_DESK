$ErrorActionPreference='Stop'
# Reuse a PASSED GUI checkpoint, not the later failed inspector probe. Exact product Source is unchanged.
$run=gh api repos/school-health-hub/BOGUNON_DESK/actions/runs/47973232303|ConvertFrom-Json
if($LASTEXITCODE -or $run.head_sha -cne '3a92f2e7c94a9c048e82160195269845dbeb4acf'){throw 'GUI controller provenance mismatch'}
$jobs=gh api repos/school-health-hub/BOGUNON_DESK/actions/runs/47973232303/jobs|ConvertFrom-Json
$gui=@($jobs.jobs[0].steps|Where-Object name -CEQ 'Actual Windows Electron and output before one final packaging')
if($LASTEXITCODE -or $gui.Count -ne 1 -or $gui[0].conclusion -cne 'success'){throw 'Previous actual Windows GUI did not pass'}
$zip=Join-Path $env:RC_PRIVATE 'validated-gui.zip'
gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/16128708373/zip > $zip
if($LASTEXITCODE -or (Get-FileHash $zip).Hash -ine '0e36eac83c035907c08de4e1679a0f81cc589ee38ae0efcc0366b2e98aaa0c85'){throw 'GUI evidence ZIP mismatch'}
$proof=Join-Path $env:TD2_EVIDENCE_ROOT 'gui-47973232303'
Expand-Archive $zip $proof
$env:DESK_GUI_PROOF=$proof
node -e "const fs=require('fs'),p=require('path'),c=require('crypto'),root=process.env.DESK_GUI_PROOF,r=JSON.parse(fs.readFileSync(p.join(root,'WINDOWS-OUTPUT-QA.json')));if(r.sourceSha!=='2264a8d9f1c429d3fe4c8d6cce1de0f4a29427ce'||r.controllerSha!=='3a92f2e7c94a9c048e82160195269845dbeb4acf'||r.status!=='PASS'||r.steps.length!==10||r.steps.some(x=>x.status!=='PASS')||r.residualProcesses!==0||r.windowStates.some(x=>!x.visible||x.minimized)||r.pdf.map(x=>x.pages).join()!=='1,2,1'||r.xlsx.length!==2||r.budget.cumulative!==2534080||r.budget.remaining!==9569920||r.budget.rate!=='20.9%')throw Error('Actual GUI checkpoint rejected');let files=0;const raw=[];for(const l of fs.readFileSync(p.join(root,'OUTPUT-SHA256SUMS.txt'),'utf8').trim().split(/\r?\n/)){const m=/^([a-f0-9]{64})  (.+)$/i.exec(l);if(!m||p.basename(m[2])!==m[2])throw Error('GUI checksum format');const bytes=fs.readFileSync(p.join(root,m[2]));if(c.createHash('sha256').update(JSON.stringify(bytes)).digest('hex')!==m[1])throw Error('Legacy JSON-buffer checksum mismatch: '+m[2]);raw.push({file:m[2],sha256:c.createHash('sha256').update(bytes).digest('hex'),legacyJsonBufferSha256:m[1]});files++;}fs.writeFileSync(p.join(process.env.TD2_EVIDENCE_ROOT,'RAW-OUTPUT-SHA256SUMS.txt'),raw.map(x=>x.sha256+'  '+x.file).join('\n')+'\n');fs.writeFileSync(p.join(process.env.TD2_EVIDENCE_ROOT,'CORRECTED-OUTPUT-HASHES.json'),JSON.stringify({sourceSha:r.sourceSha,originalGuiRun:47973232303,originalEvidenceUntouched:true,legacyEncoding:'sha256(JSON.stringify(Buffer)); verified against pinned controller 3a92f2e7',files:raw},null,2));console.log(JSON.stringify({correctedOutputFiles:raw}));console.log(JSON.stringify({actualGuiPreviouslyPassed:true,sourceSha:r.sourceSha,checksumsVerified:files,reexecuted:false}));"
if($LASTEXITCODE){throw 'Exact-source GUI evidence validation failed'}
$db=Get-Content (Join-Path $proof 'DB-BOOTSTRAP.json') -Raw|ConvertFrom-Json
Write-Output ('Reused native Windows database version: '+$db.nativeVersion)
@{sourceSha='2264a8d9f1c429d3fe4c8d6cce1de0f4a29427ce';run=47973232303;artifact=16128708373;zipSha256=(Get-FileHash $zip).Hash;guiCheckpoint='PASS';overallPreviousRun='FAIL in later QA inspector probe';reexecuted=$false}|ConvertTo-Json|Set-Content "$env:TD2_EVIDENCE_ROOT/GUI-REUSE.json"
