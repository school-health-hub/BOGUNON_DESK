#![windows_subsystem = "windows"]

use sha2::{Digest, Sha256};
use std::{env, ffi::OsStr, fs::{self, File}, io::{Read, Result}, os::windows::ffi::OsStrExt, path::{Path, PathBuf}, process::{Command, Stdio}, sync::atomic::{AtomicBool,Ordering}, thread, time::{Duration, Instant}};
use windows_sys::Win32::{
    Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS, HWND, LPARAM, LRESULT, WAIT_OBJECT_0, WPARAM},
    System::{LibraryLoader::GetModuleHandleW, Threading::{CreateMutexW, OpenProcess, WaitForSingleObject}},
    UI::{Controls::{InitCommonControls, PBM_SETMARQUEE, PROGRESS_CLASSW}, WindowsAndMessaging::*},
};

const WM_STAGE: u32 = WM_APP + 1;
const WM_FINISH: u32 = WM_APP + 2;
const STATUS_ID: i32 = 101;
static MAY_CLOSE: AtomicBool = AtomicBool::new(false);

struct Input { installer: PathBuf, app: PathBuf, result: PathBuf, parent: u32, current: String, next: String, size: u64, sha256: String }

fn env_value(name: &str) -> Result<String> { env::var(name).map_err(|_| std::io::Error::new(std::io::ErrorKind::InvalidInput, name)) }
fn input() -> Result<Input> { Ok(Input {
    installer: env_value("BOGUNON_UPDATE_INSTALLER")?.into(), app: env_value("BOGUNON_UPDATE_APP")?.into(), result: env_value("BOGUNON_UPDATE_RESULT")?.into(),
    parent: env_value("BOGUNON_UPDATE_PARENT")?.parse().map_err(|_| std::io::ErrorKind::InvalidInput)?, current: env_value("BOGUNON_UPDATE_CURRENT")?, next: env_value("BOGUNON_UPDATE_VERSION")?,
    size: env_value("BOGUNON_UPDATE_SIZE")?.parse().map_err(|_| std::io::ErrorKind::InvalidInput)?, sha256: env_value("BOGUNON_UPDATE_SHA256")?,
}) }
fn wide(value: impl AsRef<OsStr>) -> Vec<u16> { value.as_ref().encode_wide().chain(Some(0)).collect() }
fn state(input: &Input, value: &str) { let _=fs::write(&input.result,value); }
fn diagnostics(input:&Input,value:&str,pid:Option<u32>,detail:&str) { let path=PathBuf::from(format!("{}.diagnostics.txt",input.result.display())); let _=fs::write(path,format!("state={value}\ninstallerPid={}\ncurrentVersion={}\nnextVersion={}\ndetail={}\n",pid.map(|v|v.to_string()).unwrap_or_default(),input.current,input.next,detail.replace(['\r','\n']," "))); }
fn notify(window:HWND,stage:usize) { unsafe { PostMessageW(window,WM_STAGE,stage,0); } }
fn finish(window:HWND,ok:bool) { unsafe { PostMessageW(window,WM_FINISH,ok as usize,0); } }
fn hash(path:&Path)->Result<(u64,String)>{let mut file=File::open(path)?;let mut digest=Sha256::new();let mut size=0;let mut buffer=[0u8;131072];loop{let count=file.read(&mut buffer)?;if count==0{break}size+=count as u64;digest.update(&buffer[..count]);}Ok((size,format!("{:x}",digest.finalize())))}
fn wait_parent(pid:u32)->bool{unsafe{let handle=OpenProcess(0x0010_0000,0,pid);if handle.is_null(){return true}let result=WaitForSingleObject(handle,120_000);CloseHandle(handle);result==WAIT_OBJECT_0}}
fn restart(input:&Input)->bool{Command::new(&input.app).current_dir(input.app.parent().unwrap_or(Path::new("."))).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn().is_ok()}

fn run(window:HWND,input:Input){
    notify(window,0);
    if !matches!(hash(&input.installer),Ok((size,ref digest)) if size==input.size && digest==&input.sha256){state(&input,"rejected-hash");diagnostics(&input,"rejected-hash",None,"installer bytes do not match the signed manifest");finish(window,false);return}
    state(&input,"parent-wait");notify(window,1);
    if !wait_parent(input.parent){state(&input,"parent-timeout");diagnostics(&input,"parent-timeout",None,"BOGUNON DESK did not close within 120 seconds");finish(window,false);return}
    state(&input,"installer-start");notify(window,2);
    let target=input.app.parent().unwrap_or(Path::new("."));
    let mut child=match Command::new(&input.installer).args(["/S","--updated",&format!("/D={}",target.display())]).current_dir(input.installer.parent().unwrap_or(Path::new("."))).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn(){Ok(value)=>value,Err(_)=>{state(&input,"installer-start-failed");diagnostics(&input,"installer-start-failed",None,"NSIS could not start");let _=restart(&input);finish(window,false);return}};
    let pid=child.id();state(&input,"installer-running");diagnostics(&input,"installer-running",Some(pid),"installation in progress");let started=Instant::now();
    let exit=loop{match child.try_wait(){Ok(Some(value))=>break Some(value),Ok(None) if started.elapsed()<Duration::from_secs(1200)=>thread::sleep(Duration::from_millis(500)),_=>break None}};
    let Some(exit)=exit else{state(&input,"installer-timeout");diagnostics(&input,"installer-timeout",Some(pid),"installer exceeded 20 minutes and was left running");finish(window,false);return};
    if !exit.success(){state(&input,"installer-exit-failed");diagnostics(&input,"installer-exit-failed",Some(pid),&format!("exitCode={}",exit.code().unwrap_or(-1)));let _=restart(&input);finish(window,false);return}
    if !input.app.is_file(){state(&input,"version-verification-failed");diagnostics(&input,"version-verification-failed",Some(pid),"installed executable is missing");finish(window,false);return}
    state(&input,&format!("installed:{}",input.next));notify(window,3);
    if !restart(&input){state(&input,"restart-failed");diagnostics(&input,"restart-failed",Some(pid),"updated application did not restart");finish(window,false);return}
    diagnostics(&input,&format!("installed:{}",input.next),Some(pid),"updated application started");finish(window,true);
}

