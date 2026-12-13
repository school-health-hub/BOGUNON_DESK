import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {scan} from './engine.mjs'

const source=fs.readFileSync('fixtures/usability.json')
assert.equal(createHash('sha256').update(source).digest('hex'),
  fs.readFileSync('evidence/usability.sha256','utf8').split(' ')[0])
const cases=JSON.parse(source)
const baseline=JSON.parse(fs.readFileSync('evidence/baseline.json'))
assert.equal(cases.length,42)
assert.equal(new Set(cases.map(x=>x.id)).size,42)
const lines=['case,expected,v1_technical,v1_local,v1_1_technical,v1_1_risk,rules']
for(const [index,{id,options,input,expected}] of cases.entries()){
  const old=baseline[index]
  assert.equal(old.id,id)
  const r=scan(options,[input])
  assert.deepEqual(r,scan(options,[input]))
  assert.equal(r.risk,expected,id)
  assert.equal(r.technical,({LOW:'PASS',MEDIUM:'REVIEW_REQUIRED',HIGH:'BLOCK'})[expected],id)
  assert.equal(r.policy,'REVIEW_REQUIRED')
  const findings=r.rows.flatMap(row=>row.evidence)
  for(const finding of findings){
    assert.ok(finding.advice?.length>0)
    assert.equal(finding.masked,'[REDACTED]')
  }
  if(id==='mask'||id==='ai-contract'){
    assert.ok(r.unverified.includes('ai'))
    assert.equal(r.connections[0].seen.length,id==='mask'?1:7)
  }
  if(id==='file'||id==='image-input') assert.ok(r.rows.find(x=>x.id==='ai').count>0)
  assert.doesNotMatch(JSON.stringify(r),/example\.invalid|SIMULATED|SYNTHETIC_ONLY/)
  const oldSignal=old.hits.some(x=>x[1]==='BLOCK')?'BLOCK':old.hits.length?'REVIEW_REQUIRED':'PASS'
  lines.push([id,expected,old.technical,oldSignal,r.technical,r.risk,findings.map(x=>x.reason).join('|')].join(','))
}
const desk={product:'desk'}
assert.throws(()=>scan({...desk,approvedReads:['https://example.invalid/read?token=fake']},['ok']))
assert.equal(scan(desk,['console.log(maskPII(one), "sample@example.invalid")']).risk,'HIGH')
assert.equal(scan(desk,['if(false){\\nconsole.error("sample@example.invalid")\\n}'.replaceAll('\\n','\n')]).risk,'LOW')
assert.equal(scan(desk,['maskPII(one);sendToAi(documentText)']).risk,'MEDIUM')
assert.equal(scan(desk,['const k="sb_publishable_EXAMPLE"; const token="sb_secret_SIMULATED_00000001"']).risk,'HIGH')
assert.equal(scan(desk,['console.log("studentName")']).risk,'LOW')
assert.equal(scan(desk,['// demo\nconsole.error("sample@example.invalid")']).risk,'HIGH')
assert.equal(scan(desk,['a'.repeat(2049)]).risk,null)
assert.equal(scan({product:'clinic',features:['linkage']},['학급·시간·질환']).risk,'LOW')
assert.equal(scan({product:'desk',tech:[]},['allow write: if true;']).risk,'LOW')
for(const product of ['desk','sudari']){
  const r=scan({product},['sendToAi(attachment)'])
  assert.ok(r.rows.filter(q=>q.id.startsWith('health.')).every(q=>q.status==='N/A'))
  assert.equal(r.risk,'MEDIUM')
}
assert.equal(scan(desk,['const example = "sb_secret_SIMULATED_00000001"; console.error(example)']).risk,'HIGH')
assert.equal(scan(desk,['const fixture = "sample@example.invalid"; console.log(maskPII(fixture))']).risk,'LOW')
assert.equal(scan({product:'desk',tech:['firebase']},['allow read: if true;']).risk,'MEDIUM')
assert.equal(scan(desk,['const imageBytes = "test"; maskPII(imageBytes); sendToAi(imageBytes)']).risk,'MEDIUM')
console.log(lines.join('\n'))
