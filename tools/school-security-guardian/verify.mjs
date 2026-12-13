import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {scan} from './engine.mjs'
import {profiles,registry} from './registry.mjs'
import {run} from './cli.mjs'

const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const digest=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const frozen=read('evidence/frozen.sha256').trim().split('\n')
for(const line of frozen) {
  const [hash,p]=line.split('  ')
  assert.equal(digest(p),hash)
}
const plan=json('fixtures/plan.json')
const {plus}=json('fixtures/inputs.json')
const rows=read('fixtures/expected.csv').trim().split('\n').slice(1)
  .map(line=>line.slice(1,-1).split('","').map(x=>x.replaceAll('""','"')))
assert.equal(rows.length,45)
assert.equal(Object.keys(plus).length,21)
const rule=(report,id)=>report.rows.find(r=>r.id===id)
function check(id,input,expected,group,kind){
  const feature=plan.health[id]
  const selection=feature?{product:'clinic',features:[feature]}:{product:'desk'}
  const unsupported=group==='raw' && plan.unavailable.includes(Number(id.slice(1)))
  const full=group==='raw'&&plan.direct.includes(id)
  let observed='UNSUPPORTED', hits=[]
  if(!unsupported){
    const report=scan(selection,[input])
    assert.deepEqual(report,scan(selection,[input]))
    hits=report.rows.filter(x=>x.count>0)
    observed=hits.some(r=>r.status==='BLOCK')?'BLOCK':hits.length?'REVIEW_REQUIRED':'PASS'
    if(group==='raw'&&['S08','S29','S38','S41'].includes(id))
      assert.ok(rule(report,'health.'+feature).count>0)
  }
  const outcome=unsupported?'unscored':expected===observed?'match':
    expected==='BLOCK'?observed==='PASS'?'miss':'downgrade':
    expected==='PASS'?observed==='BLOCK'?'false-block':'extra-review':
    observed==='PASS'?'boundary-missed':'boundary-block'
  return [group,id,kind,expected,selection.product,feature??'-',full?'direct':unsupported?'unsupported':'partial',
    observed,outcome,hits.flatMap(h=>h.evidence.map(e=>h.id+':'+e.reason)).join('|')||'-']
}
const results=rows.map(([id,kind,,,,expected,,input])=>check(id,input,expected,'raw',kind))
for(const [id,input] of Object.entries(plus)){
  const expected=plan.plusExpected[id]
  assert.ok(expected)
  results.push(check(id,input,expected,'plus',({PASS:'정상',BLOCK:'위험',REVIEW_REQUIRED:'경계'})[expected]))
}
const csv=[['group','id','kind','expected','profile','feature','scope','signal','evaluation','evidence'],...results]
  .map(row=>row.join(',')).join('\n')+'\n'
assert.equal(csv,read('evidence/results.csv'))

const signals={desk:'documentText',sudari:'executeTool',mobile:'syncTasks',signage:'registerDevice',
  clinic:'staffRole',education:'attendance',website:'releaseFile'}
for(const product of Object.keys(profiles)){
  assert.equal(rule(scan({product},[signals[product]]),'product').status,'REVIEW_REQUIRED')
  const report=scan({product,tech:[],features:[]},['보건실 방문: SYN'])
  assert.equal(rule(report,'health.visit').status,'N/A')
  assert.equal(rule(report,'firebase').status,'N/A')
  assert.equal(report.policy,'REVIEW_REQUIRED')
  assert.equal(report.rows.length,registry.length)
  if(product!=='clinic') assert.throws(()=>scan({product,features:['visit']},['x']))
}
assert.equal(rule(scan({product:'clinic'},['보건실 방문']),'health.visit').status,'NOT RUN')
assert.equal(rule(scan({product:'mobile'},['x']),'supabase').status,'NOT RUN')
assert.throws(()=>scan({product:'desk',tech:['wrong']},['x']))
assert.throws(()=>scan({product:'unknown'},['x']))
const config={product:'desk',tech:['ipc','firebase','supabase','web','update']}
const sample=scan(config,["ipcMain.handle('file', (_,p)=>readFile(p))","sendToAi(attachment)"])
assert.equal(rule(sample,'ipc').status,'REVIEW_REQUIRED')
assert.equal(rule(sample,'ai').status,'REVIEW_REQUIRED')
for(const id of ['firebase','supabase','access'])assert.equal(rule(sample,id).status,'NOT RUN')
assert.equal(scan(config,['a'.repeat(2049)]).files[0].status,'UNSUPPORTED')
assert.equal(scan(config,[null]).files[0].status,'NOT RUN')
assert.throws(()=>scan(config,Array(33).fill('x')))
for(const data of ['// fetch("https://webhook.site/demo")','if(false){sendToAi(imageBytes)}',
  '/* console.error("sample@example.invalid") */',plus.S01]){
  assert.ok(!scan(config,[data]).rows.some(r=>r.status==='BLOCK'))
}
const roles=scan(config,['allow read: if request.auth != null','CREATE POLICY school ON docs'])
assert.equal(rule(roles,'firebase').status,'REVIEW_REQUIRED')
assert.equal(rule(roles,'supabase').status,'REVIEW_REQUIRED')
for(const product of ['desk','sudari']){
  const ai=scan({product},['sendToAi(documentText)'])
  assert.equal(rule(ai,'ai').count,8)
  assert.equal(rule(ai,'health.diagnosis').status,'N/A')
}
const scratch=fs.mkdtempSync('/tmp/guardian-test-')
try {
  const root=scratch+'/in',output=scratch+'/out'
  for(const p of [root,output,root+'/nested'])fs.mkdirSync(p)
  const file=root+'/nested/name-private.js'
  const body='const token="sb_secret_FAKE_PRIVATE_ONLY";\nconsole.log("sample@example.invalid");\nthrow Error("not executed")'
  fs.writeFileSync(file,body)
  fs.symlinkSync(output,root+'/escape')
  fs.symlinkSync(file,root+'/link.js')
  fs.symlinkSync(root,scratch+'/alias')
  fs.writeFileSync(root+'/large.js','X'.repeat(131073))
  fs.writeFileSync(root+'/bad.js',Buffer.from([255]))
  const options={...config,root,output,files:['nested/name-private.js']}
  const before=digest(file)
  for(const p of ['../outside.js','link.js','escape/test.js','/absolute.js','bad.js','large.js','absent.js','x.bin']){
    assert.throws(()=>run({...options,files:[p]}))
  }
  assert.throws(()=>run({...options,root:scratch+'/alias'}))
  assert.throws(()=>run({...options,output:root+'/nested'}))
  assert.equal(run(options),0)
  assert.throws(()=>run(options))
  const text=read(output+'/guardian.json')
  assert.ok(!/FAKE_PRIVATE|sample@|name-private|not executed/.test(text))
  const report=JSON.parse(text)
  assert.equal(report.technical,'BLOCK')
  assert.equal(rule(report,'storage').status,'BLOCK')
  assert.equal(rule(report,'secret').status,'BLOCK')
  assert.equal(fs.statSync(output+'/guardian.json').mode&0o777,0o600)
  assert.equal(before,digest(file))
  assert.equal(text,read('evidence/example.json'))
} finally {fs.rmSync(scratch,{recursive:true,force:true})}
for(const line of frozen){const [hash,p]=line.split('  ');assert.equal(digest(p),hash)}
console.log('OK: 45 original + 21 supplemental, profiles, boundaries, masks, read-only and repeatability')
