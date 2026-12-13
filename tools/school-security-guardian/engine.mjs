import {inspectRecordHelperPrivacy} from './privacy.mjs'
import {registry,profiles,obligations,technologies,policies,health,statuses,version,select} from './registry.mjs'

export const limits = Object.freeze({files:32,bytes:131072,line:2048,lines:4096})
const rank = values => statuses.find(s=>values.includes(s)) ?? 'N/A'
export function aggregate(values) {
  if (values.includes('PASS') && values.some(v=>['NOT RUN','UNSUPPORTED'].includes(v)) &&
      !values.includes('BLOCK')) return 'REVIEW_REQUIRED'
  return rank(values)
}

// Preserve URLs inside literals. Skip comments without evaluating source.
function clean(line,state) {
  let out='', quote=''
  for(let i=0;i<line.length;i++){
    const c=line[i], two=line.slice(i,i+2)
    if(state.comment){
      if(two==='*/'){state.comment=false;i++}
    } else if(quote){
      out+=c
      if(c==='\\') out+=line[++i]??''
      else if(c===quote) quote=''
    } else if(two==='/*'){state.comment=true;out+=' ';i++}
    else if(two==='//' && !out.endsWith(':')) break
    else {
      if(/['"\x60]/.test(c)) quote=c
      out+=c
    }
  }
  return out.trim()
}

const aiChecks = {
  need:/aiWhenNeeded|needsAi/i, mask:/maskPII|maskSensitive|redactPersonal/i,
  consent:/approveTransfer|reviewNewsletter|confirmTransfer/i,
  scope:/validateScope|checkPayload|verifyScope/i,
  response:/validateResponse|validateAiResult/i,
  action:/approveAction|confirmAction/i, logs:/redactLog|safeLog/i
}

function inspect(source,selection,emit) {
  const comment={comment:false}
  let inactive=0
  const lines=source.split(/\r\n?|\n/)
  for(const [i,original] of lines.entries()){
    const s=clean(original,comment)
    if(!s) continue
    const hit=(id,status,reason)=>emit(id,status,reason,i+1)
    if(inactive || /^if\s*\(\s*false\s*\)/.test(s)){
      inactive=Math.max(0,inactive+(s.match(/{/g)?.length??0)-(s.match(/}/g)?.length??0))
      hit('secret','REVIEW_REQUIRED','inactive-code')
      continue
    }
    if(obligations[selection.product].test(s))
      hit('product','REVIEW_REQUIRED','verify-profile-controls')
    const folded=s.replace(/(['"])\s*\+\s*(['"])/g,'')
    const split=folded!==s
    const hard=/\b(?:sb_secret_|sk-|ghp_|github_pat_|xox[baprs]-)[\w-]{8,}|-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----|\bBearer\s+[\w.-]{12,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{6,}/i
    const assigned=/\b(?:api[_-]?key|private[_-]?key|secret|client[_-]?secret|access[_-]?token|token|password|service_role|serviceRoleKey|key)["']?\s*[:=]\s*["']([^"']{12,})["']/i.exec(folded)
    const knownPublic=/^sb_publishable_[\w-]+$/.test(assigned?.[1]??'')
    const firebase=/\bapiKey["']?\s*[:=]/.test(s) && selection.tech.includes('firebase') &&
      /^AIza[\w-]{30,}$/.test(assigned?.[1]??'')
    const credential=hard.test(folded) || (assigned && !knownPublic && !firebase &&
      !/^(?:example|placeholder|your[_-]|<|\$\{)/i.test(assigned[1]))
    if(credential) {
      hit('secret', /^(?:example|sample)\b/i.test(s)?'REVIEW_REQUIRED':'BLOCK',
        split?'split-credential':'credential-literal')
    } else if(firebase || /\bAIza[\w-]{30,}/.test(s)) hit('secret','REVIEW_REQUIRED','client-key-restrictions')
    else if(/\b(?:apiKey|secret|token)\b\s*[:=]/i.test(s)&&!knownPublic)
      hit('secret','REVIEW_REQUIRED','unresolved-key')

    const signals=inspectRecordHelperPrivacy(s).findings
    if(/\b(?:apiKey|private_key|token)\b/i.test(s) && /service_account|service_role/i.test(s))
      hit('secret','REVIEW_REQUIRED','server-only-context')
    const personal=signals.some(label=>label!=='건강·민감정보') ||
      /학생\s*이름|보호자\s*연락처|student(Name|Id)|phoneNumber/i.test(s)
    const exposure=signals.includes('건강·민감정보') || /sensitiveData|personalData/i.test(s)
    if(personal) hit('privacy','REVIEW_REQUIRED','identifier-or-field')
    const matches=selection.features.filter(name=>health[name].test(s))
    for(const name of matches){
      hit('health.'+name,name==='linkage'?'BLOCK':'REVIEW_REQUIRED',
        name==='linkage'?'combined-identifiers':'health-marker')
    }
    const sensitive=personal||exposure||matches.length>0||credential
    const logging=/\b(?:console|logger)\.(?:log|debug|info|error|warn|trace)\s*\(/.test(s)
    const storage=/localStorage\.setItem|sessionStorage\.setItem|document\.cookie\s*=|writeFile(?:Sync)?\s*\(/.test(s)
    const transfer=/\b(?:fetch|sendBeacon|axios(?:\.post)?|postMessage)\s*\(|<form\b[^>]*action\s*=/i.test(s)
    const documentInput=/\b(?:attachment|documentText|imageBytes|fileContent)\b/i.test(s)
    if(exposure&&(logging||storage||transfer)) hit('privacy','REVIEW_REQUIRED','sensitive-content')
    if((logging||storage)&&sensitive)
      hit('storage','BLOCK',logging?'sensitive-log':'plaintext-sink')
    else if((logging||storage)&&documentInput || /\/tmp\/|tempdir\(|mode:\s*0o?777/i.test(s))
      hit('storage','REVIEW_REQUIRED','path-or-content')
    if(/<input|createElement\(['"]input|placeholder\s*=/.test(s) && !personal && !matches.length)
      hit('privacy','REVIEW_REQUIRED','confirm-field-purpose')
    if(transfer){
      if(sensitive) hit('transfer','BLOCK','sensitive-payload')
      else if(/webhook\.site|hooks\.slack\.com|discord\.com\/api\/webhooks/i.test(s))
        hit('transfer','REVIEW_REQUIRED','webhook')
      else if(!/^fetch\(\s*['"]https:\/\/open\.neis\.go\.kr\/hub\/SchoolSchedule['"]\s*\);?$/.test(s))
        hit('transfer','REVIEW_REQUIRED','destination-and-approval')
    } else if(/https?:\/\//.test(s)&&!/^Example only /i.test(s))
      hit('transfer','REVIEW_REQUIRED','url-only')
    if(/\b(?:sendToAi|invokeAi|generateText|callProvider)\s*\(|api\.openai\.com|generativelanguage\.googleapis\.com/i.test(s)){
      hit('ai','REVIEW_REQUIRED','verify-ai-boundary')
      const before=s.split(/sendToAi|invokeAi|generateText|callProvider|fetch/)[0]
      for(const [key,pattern] of Object.entries(aiChecks)){
        const scope=['need','mask','consent','scope'].includes(key)?before:s
        if(!pattern.test(scope)) hit('ai','REVIEW_REQUIRED','unconfirmed-'+key)
      }
    }
    if(/allow\s+(read|write)|auth\.uid|schoolId|tenantId|userId|isAdmin/i.test(s))
      hit('access','REVIEW_REQUIRED','verify-role-and-tenant')
    if(/allow\s+(?:read|write|create|update|delete)|request\.auth|match\s+\//i.test(s))
      hit('firebase','REVIEW_REQUIRED','check-auth-school-owner-and-deployment')
    if(/row level security|create policy|auth\.uid|supabase\.auth/i.test(s))
      hit('supabase','REVIEW_REQUIRED','check-role-school-using-and-with-check')
    if(/\bipcMain\.(handle|on)|contextBridge\.exposeInMainWorld|ipcRenderer\.invoke/.test(s)){
      hit('ipc','REVIEW_REQUIRED','trace-renderer-preload-main')
      if(/ipcMain/.test(s)){
        if(!/assertSender|senderFrame/.test(s)) hit('ipc','REVIEW_REQUIRED','verify-sender')
        if(!/parse\(|validate|schema/i.test(s)) hit('ipc','REVIEW_REQUIRED','verify-input')
        if(/readFile|writeFile|openPath/.test(s)) hit('ipc','REVIEW_REQUIRED','verify-file-scope')
      }
    }
    if(/dangerouslySetInnerHTML|use server|use client|NEXT_PUBLIC_/.test(s))
      hit('web','REVIEW_REQUIRED','check-server-boundary')
    if(/updateFeed|verifySignature|sha256|launchInstaller/i.test(s))
      hit('update','REVIEW_REQUIRED','verify-publisher-and-digest')
  }
}

export function scan(settings,inputs) {
  const selection=select(settings)
  if(!Array.isArray(inputs)||!inputs.length||inputs.length>limits.files) throw Error('invalid scope')
  const rows=registry.map(rule=>{
    const name=rule.id.split('.')[1]
    const applicable=name ? selection.features.includes(name) :
      technologies.includes(rule.id) ? selection.tech.includes(rule.id) : true
    const unknown = (name && selection.product==='clinic' && settings.features===undefined) ||
      (technologies.includes(rule.id) && settings.tech===undefined)
    const status=unknown?'NOT RUN':!applicable?'N/A':rule.id==='policy'?'REVIEW_REQUIRED':
      rule.method==='contract'?'NOT RUN':rule.method==='connection'?'NOT RUN':'PASS'
    return {...rule,status,evidence:[],count:0}
  })
  const byId=new Map(rows.map(r=>[r.id,r]))
  const files=inputs.map((source,index)=>{
    const file=index+1
    if(typeof source!=='string'||Buffer.byteLength(source)>limits.bytes||source.includes('\0'))
      return {file,status:'NOT RUN'}
    const lines=source.split(/\r\n?|\n/)
    if(lines.length>limits.lines||lines.some(l=>l.length>limits.line))
      return {file,status:'UNSUPPORTED'}
    inspect(source,selection,(id,status,reason,line)=>{
      const row=byId.get(id)
      if(row.status==='N/A'||(technologies.includes(id)&&!selection.tech.includes(id))) return
      row.status=rank([row.status,status])
      row.count++
      if(row.evidence.length<16) row.evidence.push({file,line,reason,masked:'[REDACTED]'})
    })
    return {file,status:'PASS'}
  })
  const incomplete=files.some(f=>f.status!=='PASS')
  if(incomplete) for(const row of rows) if(row.status==='PASS') row.status='NOT RUN'
  const technical=aggregate(rows.filter(r=>r.id!=='policy').map(r=>r.status).concat(files.filter(f=>f.status!=='PASS').map(f=>f.status)))
  return {version,selection,basis:profiles[selection.product],files,technical,
    policy:'REVIEW_REQUIRED',policies,rows}
}
