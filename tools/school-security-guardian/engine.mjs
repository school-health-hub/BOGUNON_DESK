import {inspect} from './risk.mjs'
import {registry,profiles,technologies,policies,statuses,version,select} from './registry.mjs'

export const limits = Object.freeze({files:32,bytes:131072,line:2048,lines:4096})
const rank = values => statuses.find(s=>values.includes(s)) ?? 'N/A'
// Unknown coverage is reported separately from observed technical risks.
export function aggregate(values) {
  const assessed=values.filter(x=>!['NOT RUN','UNSUPPORTED','N/A'].includes(x))
  return rank(assessed.length?assessed:values)
}
const advice={
  privacy:'필요한 입력 항목과 목적을 확인하고 불필요한 식별자를 제외하세요.',
  secret:'공개 설정과 서버 비밀을 분리하고 노출된 서버 키는 교체하세요.',
  storage:'원문을 로그에서 제외하고 저장 권한과 암호화 범위를 확인하세요.',
  access:'사용자와 학교 경계를 읽기 및 변경 후 값에 각각 적용하세요.',
  transfer:'실제 수신자와 승인 범위를 대조하고 본문에서 식별자를 제거하세요.',
  product:'프로파일의 실행 권한과 사용자 승인 범위를 확인하세요.',
  firebase:'익명 허용을 점검하고 학교·소유자 조건을 별도 환경에서 확인하세요.',
  supabase:'역할별 정책과 USING 및 WITH CHECK의 적용 범위를 확인하세요.',
  web:'서버 전용 데이터와 클라이언트 공개 범위를 구분하세요.',
  update:'설치 전 게시자와 배포물의 서명·해시 검증을 확인하세요.',
  ipc:'Main에서 호출 창, 입력 계약과 허용 경로를 검증하세요.'
}
const aiAdvice={
  need:'AI가 필요한 요청에서만 호출하는지 확인하세요.',
  mask:'전송 직전 실제 첨부와 본문의 마스킹 연결을 확인하세요.',
  consent:'전송 전 사용자 승인과 취소 경로를 확인하세요.',
  scope:'승인 후 공급자·파일·본문이 바뀌면 재확인하세요.',
  response:'응답 검증이 업무 등록보다 먼저인지 확인하세요.',
  action:'업무 실행 전에 최종 사용자 승인을 확인하세요.',
  logs:'입력과 응답 원문이 로그에서 제외되는지 확인하세요.'
}
function recommendation(id,reason){
  if(id==='ai') return aiAdvice[reason.slice(12)]
  if(id.startsWith('health.')) return '해당 보건 항목의 식별 가능성과 열람·반출 범위를 확인하세요.'
  return advice[id]
}

export function scan(settings,inputs) {
  const selection=select(settings)
  const urls=settings.approvedReads??[]
  if(!Array.isArray(urls)||urls.length>16||urls.some(u=>typeof u!=='string'||
      !/^https:\/\/[a-z0-9.-]+\/[A-Za-z0-9._/-]*$/.test(u)||new URL(u).href!==u))
    throw Error('invalid approval scope')
  const approved=new Set(['https://open.neis.go.kr/hub/SchoolSchedule',...urls])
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
  const connections=[]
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
      if(row.evidence.length<16) row.evidence.push({file,line,reason,masked:'[REDACTED]',risk:status==='BLOCK'?'HIGH':'MEDIUM',advice:recommendation(id,reason)})
    },approved,(line,seen)=>{
      if(connections.length<16) connections.push({file,line,seen})
    })
    return {file,status:'PASS'}
  })
  const incomplete=files.some(f=>f.status!=='PASS')
  if(incomplete) for(const row of rows) if(row.status==='PASS') row.status='NOT RUN'
  const assessed=rows.filter(r=>r.id!=='policy')
  const technical=aggregate(assessed.map(r=>r.status).concat(files.filter(f=>f.status!=='PASS').map(f=>f.status)))
  const risk=({BLOCK:'HIGH',REVIEW_REQUIRED:'MEDIUM',PASS:'LOW'})[technical]??null
  const unverified=assessed.filter(r=>['NOT RUN','UNSUPPORTED'].includes(r.status)).map(r=>r.id)
  return {version,selection,basis:profiles[selection.product],files,technical,risk,unverified,connections,
    policy:'REVIEW_REQUIRED',policies,rows}
}
