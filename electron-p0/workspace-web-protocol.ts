/** Canonical production WEB navigation only. Never accepts URLs, identity or tokens. */
export const WORKSPACE_WEB_ORIGIN = 'https://app.bogunon.com';
export const WORKSPACE_WEB_SOURCE = 'c6bbb0e529dcf8de8f90a93f62c973c261f090bf';
export const WORKSPACE_WEB_DESTINATIONS = {
 home: {label:'우리 보건실',path:'/workspace'},
 events: {label:'공유 일정',path:'/workspace?view=events'},
 tasks: {label:'공동 업무',path:'/workspace?view=tasks'},
 handover: {label:'인수인계',path:'/workspace?view=notes'},
 inventory: {label:'공동 물품관리',path:'/workspace?view=inventory'},
 instructor: {label:'보건지원강사 관리',path:'/workspace?view=instructor'},
 archive: {label:'내 개인 원본 보관함',path:'/health-operations-archive'},
 account: {label:'학교 및 계정 관리',path:'/account'},
} as const;
export type WorkspaceWebDestination = keyof typeof WORKSPACE_WEB_DESTINATIONS;
export interface WorkspaceWebStatus {
 available:true; transport:'system-browser'; origin:typeof WORKSPACE_WEB_ORIGIN;
 /** No browser session inspection; this is NOT a connected/authorized assertion. */
 authentication:'web-session-not-inspected';
}
export type WorkspaceWebOpenResult = {opened:true}|{opened:false;message:string};
export interface WorkspaceWebApi {
 status():Promise<WorkspaceWebStatus>;
 open(destination:WorkspaceWebDestination):Promise<WorkspaceWebOpenResult>;
}
export function workspaceWebUrl(destination:unknown):string {
 if(typeof destination!=='string'||!Object.hasOwn(WORKSPACE_WEB_DESTINATIONS,destination))throw Error('workspace_web_destination_denied');
 return WORKSPACE_WEB_ORIGIN+WORKSPACE_WEB_DESTINATIONS[destination as WorkspaceWebDestination].path;
}
