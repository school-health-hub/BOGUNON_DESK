export function archiveBrief(month:number){return 'Synthetic fixture '+month;}
export function monthlyTopics(month:number){return Array.from({length:6},(_,i)=>'Sample '+month+' topic '+(i+1));}
export const archiveSummary=archiveBrief;
