import {STORE_BUILD} from '../distribution';
import {useEffect,useState} from 'react';
import type {P0Bridge,WindowsStartupStatus} from '../protocol';

export function WindowsLifecycleSettings({bridge}:{readonly bridge:P0Bridge}) {
  const [status,setStatus]=useState<WindowsStartupStatus>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    let active=true;
    bridge.windowsStartup?.().then(value=>{if(active)setStatus(value);})
      .catch(()=>{if(active)setError('Windows의 자동 실행 설정을 읽지 못했습니다.');});
    return ()=>{active=false;};
  },[bridge]);

  async function change(enabled:boolean) {
    setBusy(true);
    setError('');
    try{
      setStatus(await bridge.setWindowsStartup?.(enabled));
    }catch{
      setError('자동 실행 설정을 변경하지 못했습니다.');
      setStatus(await bridge.windowsStartup?.().catch(()=>undefined));
    }finally{
      setBusy(false);
    }
  }

  return <>
    <h3>시작 및 종료</h3>
    <label className="windows-startup-toggle">
      <input className="workspace-switch" type="checkbox" role="switch" checked={status?.enabled??false}
        disabled={!status?.writable||busy} onChange={event=>void change(event.currentTarget.checked)}
        aria-describedby="windows-startup-description"/>
      <span>Windows 시작 시 자동 실행</span>
    </label>
    <p id="windows-startup-description">Windows에 로그인하면 BOGUNON DESK가 자동으로 실행됩니다.</p>
    {status?.available===false&&<p role="status">{STORE_BUILD?'Store 버전의 자동 실행은 아직 지원하지 않습니다.':'설치된 Windows 앱에서 설정할 수 있습니다.'}</p>}
    {status?.available&&!status.writable&&<p role="status">이 PC의 Windows 설정에서 관리합니다.</p>}
    {error&&<p role="alert">{error}</p>}
    <h4>Windows 종료 시 함께 종료</h4>
    <p>Windows를 종료하면 앱도 함께 종료됩니다. 미저장 소식지가 있으면 저장 여부를 먼저 확인합니다.</p>
  </>;
}