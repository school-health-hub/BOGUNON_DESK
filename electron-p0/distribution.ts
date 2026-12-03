// Build-time channel only. Never read a user-controlled runtime environment switch.
declare const __BOGUNON_STORE__: boolean;
export const STORE_BUILD = typeof __BOGUNON_STORE__ !== 'undefined' && __BOGUNON_STORE__;
export const distributionProfileName = (base:string,store=STORE_BUILD) => store ? base+'-STORE' : base;
export const storeUpdateMessage = 'Microsoft Store에서 앱을 업데이트합니다. 기존 설치 파일로 업데이트하지 마세요.';
export function assertDistributionAction(action:string,store=STORE_BUILD){
 if(store && (action==='finance'||action.startsWith('p2:finance:')||action.startsWith('p0:update:')&&action!=='p0:update:status'))throw Error('이 Store 배포본에서 지원하지 않는 작업입니다.');
}
