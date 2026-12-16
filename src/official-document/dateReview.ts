import {parseExplicitOfficialDocumentDate as parse} from './summaryToQuickAddDraft'

export function reviewDate(sourceDateText:string,today:string){
 const date=parse(sourceDateText.replace(/\s+\(/,'('))
 const role=/시행일/.test(sourceDateText)?'시행일':/[~～]|부터|기간/.test(sourceDateText)?'사업기간':
  /제출|기한/.test(sourceDateText)?'제출기한':/일시|일정/.test(sourceDateText)?'일정일':'불명확'
 const warnings:string[]=[]
 if(!date) warnings.push('날짜 누락·오류 또는 복수 날짜 — 직접 입력')
 else {
  const weekday=sourceDateText.match(/\(([일월화수목금토])(?:요일)?\)/)?.[1]
  if(weekday && weekday!=='일월화수목금토'[new Date(date).getUTCDay()]) warnings.push('요일 불일치')
  const days=(Date.parse(date)-Date.parse(today))/86400000
  if(days < -366 || days > 730) warnings.push('연도 확인')
 }
 return {sourceDateText,date,role,warnings}
}

export function suggest(title:string){
 const task=/제출|회신|결과\s*보고(?!회)/.test(title)
 const event=/회의|참석|행사|검사\s*실시|보고회/.test(title)
 return task===event?'':task?'task':'event'
}
