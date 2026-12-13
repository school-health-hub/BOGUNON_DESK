export const version = '1.0.0'
export const statuses = Object.freeze(['BLOCK','REVIEW_REQUIRED','NOT RUN','UNSUPPORTED','PASS','N/A'])
export const profiles = Object.freeze({
  desk: 'Electron IPC, local documents and attachments, OAuth, AI, signed updates',
  sudari: 'Skill registry, manifest permissions, tools, files, approval and AI',
  mobile: 'Account isolation, tasks, schedules, API, sync conflicts and replay',
  signage: 'Device registration, admin, tenant, media publication and playback',
  clinic: 'Staff/admin, tenant isolation, confirmed health flows only',
  education: 'Staff, signatures, training, attendance, submissions and school roles',
  website: 'Admin, distribution integrity, downloads, notices and external links'
})
export const technologies = Object.freeze(['ipc','firebase','supabase','web','update'])
export const policies = Object.freeze([
  ['KR-PRIV','https://www.law.go.kr/법령/개인정보보호법','15, 22-2, 23, 26, 28-8, 29','processing, minors, sensitive data, transfers'],
  ['KR-EDU','https://www.law.go.kr/법령/초ㆍ중등교육법','29-2, 32','curriculum software and school review'],
  ['KR-LOCAL','https://www.moe.go.kr','competent education office guidance pending','jurisdiction to confirm']
].map(([id,source,reference,scope])=>Object.freeze({id,source,reference,scope,effective:null,checked:null,status:'REVIEW_REQUIRED'})))

export const health = Object.freeze({
  visit:/보건실\s*방문|방문\s*기록/,
  exam:/건강검사|검사\s*결과/,
  diagnosis:/질환|진단|질병/,
  medication:/복약|투약|약물/,
  protection:/요보호/,
  infection:/감염병|전염병/,
  care:/상담|응급\s*처치/,
  linkage:/(?=.*(?:학급|반\s*=))(?=.*(?:시각|시간))(?=.*(?:희귀|질환|진단))/
})
const definitions = [
  ['privacy','text','identifiers and collection minimization'],
  ['secret','literal','server credentials, tokens, private material and split literals'],
  ['storage','statement','plaintext, local path, temp and log exposure'],
  ['access','contract','identity, role, account and school boundaries'],
  ['transfer','statement','destinations, payload and authorization'],
  ['ai','connection','AI safety call sites and approval order'],
  ['product','connection','profile-specific permissions and evidence'],
  ['policy','manual','official applicability pending'],
  ['ipc','connection','main, preload, renderer, sender, inputs and paths'],
  ['firebase','contract','auth, rule deployment and access simulation'],
  ['supabase','contract','auth, RLS and role simulation'],
  ['web','connection','client/server authority and exposed fields'],
  ['update','connection','publisher, manifest and artifact integrity'],
  ...Object.keys(health).map(name=>['health.'+name,'text','clinic only: '+name])
]
export const registry = Object.freeze(definitions.map(([id,method,scope])=>
  Object.freeze({id,method,scope,version})))

export function select({product,tech=[],features=[]}) {
  if (!Object.hasOwn(profiles,product) || typeof product!=='string' ||
      !Array.isArray(tech) || !Array.isArray(features) ||
      tech.some(x=>!technologies.includes(x)) ||
      features.some(x=>typeof x!=='string'||!Object.hasOwn(health,x)) ||
      (product!=='clinic' && features.length)) throw Error('invalid selection')
  return Object.freeze({product,tech:Object.freeze([...new Set(tech)].sort()),
    features:Object.freeze([...new Set(features)].sort())})
}

// These are review obligations, not assertions about production capabilities.
export const obligations = Object.freeze({
  desk: /\b(?:attachment|documentText|imageBytes|safeStorage|signInWithOAuth|openPath|openExternal|accountVault)\b/i,
  sudari: /\b(?:skillRegistry|manifest|runSkill|executeTool|toolPermissions|fileAccess)\b/i,
  mobile: /\b(?:accountId|syncTasks|upsert|scheduleSync|onConflict|retryQueue)\b/i,
  signage: /\b(?:registerDevice|deviceToken|publishContent|broadcast|deviceId|mediaUrl)\b/i,
  clinic: /\b(?:schoolId|staffId|staffRole|isAdmin|tenantId)\b/i,
  education: /\b(?:attendance|certificate|signature|trainingRecord|staffId|submission)\b/i,
  website: /\b(?:admin|downloadUrl|releaseFile|externalService|privacyPolicy)\b/i
})
