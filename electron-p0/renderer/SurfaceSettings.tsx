import {StoreBackupSettings} from './StoreBackupSettings';
import {useState,type ReactNode} from 'react';
import {BrandLogo} from '../../src/branding/BrandLogo';
import {BoardPlacementSettings} from './BoardPlacementSettings';
import {WindowsLifecycleSettings} from './WindowsLifecycleSettings';
import { GoogleCalendarSettings } from './google-calendar/GoogleCalendarSettings';
export function SurfaceSettings({appearance,widgets,dock,desktopSurface,onlineHealthRoom,about,saveStatus,ai,school,workFolders,initialCategory='appearance'}:{appearance:ReactNode;widgets:ReactNode;dock:ReactNode;desktopSurface?:ReactNode;onlineHealthRoom?:ReactNode;about:ReactNode;saveStatus:string;ai?:ReactNode;school?:ReactNode;workFolders?:ReactNode;initialCategory?:'appearance'|'school'|'onlineHealthRoom'}){
 const calendarBridge = typeof window === 'undefined' ? undefined : window.electronGoogleCalendar;
 const [category,setCategory]=useState<'calendar'|'appearance'|'widgets'|'dock'|'desktopSurface'|'onlineHealthRoom'|'about'|'ai'|'school'|'lifecycle'|'workFolders'|'storeBackup'>(initialCategory);
 const storeBackup=typeof window==='undefined'?undefined:window.electronWork?.storeBackup;
 const choices=[...(storeBackup?[['storeBackup','데이터 백업·복원'] as const]:[]),['appearance','화면'],['widgets','위젯'],['dock','Dock'],...(workFolders?[['workFolders','업무 폴더'] as const]:[]),...(onlineHealthRoom?[['onlineHealthRoom','온라인 보건실'] as const]:[]),...(desktopSurface?[['desktopSurface','Desktop Palette'] as const]:[]),['about','앱 정보'],...(window.electronP0?.windowsStartup?[['lifecycle','시작 및 종료'] as const]:[]),...(school?[['school','학교 프로필'] as const]:[]),...(calendarBridge?[['calendar','캘린더 연결'] as const]:[]),...(ai?[['ai','AI 연결'] as const]:[])] as const;
 const surfaceBridge = typeof window === 'undefined' ? undefined : window.electronP0?.desktopSurface;
 return <div className="rose-settings"><nav aria-label="설정 카테고리">{choices.map(([id,label])=><button key={id} type="button" aria-pressed={category===id} onClick={()=>setCategory(id)}>{label}</button>)}</nav><section aria-label={choices.find(([id])=>id===category)![1]} className="rose-settings-content">{category==='about'&&<BrandLogo className="rose-settings-brand"/>}{{appearance,widgets,dock,desktopSurface,onlineHealthRoom,about,saveStatus,ai,school,workFolders,lifecycle:null,storeBackup:storeBackup?<StoreBackupSettings bridge={storeBackup}/>:null,calendar:calendarBridge?<GoogleCalendarSettings bridge={calendarBridge}/>:null}[category]}{category==='lifecycle'&&<WindowsLifecycleSettings bridge={window.electronP0}/>} {category==='appearance'&&surfaceBridge&&<BoardPlacementSettings bridge={surfaceBridge}/>} {saveStatus&&['appearance','widgets','dock'].includes(category)&&<p role="status">{saveStatus}</p>}</section></div>;
}
