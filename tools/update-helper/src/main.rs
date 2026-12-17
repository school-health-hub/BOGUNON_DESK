#![windows_subsystem = "windows"]

use std::os::windows::{fs::OpenOptionsExt,process::CommandExt};
use windows_sys::Win32::Storage::FileSystem::{GetFileVersionInfoSizeW,GetFileVersionInfoW,VerQueryValueW};
fn version_matches(path:&Path,expected:&str)->bool {
    let path=wide(path);
    unsafe {
        let size=GetFileVersionInfoSizeW(path.as_ptr(),std::ptr::null_mut());
        if size==0 || size>4194304 {return false}
        let mut data=vec![0u8;size as usize];
        if GetFileVersionInfoW(path.as_ptr(),0,size,data.as_mut_ptr().cast())==0{return false}
        let mut ptr=std::ptr::null_mut();
        let mut len=0;
        if VerQueryValueW(data.as_ptr().cast(),wide(r"\VarFileInfo\Translation").as_ptr(),&mut ptr,&mut len)==0 || len<4{return false}
        let trans=std::slice::from_raw_parts(ptr as *const u16,2);
        let key=wide(format!(r"\StringFileInfo\{:04x}{:04x}\FileVersion",trans[0],trans[1]));
        if VerQueryValueW(data.as_ptr().cast(),key.as_ptr(),&mut ptr,&mut len)==0 || len==0{return false}
        // Some PE writers omit the trailing NUL from the reported UTF-16 length.
        let units=std::slice::from_raw_parts(ptr as *const u16,len as usize);
        units.strip_suffix(&[0]).unwrap_or(units).iter().copied().eq(expected.encode_utf16())
    }
}
use sha2::{Digest, Sha256};
use std::{env, ffi::OsStr, fs::{self, File}, io::{Read, Result}, os::windows::ffi::OsStrExt, path::{Path, PathBuf}, process::{Command, Stdio}, sync::atomic::{AtomicBool}, thread, time::{Duration, Instant}};
use windows_sys::Win32::{
    Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS, HWND, WAIT_OBJECT_0},
    Graphics::Gdi::UpdateWindow,
    System::{Threading::{CreateMutexW, OpenProcess, WaitForSingleObject}},
    UI::WindowsAndMessaging::*,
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
fn diagnostics(input:&Input,value:&str,pid:Option<u32>,detail:&str) { let path=PathBuf::from(format!("{}.diagnostics.txt",input.result.display())); let _=fs::write(path,format!("state={value}\ninstallerPid={}\ncurrentVersion={}\nnextVersion={}\ndetail={}\n",pid.map(|v|v.to_string()).unwrap_or_default(),input.current,input.next,detail)); }
fn notify(window:HWND,stage:usize) { unsafe { PostMessageW(window,WM_STAGE,stage,0); } }
fn finish(window:HWND,ok:bool) { unsafe { SendMessageW(window,WM_FINISH,ok as usize,0); } }
fn hash(mut file:&File)->Result<(u64,String)>{let mut digest=Sha256::new();let mut size=0;let mut buffer=[0u8;131072];loop{let count=file.read(&mut buffer)?;if count==0{break}size+=count as u64;digest.update(&buffer[..count]);}Ok((size,format!("{:x}",digest.finalize())))}
fn wait_parent(pid:u32)->bool{unsafe{let handle=OpenProcess(0x0010_0000,0,pid);if handle.is_null(){return GetLastError()==87}let result=WaitForSingleObject(handle,120_000);CloseHandle(handle);result==WAIT_OBJECT_0}}
fn restart(input:&Input)->bool{Command::new(&input.app).current_dir(input.app.parent().unwrap_or(Path::new("."))).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn().is_ok()}

