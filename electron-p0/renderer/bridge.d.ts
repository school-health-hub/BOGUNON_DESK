import type { P0Bridge, WorkBridge } from '../protocol';
import type {PaletteBridge} from '../palette-protocol';
declare global { interface Window { electronP0: P0Bridge; electronWork: WorkBridge;electronPalette:PaletteBridge;electronUpdate:{status:()=>Promise<import('../update-protocol.js').UpdateState>;check:()=>Promise<import('../update-protocol.js').UpdateState>;download:()=>Promise<import('../update-protocol.js').UpdateState>;cancel:()=>Promise<import('../update-protocol.js').UpdateState>;install:()=>Promise<import('../update-protocol.js').UpdateState>;openReleaseDetails:()=>Promise<void>;dismiss:()=>void;confirmInstall:(id:string,approved:boolean)=>Promise<void>;onState:(listener:(state:import('../update-protocol.js').UpdateState)=>void)=>()=>void} } }
declare global {interface Window {readonly electronDocuments:import('../product-document-protocol.js').ProductDocumentBridge}}
declare global { interface Window { readonly electronSchoolShortcuts?: import('../school-launcher.js').ShortcutBridge } }
declare global { interface Window { readonly electronAdminReview?: import('../admin-protocol.js').AdminReviewBridge } }

declare global {interface Window {readonly electronWorkExit?:import('../../src/components/workspace/RendererExitGuard').WorkExitBridge}}
declare global { interface Window { readonly electronSkills?: import('../skill-protocol.js').SkillBridge } }

declare global {interface Window {readonly electronSkillOperations?:import('../skill-protocol.js').SkillOperationBridge}}
