import type {SkillEngine} from './skills/engine.js';
import type {WriterControl} from './low-writer.js';
/** Only opens/focuses a fixed text context. No prompt, Provider, approval or task-write capability. */
export class SudariAssistantLauncher{
 private opening:Promise<void>|null=null;
 private control:WriterControl|null=null;
 constructor(private readonly engine:SkillEngine,private readonly open:(owner:unknown,created:(control:WriterControl)=>void,ready:()=>Promise<void>)=>Promise<unknown>){}
 async show(owner:unknown){
  const state=await this.engine.state();if(!state.skills.some(s=>s.id==='sudari.write'&&s.supported&&s.enabled))throw Error('Assistant disabled');
  if(this.control?.show){this.control.show();return;}
  if(this.opening)return this.opening;
  this.opening=this.start(owner);try{await this.opening;}finally{this.opening=null;}
 }
 private async start(owner:unknown){
  const grant=await this.engine.prepare(owner,'sudari.write',{}),run=await this.engine.execute(owner,grant.grant);
  if(run.result.kind!=='operation'||run.result.operation!=='assist.text')throw Error('Invalid assistant context');
  let ready=false,resolveReady!:()=>void,rejectReady!:(error:unknown)=>void;
  const opened=new Promise<void>((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
  let own:WriterControl|null=null;
  const lifetime=Promise.resolve().then(()=>this.open(owner,control=>{own=control;this.control=control;},async()=>{await this.engine.completeOperation(owner,run.runId,'succeeded');ready=true;resolveReady();}));
  void lifetime.then(()=>{if(!ready)rejectReady(Error('Assistant unavailable'));},error=>{rejectReady(error);}).finally(()=>{if(this.control===own)this.control=null;if(!ready)void this.engine.completeOperation(owner,run.runId,'failed').catch(()=>{});});
  await opened;
 }
}