fn run(window:HWND,input:Input){
    diagnostics(&input,"parent-wait",None,"verifying update");
    notify(window,0);
    let Ok(lock)=File::options().read(true).share_mode(1).open(&input.installer) else {state(&input,"installer-open-failed");finish(window,false);return};
    if !matches!(hash(&lock),Ok((size,ref digest)) if size==input.size && digest==&input.sha256){state(&input,"rejected-hash");diagnostics(&input,"rejected-hash",None,"installer bytes do not match the signed manifest");finish(window,false);return}
    notify(window,1);
    if !wait_parent(input.parent){state(&input,"parent-timeout");diagnostics(&input,"parent-timeout",None,"BOGUNON DESK did not close within 120 seconds");finish(window,false);return}
    state(&input,"installer-start");notify(window,2);
    let target=input.app.parent().unwrap_or(Path::new("."));
    let mut child=match Command::new(&input.installer).args(["/S","--updated"]).raw_arg(format!("/D={}",target.display())).creation_flags(0x08000000).current_dir(input.installer.parent().unwrap_or(Path::new("."))).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn(){Ok(value)=>value,Err(_)=>{state(&input,"installer-start-failed");diagnostics(&input,"installer-start-failed",None,"NSIS could not start");finish(window,false);return}};
    let pid=child.id();state(&input,"installer-running");diagnostics(&input,"installer-running",Some(pid),"installation in progress");let started=Instant::now();
    let exit=loop{match child.try_wait(){Ok(Some(value))=>break Some(value),Ok(None) if started.elapsed()<Duration::from_secs(1200)=>thread::sleep(Duration::from_millis(500)),_=>break None}};
    let Some(exit)=exit else{state(&input,"installer-timeout");diagnostics(&input,"installer-timeout",Some(pid),"installer exceeded 20 minutes and was left running");finish(window,false);return};
    if !exit.success(){state(&input,"installer-exit-failed");diagnostics(&input,"installer-exit-failed",Some(pid),&format!("exitCode={}",exit.code().unwrap_or(-1)));finish(window,false);return}
    if !version_matches(&input.app,&input.next){state(&input,"version-verification-failed");diagnostics(&input,"version-verification-failed",Some(pid),"installed executable is missing");finish(window,false);return}
    state(&input,&format!("installed:{}",input.next));notify(window,3);
    if !restart(&input){state(&input,"restart-failed");diagnostics(&input,"restart-failed",Some(pid),"updated application did not restart");finish(window,false);return}
    diagnostics(&input,&format!("installed:{}",input.next),Some(pid),"updated application started\ninstallerExitCode=0\nrestart=started");finish(window,true);
}

mod progress;

fn main(){let Ok(input)=input() else{return};let mutex_name=wide("Local\\BOGUNON_DESK_UPDATE_HELPER");unsafe{let mutex=CreateMutexW(std::ptr::null(),1,mutex_name.as_ptr());if mutex.is_null(){return}if GetLastError()==ERROR_ALREADY_EXISTS{state(&input,"duplicate-update");CloseHandle(mutex);return}let window=progress::create();if window.is_null(){CloseHandle(mutex);return}ShowWindow(window,SW_SHOW);ShowWindow(window,SW_SHOW);UpdateWindow(window);if fs::write(&input.result,"parent-wait").is_err(){return}let window_value=window as isize;thread::spawn(move||run(window_value as HWND,input));let mut message:MSG=std::mem::zeroed();while GetMessageW(&mut message,std::ptr::null_mut(),0,0)>0{TranslateMessage(&message);DispatchMessageW(&message);}CloseHandle(mutex);}}
#[cfg(test)]
#[test]
#[ignore = "requires a packaged Windows EXE"]
fn exact_packaged_version() {
    let exe = env::var_os("QA_PACKAGED_EXE").expect("packaged EXE required");
    let path = Path::new(&exe);
    let version = env::var("QA_PACKAGED_VERSION").unwrap();
    assert!(version_matches(path, &version));
    assert!(!version_matches(path, &format!("{version}.1")));
    assert!(!version_matches(path, &version[..version.len()-1]));
}

#[cfg(test)]
#[test]
fn terminal_window_lifecycle() {
    unsafe {
        let window = progress::create();
        assert!(!window.is_null());
        ShowWindow(window, SW_SHOW);
        SendMessageW(window, WM_CLOSE, 0, 0);
        assert_ne!(IsWindow(window), 0);
        let handle = window as isize;
        let worker = thread::spawn(move || finish(handle as HWND, true));
        let mut message: MSG = std::mem::zeroed();
        while GetMessageW(&mut message, std::ptr::null_mut(), 0, 0) > 0 {
            TranslateMessage(&message);
            DispatchMessageW(&message);
        }
        worker.join().unwrap();
        assert_eq!(IsWindow(window), 0);
    }
}
