import type {HealthMethod} from './workspace-health-protocol.js';
import type {WorkspaceProductApi,WorkspaceProductStatus} from './workspace-protocol.js';
export type DesktopCode='CLOSED'|'INPUT'|'UNAUTHENTICATED'|'DENIED'|'STALE'|'CONFLICT'|'NETWORK'|'OUTCOME_UNKNOWN'|'ALREADY_PROCESSED'|'RATE_LIMIT';
export interface AccessState{schools:{id:string;name:string;role:string|null;status:string;from:string;until:string|null}[];capabilities:{school:string;allow:string[]}[]}
export type DesktopOperation={kind:'health';method:HealthMethod;input:Record<string,unknown>}|{kind:'workspace';group:'school'|'tasks'|'activity'|'inventory'|'instructor';method:string;input:Record<string,unknown>}|{kind:'planning.conditions'|'planning.summary'|'planning.insurance'|'academic.status'|'academic.save';input:Record<string,unknown>};
export interface DesktopSessionView{protocolVersion:1;userId:string;generation:number;schoolId:string|null;expiresAt:number;hardExpiresAt:number}
export interface DesktopConnectionStatus extends WorkspaceProductStatus{transport:'desktop-api';configured:boolean;accountStatus:string;userId?:string;access?:AccessState}
export interface DesktopExtraReply{ok:boolean;value?:unknown;error?:{code:DesktopCode;message:string}}
export interface DesktopWorkspaceApi extends Omit<WorkspaceProductApi,'status'>{
 status():Promise<DesktopConnectionStatus>;
 extras:{conditions:(input:Record<string,unknown>)=>Promise<DesktopExtraReply>;summary:(input:Record<string,unknown>)=>Promise<DesktopExtraReply>;insurance:(input:Record<string,unknown>)=>Promise<DesktopExtraReply>;academicStatus:(input:Record<string,unknown>)=>Promise<DesktopExtraReply>;academicSave:(input:Record<string,unknown>)=>Promise<DesktopExtraReply>};
 health?:Readonly<Record<HealthMethod,(input:Record<string,unknown>)=>Promise<DesktopExtraReply>>>;
 onChanged(listener:()=>void):()=>void;
}
export const DESKTOP_EXTRA_KINDS={conditions:'planning.conditions',summary:'planning.summary',insurance:'planning.insurance',academicStatus:'academic.status',academicSave:'academic.save'} as const;
