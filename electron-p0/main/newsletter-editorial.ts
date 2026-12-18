import {monthlyTopics} from '../newsletter-archive.js';
export type IssueCopy=import('../finished-newsletter-protocol.js').IssueCopy;
export function finalizeCopy(month:string,topics:readonly string[]=monthlyTopics(Number(month.slice(-2)))):IssueCopy{
 if(new Set(topics.map(t=>t.replaceAll(' ',''))).size!==6)throw Error('duplicate');
 return {month,theme:'Example',season:'Sample',items:topics.map((title,i)=>({title,lead:'sample '+i,actions:[1,2,3,4].map(n=>'action '+i+'-'+n),close:'end',scene:'test'}))};
}
export function pageCopy(plan:IssueCopy,index:number){return {index,month:plan.month};}
