import type {IpcResult,NewsletterExportResult} from './protocol.js';
export const FINISHED_PAGES=['a4','cover','topic-1','topic-2','topic-3','topic-4','topic-5','topic-6'] as const;
export type FinishedPage=typeof FINISHED_PAGES[number];
export const FINISHED_LABELS:Record<FinishedPage,string>={a4:'A4 보건소식지',cover:'카드뉴스 표지','topic-1':'본문 1','topic-2':'본문 2','topic-3':'본문 3','topic-4':'본문 4','topic-5':'본문 5','topic-6':'본문 6'};
export type IssueOptions={topics?:readonly string[];target?:FinishedPage|'cards'|'all'};
export function issuePages(target:IssueOptions['target']){
 return !target||target==='all'?FINISHED_PAGES:target==='cards'?FINISHED_PAGES.slice(1):[target];
}
export type FinishedSelection='a4-png'|'card-pngs'|'a4-pdf'|'cards-pdf';
export type FinishedVersion=Readonly<{revision:number;sha256:string;bytes:number;width:number;height:number;createdAt:string;approvedAt?:string;restoredFrom?:number}>;
export type IssueCopy={month:string;theme:string;season:string;items:{title:string;lead:string;actions:string[];close:string;scene:string}[]};
export type IssueSettings=Readonly<{topics:readonly string[];format:'all'|'cards'|'a4'}>;
export type FinishedProject=Readonly<{kind:'finished-images-v1';editorial?:IssueCopy;settings?:IssueSettings;id:string;month:string;revision:number;pages:Readonly<Record<FinishedPage,readonly FinishedVersion[]>>}>;
export type FinishedSnapshot=Readonly<{project:FinishedProject;head:string;images:Partial<Record<FinishedPage,string>>}>;
export type FinishedRequest=
 | IssueOptions & {action:'generate';singlePage?:boolean;id:string;expected:string;limitedBillingConfirmed:true;model:string}
 | {action:'cancelGeneration'|'prepare'|'collect'|'stop';id:string;expected:string}
 | {action:'list'}
 | {action:'create';settings?:IssueSettings;month:string}
 | {action:'load';id:string}
 | {action:'save';settings?:IssueSettings;id:string;expected:string}
 | {action:'import';id:string;expected:string;files:readonly {page:FinishedPage;bytesBase64:string}[]}
 | {action:'approve';id:string;expected:string;page:FinishedPage}
 | {action:'restore';id:string;expected:string;page:FinishedPage;revision:number}
 | {action:'view';id:string;page:FinishedPage;revision:number}
 | {action:'export';id:string;expected:string;selection:FinishedSelection};
export type FinishedResult=FinishedSnapshot|readonly {id:string;month:string}[]|{bytesBase64:string}|NewsletterExportResult|null;
export type IssueProgress=Readonly<{page:FinishedPage;phase:'generating'|'generated'|'stopped'}>;
export type FinishedBridge=Readonly<{onProgress?:(listener:(event:IssueProgress)=>void)=>()=>void;call(request:FinishedRequest):Promise<IpcResult<FinishedResult>>}>;
