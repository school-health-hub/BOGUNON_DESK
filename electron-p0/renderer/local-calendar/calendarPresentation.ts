/** Presentation only. UTC audit values and KST event wall times stay unchanged. */
export function formatCalendarTimestamp(value:string):string{
 const instant=new Date(value);
 return Number.isFinite(instant.getTime())?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(instant):'시각 확인 필요';
}
