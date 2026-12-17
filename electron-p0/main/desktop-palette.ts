import type {Rectangle} from 'electron';
type PaletteWindow={isDestroyed():boolean;isVisible():boolean;showInactive():void;hide():void;setOpacity(opacity:number):void;setIgnoreMouseEvents(ignore:boolean,options?:{readonly forward:boolean}):void;destroy():void};
export type PaletteFailureGate={consume():boolean};
export const createPaletteFailureGate=({qa,value}:Readonly<{qa:boolean;value?:string}>):PaletteFailureGate=>{
 let pending=qa&&value==='once';return{consume:()=>{if(!pending)return false;pending=false;return true;}};
};
export const desktopPaletteOptions=(workArea:Rectangle)=>({...workArea,transparent:true,opacity:0,frame:false,skipTaskbar:true,alwaysOnTop:false,show:false,paintWhenInitiallyHidden:true,backgroundColor:'#00000000',hasShadow:false,focusable:true,resizable:false,movable:false} as const);
/** A shown HWND must receive a compositor frame while still invisible before exposure. */
export class DesktopPaletteLifecycle{
 private quitting=false;private interactive=false;private native=false;private rendered=false;private requested=false;private painted=false;private preparing:Promise<void>|null=null;
 constructor(private readonly window:PaletteWindow,private readonly prepareFrame:()=>Promise<void>=async()=>{}){}
 isReady():boolean{return this.native&&this.rendered&&this.painted;}
 async nativeReady():Promise<void>{this.native=true;await this.present();}
 async rendererReady():Promise<void>{this.rendered=true;await this.present();}
 private async present():Promise<void>{
  if(!this.requested||!this.native||!this.rendered||this.quitting||this.window.isDestroyed())return;
  if(this.preparing)return this.preparing;
  if(this.painted){if(!this.window.isVisible())this.window.showInactive();this.window.setOpacity(1);return;}
  this.interactive=false;this.window.setIgnoreMouseEvents(true,{forward:true});this.window.setOpacity(0);this.window.showInactive();
  this.preparing=(async()=>{
   try{await this.prepareFrame();if(this.quitting||this.window.isDestroyed())return;this.painted=true;if(this.requested)this.window.setOpacity(1);else this.window.hide();}
   catch(error){if(!this.window.isDestroyed())this.window.hide();throw error;}
   finally{this.preparing=null;}
  })();
  return this.preparing;
 }
 async show():Promise<void>{this.requested=true;await this.present();}
 hide():void{this.requested=false;if(this.quitting||this.window.isDestroyed())return;this.interactive=false;this.window.setIgnoreMouseEvents(true,{forward:true});this.window.hide();}
 setInteractive(interactive:boolean):void{if(this.quitting||this.window.isDestroyed()||!this.isReady()||this.interactive===interactive)return;this.interactive=interactive;if(interactive)this.window.setIgnoreMouseEvents(false);else this.window.setIgnoreMouseEvents(true,{forward:true});}
 beginQuit():void{if(this.quitting)return;this.quitting=true;this.requested=false;if(!this.window.isDestroyed())this.window.destroy();}
}