unsafe extern "system" fn window_proc(window:HWND,message:u32,wparam:WPARAM,lparam:LPARAM)->LRESULT{match message{
    WM_CREATE=>{let title=wide("BOGUNON DESK 업데이트");let status=wide("업데이트를 안전하게 준비하고 있습니다.");CreateWindowExW(0,wide("STATIC").as_ptr(),title.as_ptr(),WS_CHILD|WS_VISIBLE,28,24,440,30,window,std::ptr::null_mut(),std::ptr::null_mut(),std::ptr::null());CreateWindowExW(0,wide("STATIC").as_ptr(),status.as_ptr(),WS_CHILD|WS_VISIBLE,28,70,440,42,window,(STATUS_ID as isize) as _,std::ptr::null_mut(),std::ptr::null());let progress=CreateWindowExW(0,PROGRESS_CLASSW,std::ptr::null(),WS_CHILD|WS_VISIBLE,28,126,440,16,window,(102isize) as _,std::ptr::null_mut(),std::ptr::null());SendMessageW(progress,PBM_SETMARQUEE,1,25);0}
    WM_STAGE=>{let value=wide(match wparam{0=>"설치 파일의 Ed25519 서명과 SHA-256 무결성을 확인하고 있습니다.",1=>"BOGUNON DESK가 안전하게 종료되기를 기다리고 있습니다.",2=>"업데이트를 설치하고 있습니다. 완료 시점을 확인할 수 없어 백분율은 표시하지 않습니다.",_=>"새 버전을 확인하고 다시 실행하고 있습니다."});SetWindowTextW(GetDlgItem(window,STATUS_ID),value.as_ptr());0}
    WM_FINISH=>{MAY_CLOSE.store(true,Ordering::Release);if wparam==0{let value=wide("업데이트를 완료하지 못했습니다. BOGUNON DESK를 다시 열어 안전하게 재시도해 주세요. 창을 닫아도 됩니다.");SetWindowTextW(GetDlgItem(window,STATUS_ID),value.as_ptr());}else{DestroyWindow(window);}0}
    WM_CLOSE=>{if MAY_CLOSE.load(Ordering::Acquire){DestroyWindow(window);}0},WM_DESTROY=>{PostQuitMessage(0);0},_=>DefWindowProcW(window,message,wparam,lparam)}}

fn main(){let Ok(input)=input() else{return};let mutex_name=wide("Local\\BOGUNON_DESK_UPDATE_HELPER");unsafe{let mutex=CreateMutexW(std::ptr::null(),1,mutex_name.as_ptr());if mutex.is_null(){return}if GetLastError()==ERROR_ALREADY_EXISTS{state(&input,"duplicate-update");CloseHandle(mutex);return}state(&input,"armed");InitCommonControls();let instance=GetModuleHandleW(std::ptr::null());let class=wide("BogunonUpdateHelperWindow");let mut wc:WNDCLASSW=std::mem::zeroed();wc.hCursor=LoadCursorW(std::ptr::null_mut(),IDC_ARROW);wc.hInstance=instance;wc.lpszClassName=class.as_ptr();wc.lpfnWndProc=Some(window_proc);wc.hbrBackground=(COLOR_WINDOW+1) as _;RegisterClassW(&wc);let title=wide("BOGUNON DESK 업데이트");let window=CreateWindowExW(WS_EX_TOPMOST,class.as_ptr(),title.as_ptr(),WS_OVERLAPPED|WS_CAPTION|WS_SYSMENU,CW_USEDEFAULT,CW_USEDEFAULT,512,210,std::ptr::null_mut(),std::ptr::null_mut(),instance,std::ptr::null());if window.is_null(){CloseHandle(mutex);return}ShowWindow(window,SW_SHOW);UpdateWindow(window);let window_value=window as isize;thread::spawn(move||run(window_value as HWND,input));let mut message:MSG=std::mem::zeroed();while GetMessageW(&mut message,std::ptr::null_mut(),0,0)>0{TranslateMessage(&message);DispatchMessageW(&message);}CloseHandle(mutex);}}
