import {inspectRecordHelperPrivacy} from './privacy.mjs'
import {health,obligations} from './registry.mjs'
import {statements,calls} from './context.mjs'

const block='BLOCK', review='REVIEW_REQUIRED'
const hard=/\b(?:sb_secret_|sk-|ghp_|github_pat_|xox[baprs]-)[\w-]{8,}|-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----\s+[A-Za-z0-9+/]{16,}|\bBearer\s+[\w.-]{12,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{6,}/i
const fields=/\b(?:studentName|studentId|phoneNumber|sensitiveData|personalData|documentText|imageBytes|fileContent|attachment)\b/i
const aiChecks={
  need:/\b(?:aiWhenNeeded|needsAi)\s*\(/i,mask:/\b(?:maskPII|maskSensitive|redactPersonal)\s*\(/i,
  consent:/\b(?:approveTransfer|reviewNewsletter|confirmTransfer)\s*\(/i,
  scope:/\b(?:validateScope|checkPayload|verifyScope)\s*\(/i,
  response:/\b(?:validateResponse|validateAiResult)\s*\(/i,
  action:/\b(?:approveAction|confirmAction)\s*\(/i,logs:/\b(?:redactLog|safeLog)\s*\(/i
}
const privateValue=text=>inspectRecordHelperPrivacy(text).findings.some(x=>!['건강·민감정보','학생 이름','연락처'].includes(x)) ||
  /(?:학생명|학생\s*이름|이름|성명|연락처|진단명|건강검사|질병|상담\s*내용|검사\s*결과|투약\s*내역|보건실\s*방문|질환명)\s*[:=]\s*\S/.test(text)
const splitLiteral=/['"]\s*\+\s*['"]/g
function credentials(raw,code,selection,hit){
  // A credential-shaped string inside quoted documentation is not a live assignment.
  const documentation=/^\s*(?:const|let|var)\s+(?:example|sample|fixture|mock)\w*\s*=\s*@\s*$/i.test(code)
  if(documentation && !hard.test(raw)) return
  if(documentation) {
    hit('secret',review,'check-credential-context')
    return
  }
  const folded=raw.replace(splitLiteral,'')
  const assignment=/\b(api[_-]?key|private[_-]?key|secret|client[_-]?secret|access[_-]?token|token|password|service_role|serviceRoleKey|key)["']?\s*[:=]\s*["'\x60]([^"'\x60]+)["'\x60]/ig
  let found=false
  for(const m of folded.matchAll(assignment)){
    const value=m[2]
    if(/^sb_publishable_[\w-]+$/.test(value) ||
       (/^AIza[\w-]{30,}$/.test(value)&&selection.tech.includes('firebase')&&/^apiKey$/i.test(m[1]))) continue
    if(hard.test(value)){
      hit('secret',block,folded===raw?'credential-literal':'split-credential')
      found=true
    } else if(!/^(?:example|placeholder|your[_-]|<|\$\{)/i.test(value) &&
      (m[1].toLowerCase()!=='key'||folded!==raw)){
      hit('secret',review,folded===raw?'unresolved-key':'split-unknown')
    }
  }
  if(!found&&hard.test(folded)){
    const exposed=/\b(?:const|var|let)\s+\w+\s*=\s*@/.test(code) && !/\b(?:example|fixture|sample|mock)\w*\s*=/i.test(code)
    hit('secret',exposed?block:review,'check-credential-context')
  }
  if(/\bservice_role\b/.test(raw)&&/\b(?:client|publishableKey)\b/i.test(code))
    hit('secret',review,'server-only-context')
}

function extensions(code,selection,hit){
  if(obligations[selection.product].test(code)&&
    /\b(?:executeTool|runSkill|syncTasks|registerDevice|publishContent|broadcast|releaseFile|openExternal|openPath|submitAttendance|grantRole)\s*\(/i.test(code))
    hit('product',review,'verify-profile-controls')
  if(/\b(?:isAdmin|schoolId|tenantId|userId)\b\s*(?:===?|!==?)/i.test(code))
    hit('access',review,'verify-role-and-tenant')
  if(/\ballow\s+(?:read|write|create|update|delete)|request\.auth|match\s+\//i.test(code))
    hit('firebase',/\ballow\s+[\w,\s]*\b(?:write|create|update|delete)\b[\w,\s]*:\s*if\s+true\s*$/i.test(code)?block:review,'check-auth-school-owner-and-deployment')
  if(/row level security|create policy|auth\.uid|supabase\.auth/i.test(code))
    hit('supabase',review,'check-role-school-using-and-with-check')
  if(/\bipcMain\.(handle|on)|contextBridge\.exposeInMainWorld|ipcRenderer\.invoke/.test(code)){
    hit('ipc',review,'trace-renderer-preload-main')
    if(/ipcMain/.test(code)){
      if(!/assertSender|senderFrame/.test(code)) hit('ipc',review,'verify-sender')
      if(!/parse\(|validate|schema/i.test(code)) hit('ipc',review,'verify-input')
      if(/readFile|writeFile|openPath/.test(code)) hit('ipc',review,'verify-file-scope')
    }
  }
  if(/dangerouslySetInnerHTML|NEXT_PUBLIC_.*SECRET/.test(code)) hit('web',review,'check-server-boundary')
  if(/launchInstaller\s*\(|verifySignature\s*\(/i.test(code)) hit('update',review,'verify-publisher-and-digest')
}

export function inspect(source,selection,emit,approvedReads,observe){
  const bindings=new Map()
  const items=Array.from(statements(source))
  for(const [index,item] of items.entries()){
    const {code,raw,line}=item
    const hit=(id,status,reason)=>emit(id,status,reason,line)
    if(raw.length>4096){hit('privacy',review,'statement-limit');continue}
    const form=/<form\b[^>]*action\s*=/i.test(code)
    const input=/<input\b|createElement\s*\(@|\.placeholder\s*=/.test(code)
    const example=/^\s*(?:example|sample|예시)\s*[:：]/i.test(raw)
    if(example && !code.includes('(') && !hard.test(raw)) continue
    const synthetic=/^\s*(?:const|let|var)\s+(?:fixture|sample|mock|example)\w*\s*=/i.test(code)
    const literalOnly=/^\s*@\s*$/.test(code)
    if(literalOnly&&!hard.test(raw)) continue
    credentials(raw,code,selection,hit)
    extensions(code,selection,hit)
    const personal=privateValue(raw)
    const matches=selection.features.filter(n=>health[n].test(raw))
    const record=/(?:[:：]|(?:반|학급|시간|시각|질환|진단)\s*=)\s*["']?[\w가-힣]/.test(raw)
    const label=input&&/학생\s*이름|보호자\s*연락처|학번/.test(raw)
    if(!synthetic && (label || (personal&&!/^\s*(?:example|sample)\b/i.test(raw))))
      hit('privacy',review,'identifier-or-field')
    if(input && !label && !matches.length && /교사용|개인정보|연락처/.test(raw))
      hit('privacy',review,'confirm-field-purpose')
    if(!synthetic && (input||record)) for(const name of matches)
      hit('health.'+name,review,name==='linkage'?'combined-identifiers':'health-marker')
    if(form){
      const payload=/<input\b[^>]*\bvalue\s*=/i.test(raw)&&(personal||hard.test(raw))
      hit('transfer',payload?block:review,payload?'sensitive-payload':'destination-and-approval')
    }
    if(/document\.cookie\s*=/.test(code)&&personal) hit('storage',block,'plaintext-sink')
    if(/mode:\s*0o?777/.test(code)) hit('storage',review,'path-or-content')

    for(const site of calls(item)){
      const {name,args,shape,before}=site
      const log=/^(console|logger)\./.test(name)
      const store=/Storage\.setItem|writeFile/.test(name)
      const ai=/^(sendToAi|invokeAi|generateText|generateImage|callProvider)$/i.test(name)||
        /api\.openai\.com|generativelanguage\.googleapis\.com/i.test(args)
      const issue=(id,status,reason)=>emit(id,status,reason,site.line)
      const masked=/^\s*(?:maskPII|maskSensitive|redactPersonal)\s*\(\s*[\w$.]+\s*\)\s*$/.test(shape)
      const ids=shape.match(/[A-Za-z_$][\w$]*/g)??[]
      const linked=ids.some(x=>bindings.get(x)==='private')
      const plainReference=/^\s*[\w$]+\s*$/.test(shape) ||
        /\bbody\s*:\s*[\w$]+\s*[,}]/.test(shape)
      const direct=privateValue(args)||hard.test(args.replace(splitLiteral,''))
      const possible=linked||fields.test(shape)||ids.some(x=>bindings.get(x)==='unknown')
      const concrete=(direct||(linked&&plainReference))&&!masked
      const risk=concrete?block:review
      if(log||store){
        if(concrete || (possible&&!masked))
          issue('storage',risk,concrete?(log?'sensitive-log':'plaintext-sink'):'verify-value-class')
        else if(/\/tmp\/|tempdir\(/i.test(args)) issue('storage',review,'path-or-content')
        continue
      }
      const simple=/^\s*["']([^"']+)["']\s*$/.exec(args)
      const approved=name==='fetch'&&simple&&approvedReads.has(simple[1])
      if(concrete) issue('transfer',block,'sensitive-payload')
      else if(!approved && (!ai || (possible&&!masked) || name==='fetch'))
        issue('transfer',review,/webhook\.site|hooks\.slack\.com|discord\.com\/api\/webhooks/i.test(args)?'webhook':'destination-and-approval')
      // An isolated masking call is not evidence of a missing approval.
      // Leave unobserved AI controls NOT RUN. Extra arguments cancel this exception.
      if(ai && (possible||concrete||masked)){
        const seen=[]
        const prior=items.slice(Math.max(0,index-4),index).map(x=>x.code).join(' ')+before
        const later=items.slice(index+1,index+5).map(x=>x.code).join(' ')
        for(const [key,pattern] of Object.entries(aiChecks)){
          const scope=key==='mask'?shape:['need','consent','scope'].includes(key)?prior:later
          if(pattern.test(scope)) seen.push(key)
          else if(!masked) issue('ai',review,'unconfirmed-'+key)
        }
        observe(site.line,seen)
      }
    }
    const reassigned=/^\s*([$\w]+)\s*=(?!=)/.exec(code)
    if(reassigned) bindings.delete(reassigned[1])
    const variable=/^\s*(?:const|let|var)\s+([$\w]+)\s*=\s*/.exec(code)
    if(variable){
      const value=raw.slice(variable[0].length)
      const direct=/^["'\x60][^"'\x60]*["'\x60]\s*$/.test(value)
      bindings.set(variable[1],direct&&(privateValue(value)||hard.test(value))?'private':
        fields.test(code.slice(variable[0].length))||personal?'unknown':'other')
    }
  }
}
