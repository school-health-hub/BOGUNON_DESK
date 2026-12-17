// DESK22-WIN-LOADER-DIAG-01: targeted loader diagnostics; POC04 retained policy.
// NOT a production launcher. No existing document is opened, no firewall/policy change.
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0A00
#endif
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <userenv.h>
#include <sddl.h>
#include <bcrypt.h>
#include <winternl.h>
#include <winioctl.h>
#include <aclapi.h>
#include <psapi.h>
#include <objbase.h>
#include <array>
#include <vector>
#include <string>
#include <sstream>
#include <iostream>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <cwctype>
#include <cwchar>
#include <utility>

#pragma comment(lib,"Ws2_32.lib")
#pragma comment(lib,"delayimp.lib")
#pragma comment(linker,"/DELAYLOAD:Ws2_32.dll")
#pragma comment(lib,"Userenv.lib")
#pragma comment(lib,"Advapi32.lib")
#pragma comment(lib,"Bcrypt.lib")
#pragma comment(lib,"Ole32.lib")
#pragma comment(lib,"Psapi.lib")

constexpr SIZE_T MiB=1024ull*1024ull;
constexpr ULONGLONG MinFree=10ull*1024ull*MiB;
struct H {
 HANDLE h=nullptr;
 H()=default; explicit H(HANDLE x):h(x){}
 H(const H&)=delete; H& operator=(const H&)=delete;
 H(H&& o) noexcept:h(o.h){o.h=nullptr;}
 H& operator=(H&& o) noexcept {if(this!=&o){reset();h=o.h;o.h=nullptr;}return *this;}
 ~H(){reset();}
 bool ok() const{return h&&h!=INVALID_HANDLE_VALUE;}
 void reset(){if(ok())CloseHandle(h);h=nullptr;}
};
struct Result {std::string id,status,detail;DWORD error=0;};
std::vector<Result> results;
void add(std::string id,std::string status,std::string detail="",DWORD error=0){
 results.push_back({id,status,detail,error});
}
std::string esc(const std::string& s){std::string r; for(char c:s){if(c=='"'||c=='\\')r+='\\';if(c=='\n'){r+="\\n";continue;}r+=c;}return r;}
std::wstring self(){std::vector<wchar_t> b(32768);DWORD n=GetModuleFileNameW(nullptr,b.data(),(DWORD)b.size());return (n&&n<b.size())?std::wstring(b.data(),n):L"";}
std::wstring q(const std::wstring& s){return L"\""+s+L"\"";} // synthetic fixed paths; quote/invalid char rejected below
std::wstring join(const std::wstring& a,const std::wstring& b){return a+L"\\"+b;}
bool component(const std::wstring& s){
 if(s.empty()||s==L"."||s==L".."||s.back()==L'.'||s.back()==L' ')return false;
 for(wchar_t c:s)if(c<32||wcschr(L"\\/:*?\"<>|",c))return false;
 return true;
}
std::wstring guid(){
 GUID g{}; if(FAILED(CoCreateGuid(&g)))return L"";
 wchar_t b[40]{};if(!StringFromGUID2(g,b,40))return L"";
 std::wstring s=b; s.erase(std::remove_if(s.begin(),s.end(),[](wchar_t c){return c==L'{'||c==L'}';}),s.end());return s;
}
bool tagOk(HANDLE f,bool isdir){
 FILE_ATTRIBUTE_TAG_INFO a{};
 if(!GetFileInformationByHandleEx(f,FileAttributeTagInfo,&a,sizeof(a)))return false;
 return !(a.FileAttributes&FILE_ATTRIBUTE_REPARSE_POINT)&& (!!(a.FileAttributes&FILE_ATTRIBUTE_DIRECTORY)==isdir);
}
bool identity(HANDLE f,FILE_ID_INFO& id){return GetFileInformationByHandleEx(f,FileIdInfo,&id,sizeof(id))!=FALSE;}
bool same(const FILE_ID_INFO&a,const FILE_ID_INFO&b){return a.VolumeSerialNumber==b.VolumeSerialNumber&&memcmp(a.FileId.Identifier,b.FileId.Identifier,sizeof(a.FileId.Identifier))==0;}
H openDir(const std::wstring& p){
 return H(CreateFileW(p.c_str(),FILE_READ_ATTRIBUTES|FILE_TRAVERSE|SYNCHRONIZE,
 FILE_SHARE_READ|FILE_SHARE_WRITE,nullptr,OPEN_EXISTING,
 FILE_FLAG_BACKUP_SEMANTICS|FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
}
bool trustedRoot(const std::wstring& p,std::vector<H>& parents,DWORD& err){
 // Local NTFS, normal absolute drive path only; no drive-root writes or reparse ancestors.
 if(p.size()<4||!iswalpha(p[0])||p[1]!=L':'||p[2]!=L'\\'||p.back()==L'\\'||p.find(L'/',0)!=std::wstring::npos){err=ERROR_INVALID_NAME;return false;}
 std::wstring drive=p.substr(0,3);
 if(GetDriveTypeW(drive.c_str())!=DRIVE_FIXED){err=ERROR_NOT_SUPPORTED;return false;}
 wchar_t fs[32]{}; if(!GetVolumeInformationW(drive.c_str(),nullptr,0,nullptr,nullptr,nullptr,fs,32)){err=GetLastError();return false;}
 if(_wcsicmp(fs,L"NTFS")){err=ERROR_NOT_SUPPORTED;return false;}
 ULARGE_INTEGER free{};if(!GetDiskFreeSpaceExW(p.c_str(),&free,nullptr,nullptr)){err=GetLastError();return false;}
 if(free.QuadPart<MinFree){err=ERROR_DISK_FULL;return false;}
 // Explicitly prohibit sensitive system directories, user-selected root must be a scratch subdirectory.
 std::wstring lower=p;std::transform(lower.begin(),lower.end(),lower.begin(),[](wchar_t c){return (wchar_t)towlower(c);});
 for(auto part:{L"\\windows",L"\\program files",L"\\programdata"})if(lower.substr(2).rfind(part,0)==0){err=ERROR_ACCESS_DENIED;return false;}
 std::wstring cur=drive;parents.emplace_back(openDir(cur));FILE_ID_INFO rootId{};
 if(!parents.back().ok()||!tagOk(parents.back().h,true)||!identity(parents.back().h,rootId)){err=GetLastError();return false;}
 size_t pos=3;while(pos<p.size()){
  size_t end=p.find(L'\\',pos);if(end==std::wstring::npos)end=p.size();
  std::wstring leaf=p.substr(pos,end-pos);if(!component(leaf)){err=ERROR_INVALID_NAME;return false;}
  if(cur.back()!=L'\\')cur+=L"\\";cur+=leaf;
  parents.emplace_back(openDir(cur));FILE_ID_INFO id{};
  if(!parents.back().ok()||!tagOk(parents.back().h,true)||!identity(parents.back().h,id)||id.VolumeSerialNumber!=rootId.VolumeSerialNumber){err=GetLastError()?GetLastError():ERROR_REPARSE_TAG_INVALID;return false;}
  pos=end+1;
 }
 // These are preliminary checks, not a general race-proof production root traversal.
 return true;
}
std::wstring sidText(PSID s){
 LPWSTR str=nullptr;if(!ConvertSidToStringSidW(s,&str))return L"";
 std::wstring r=str;LocalFree(str);return r;
}
struct TokenInfo {bool valid=false,elevated=false,admin=false,medium=false,standard=false;DWORD type=0,il=0;std::wstring userSid;};
TokenInfo tokenInfo(){
 TokenInfo t;HANDLE raw=nullptr;if(!OpenProcessToken(GetCurrentProcess(),TOKEN_QUERY,&raw))return t;H tok(raw);
 DWORD sz=0;TOKEN_ELEVATION e{};TOKEN_ELEVATION_TYPE et{};
 if(!GetTokenInformation(tok.h,TokenElevation,&e,sizeof(e),&sz)||!GetTokenInformation(tok.h,TokenElevationType,&et,sizeof(et),&sz))return t;
 t.elevated=e.TokenIsElevated!=0;t.type=(DWORD)et;
 SID_IDENTIFIER_AUTHORITY nt=SECURITY_NT_AUTHORITY;PSID ad=nullptr;
 if(!AllocateAndInitializeSid(&nt,2,SECURITY_BUILTIN_DOMAIN_RID,DOMAIN_ALIAS_RID_ADMINS,0,0,0,0,0,0,&ad))return t;
 BOOL member=FALSE;bool good=CheckTokenMembership(nullptr,ad,&member)!=FALSE;FreeSid(ad);if(!good)return t;t.admin=member!=FALSE;
 GetTokenInformation(tok.h,TokenIntegrityLevel,nullptr,0,&sz);std::vector<BYTE> buf(sz);
 if(!sz||!GetTokenInformation(tok.h,TokenIntegrityLevel,buf.data(),sz,&sz))return t;
 PSID il=reinterpret_cast<TOKEN_MANDATORY_LABEL*>(buf.data())->Label.Sid;
 t.il=*GetSidSubAuthority(il,*GetSidSubAuthorityCount(il)-1);t.medium=t.il>=SECURITY_MANDATORY_MEDIUM_RID&&t.il<SECURITY_MANDATORY_HIGH_RID;
 GetTokenInformation(tok.h,TokenUser,nullptr,0,&sz);buf.resize(sz);
 if(!sz||!GetTokenInformation(tok.h,TokenUser,buf.data(),sz,&sz))return t;
 t.userSid=sidText(reinterpret_cast<TOKEN_USER*>(buf.data())->User.Sid);
 t.standard=!t.elevated&&!t.admin&&t.medium&&et==TokenElevationTypeDefault;t.valid=!t.userSid.empty();return t;
}

struct Sec {
 PSECURITY_DESCRIPTOR sd=nullptr;SECURITY_ATTRIBUTES sa{};
 explicit Sec(const std::wstring& s){if(ConvertStringSecurityDescriptorToSecurityDescriptorW(s.c_str(),SDDL_REVISION_1,&sd,nullptr)){sa.nLength=sizeof(sa);sa.lpSecurityDescriptor=sd;sa.bInheritHandle=FALSE;}}
 ~Sec(){if(sd)LocalFree(sd);}
 bool ok()const{return sd!=nullptr;}
};
std::wstring acl(const std::wstring& user,const std::wstring& pkg=L"",bool rw=false,bool inherit=false,bool low=false){
 std::wstring flags=inherit?L"OICI":L"";std::wstring s=L"D:P(A;"+flags+L";FA;;;SY)(A;"+flags+L";FA;;;"+user+L")";
 if(!pkg.empty())s+=L"(A;"+flags+L";"+(rw?L"0x001201bf":L"0x001200a9")+L";;;"+pkg+L")";
 if(low)s+=L"S:(ML;"+flags+L";NW;;;LW)";
 return s;
}
bool makeDir(const std::wstring& p,const std::wstring& s){Sec a(s);return a.ok()&&CreateDirectoryW(p.c_str(),&a.sa);}
bool createBytes(const std::wstring& p,const std::string& data,const std::wstring& s){
 Sec a(s);if(!a.ok())return false;H f(CreateFileW(p.c_str(),GENERIC_WRITE,0,&a.sa,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr));
 if(!f.ok())return false;DWORD n=0;return WriteFile(f.h,data.data(),(DWORD)data.size(),&n,nullptr)&&n==data.size()&&FlushFileBuffers(f.h);
}
bool readBytes(HANDLE f,std::string& out,size_t bound=MiB){
 out.clear();LARGE_INTEGER z{};if(!SetFilePointerEx(f,z,nullptr,FILE_BEGIN))return false;
 std::array<char,8192>b{};DWORD n=0;do{
  if(!ReadFile(f,b.data(),(DWORD)b.size(),&n,nullptr)||out.size()+n>bound)return false;
  out.append(b.data(),n);
 }while(n);return true;
}
std::string sha256(const std::string& b){
 BCRYPT_ALG_HANDLE a=nullptr;BCRYPT_HASH_HANDLE h=nullptr;DWORD n=0,len=0;
 std::array<BYTE,32> digest{};std::string result;
 if(BCryptOpenAlgorithmProvider(&a,BCRYPT_SHA256_ALGORITHM,nullptr,0)<0)return result;
 if(BCryptGetProperty(a,BCRYPT_OBJECT_LENGTH,reinterpret_cast<PUCHAR>(&len),sizeof(len),&n,0)>=0){
  std::vector<BYTE> o(len);
  if(BCryptCreateHash(a,&h,o.data(),len,nullptr,0,0)>=0){
   if(BCryptHashData(h,(PUCHAR)b.data(),(ULONG)b.size(),0)>=0&&BCryptFinishHash(h,digest.data(),(ULONG)digest.size(),0)>=0){
    const char* hex="0123456789abcdef";for(BYTE x:digest){result+=hex[x>>4];result+=hex[x&15];}
   }BCryptDestroyHash(h);
  }
 }
 BCryptCloseAlgorithmProvider(a,0);return result;
}
bool copyBinary(const std::wstring& source,const std::wstring& dest,const std::wstring& a){
 H in(CreateFileW(source.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
 LARGE_INTEGER sz{};if(!in.ok()||!tagOk(in.h,false)||!GetFileSizeEx(in.h,&sz)||sz.QuadPart>32*MiB)return false;
 Sec s(a);H out(s.ok()?CreateFileW(dest.c_str(),GENERIC_WRITE,0,&s.sa,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr):INVALID_HANDLE_VALUE);
 if(!out.ok())return false;
 std::array<char,65536>b{};DWORD n=0,w=0;do{if(!ReadFile(in.h,b.data(),(DWORD)b.size(),&n,nullptr))return false;if(n&&(!WriteFile(out.h,b.data(),n,&w,nullptr)||w!=n))return false;}while(n);return FlushFileBuffers(out.h)!=FALSE;
}

// Job creation-time process attachment, fixed limits and suspended verification.
struct Attr {
 LPPROC_THREAD_ATTRIBUTE_LIST list=nullptr;std::vector<BYTE> storage;bool ready=false;
 explicit Attr(DWORD count){SIZE_T n=0;InitializeProcThreadAttributeList(nullptr,count,0,&n);if(n){storage.resize(n);list=reinterpret_cast<LPPROC_THREAD_ATTRIBUTE_LIST>(storage.data());ready=InitializeProcThreadAttributeList(list,count,0,&n)!=FALSE;}}
 ~Attr(){if(ready)DeleteProcThreadAttributeList(list);}
 bool set(DWORD_PTR key,void* value,SIZE_T len){return ready&&UpdateProcThreadAttribute(list,0,key,value,len,nullptr,nullptr)!=FALSE;}
};
H jobObject(SIZE_T proc,SIZE_T job,DWORD active,DWORD& err){
 H j(CreateJobObjectW(nullptr,nullptr));if(!j.ok()){err=GetLastError();return H();}
 JOBOBJECT_EXTENDED_LIMIT_INFORMATION lim{};
 lim.BasicLimitInformation.LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE|JOB_OBJECT_LIMIT_PROCESS_MEMORY|JOB_OBJECT_LIMIT_JOB_MEMORY|JOB_OBJECT_LIMIT_ACTIVE_PROCESS;
 lim.BasicLimitInformation.ActiveProcessLimit=active;lim.ProcessMemoryLimit=proc;lim.JobMemoryLimit=job;
 if(!SetInformationJobObject(j.h,JobObjectExtendedLimitInformation,&lim,sizeof(lim))){err=GetLastError();return H();}
 return j;
}
bool queryLimits(HANDLE job,SIZE_T proc,SIZE_T all,DWORD cap,JOBOBJECT_EXTENDED_LIMIT_INFORMATION& lim){
 constexpr DWORD required=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE|JOB_OBJECT_LIMIT_PROCESS_MEMORY|JOB_OBJECT_LIMIT_JOB_MEMORY|JOB_OBJECT_LIMIT_ACTIVE_PROCESS;
 return QueryInformationJobObject(job,JobObjectExtendedLimitInformation,&lim,sizeof(lim),nullptr)&&
 (lim.BasicLimitInformation.LimitFlags&required)==required&& !(lim.BasicLimitInformation.LimitFlags&(JOB_OBJECT_LIMIT_BREAKAWAY_OK|JOB_OBJECT_LIMIT_SILENT_BREAKAWAY_OK))&&
 lim.BasicLimitInformation.ActiveProcessLimit==cap&&lim.ProcessMemoryLimit==proc&&lim.JobMemoryLimit==all;
}
bool activeZero(HANDLE j){
 JOBOBJECT_BASIC_ACCOUNTING_INFORMATION a{};return QueryInformationJobObject(j,JobObjectBasicAccountingInformation,&a,sizeof(a),nullptr)&&a.ActiveProcesses==0;
}
bool waitZero(HANDLE j){for(int i=0;i<30;i++){if(activeZero(j))return true;Sleep(50);}return false;}
struct Child {H process,thread;DWORD pid=0;};
std::vector<wchar_t> envBlock(const std::wstring& scratch=L"",const std::wstring& containerProfile=L""){
 wchar_t sys[MAX_PATH]{};DWORD n=GetWindowsDirectoryW(sys,MAX_PATH);
 std::wstring root=n&&n<MAX_PATH?std::wstring(sys,n):L"";
 if(root.empty())return {};
 std::vector<wchar_t> b;auto addv=[&](const std::wstring& x){b.insert(b.end(),x.begin(),x.end());b.push_back(0);};
 if(!containerProfile.empty())addv(L"LOCALAPPDATA="+containerProfile);addv(L"SystemRoot="+root);if(!scratch.empty()){addv(L"TEMP="+scratch);addv(L"TMP="+scratch);}addv(L"WINDIR="+root);b.push_back(0);return b;
}
bool launch(const std::wstring& exe,const std::wstring& args,Attr& a,Child& c,DWORD& err,const std::wstring& cwd=L"",bool inherit=false,const std::wstring& profile=L""){
 STARTUPINFOEXW si{};si.StartupInfo.cb=sizeof(si);si.lpAttributeList=a.list;
 PROCESS_INFORMATION pi{};auto cmd=q(exe)+L" "+args;auto env=envBlock(cwd,profile);
 if(env.empty()){err=ERROR_BAD_ENVIRONMENT;return false;}
 if(!CreateProcessW(exe.c_str(),cmd.data(),nullptr,nullptr,inherit,EXTENDED_STARTUPINFO_PRESENT|CREATE_SUSPENDED|CREATE_NO_WINDOW|CREATE_UNICODE_ENVIRONMENT,env.data(),cwd.empty()?nullptr:cwd.c_str(),&si.StartupInfo,&pi)){err=GetLastError();return false;}
 c.process=H(pi.hProcess);c.thread=H(pi.hThread);c.pid=pi.dwProcessId;return true;
}
bool resume(Child& c){return ResumeThread(c.thread.h)!=DWORD(-1);}
void terminate(Child&c){if(c.process.ok()&&WaitForSingleObject(c.process.h,0)==WAIT_TIMEOUT){TerminateProcess(c.process.h,90);WaitForSingleObject(c.process.h,5000);}}
bool inJob(HANDLE p,HANDLE j){BOOL yes=FALSE;return IsProcessInJob(p,j,&yes)&&yes;}
bool createJobChild(HANDLE j,const std::wstring& args,Child& c,DWORD& e){
 Attr a(1);HANDLE list[]={j};if(!a.set(PROC_THREAD_ATTRIBUTE_JOB_LIST,list,sizeof(list))){e=GetLastError();return false;}
 return launch(self(),args,a,c,e);
}
DWORD done(Child& c,DWORD ms,bool& success){
 success=WaitForSingleObject(c.process.h,ms)==WAIT_OBJECT_0;DWORD ec=0xffffffff;
 if(success)GetExitCodeProcess(c.process.h,&ec);else terminate(c);return ec;
}
struct MemProbe {uint64_t maxPrivate=0,beforeReject=0,afterReject=0;DWORD successful=0,error=0,measureOk=0;};
bool samplePrivate(uint64_t& value,HANDLE process=GetCurrentProcess()){
 PROCESS_MEMORY_COUNTERS_EX m{};m.cb=sizeof(m);
 if(!GetProcessMemoryInfo(process,reinterpret_cast<PROCESS_MEMORY_COUNTERS*>(&m),sizeof(m)))return false;
 value=m.PrivateUsage;return true;
}
bool createMemoryJobChild(HANDLE j,Child& c,H& rd,H& wr,DWORD& e,HANDLE start=nullptr,HANDLE release=nullptr){
 SECURITY_ATTRIBUTES sa{sizeof(sa),nullptr,TRUE};HANDLE r=nullptr,w=nullptr;
 if(!CreatePipe(&r,&w,&sa,128)){e=GetLastError();return false;}rd=H(r);wr=H(w);
 if(!SetHandleInformation(rd.h,HANDLE_FLAG_INHERIT,0)){e=GetLastError();return false;}
 Attr a(2);HANDLE jobs[]={j};HANDLE handles[]={wr.h,start,release};
 if(!a.set(PROC_THREAD_ATTRIBUTE_JOB_LIST,jobs,sizeof(jobs))||!a.set(PROC_THREAD_ATTRIBUTE_HANDLE_LIST,handles,start?sizeof(handles):sizeof(HANDLE))){e=GetLastError();return false;}
 auto args=L"--child-memory "+std::to_wstring(reinterpret_cast<uintptr_t>(wr.h));
 if(start)args+=L" "+std::to_wstring(reinterpret_cast<uintptr_t>(start))+L" "+std::to_wstring(reinterpret_cast<uintptr_t>(release));
 return launch(self(),args,a,c,e,L"",true);
}
void runJob(const char* id,const std::wstring& mode,SIZE_T pl,SIZE_T jl,DWORD cap,int kind){
 DWORD err=0;auto j=jobObject(pl,jl,cap,err);if(!j.ok()){add(id,"BLOCKED","job creation/limit denied",err);return;}
 Child c;H memRead,memWrite;bool isMemory=kind==1||kind==2;
 bool launched=isMemory?createMemoryJobChild(j.h,c,memRead,memWrite,err):createJobChild(j.h,mode,c,err);memWrite.reset();
 if(!launched){add(id,"BLOCKED","creation-time job assignment failed; no fallback",err);return;}
 JOBOBJECT_EXTENDED_LIMIT_INFORMATION lim{};
 if(!inJob(c.process.h,j.h)||!queryLimits(j.h,pl,jl,cap,lim)||!resume(c)){terminate(c);add(id,"FAIL","pre-resume membership or limit verification failure",GetLastError());return;}
 bool completed=false;DWORD ec=done(c,9000,completed);
 bool zero=waitZero(j.h);JOBOBJECT_EXTENDED_LIMIT_INFORMATION end{};bool limits=queryLimits(j.h,pl,jl,cap,end);
 bool good=false;if(kind==0)good=ec==0;else if(kind==1)good=ec==200;else if(kind==2)good=ec>100&&ec<120;else if(kind==3)good=ec==(0x10000u|ERROR_ACCESS_DENIED)||ec==(0x10000u|ERROR_NOT_ENOUGH_QUOTA);else if(kind==4)good=ec==1;
 good=good&&completed&&zero&&limits&&end.PeakProcessMemoryUsed<=pl&&end.PeakJobMemoryUsed<=jl;
 std::ostringstream d;d<<"exitCode="<<ec<<"; activeZero="<<zero<<"; peakProcessCommit="<<end.PeakProcessMemoryUsed<<"; peakJobCommit="<<end.PeakJobMemoryUsed<<"; configuredProcess="<<pl<<"; configuredJob="<<jl<<"; activeCap="<<cap;
 DWORD observedError=(kind==3&&(ec&0xffff0000u)==0x10000u)?(ec&0xffffu):0;
 add(id,good?"PASS":"FAIL",d.str(),observedError);
 if(isMemory){
  MemProbe m{};DWORD ready=0,n=0;
  bool got=completed&&memRead.ok()&&PeekNamedPipe(memRead.h,nullptr,0,nullptr,&ready,nullptr)&&ready>=sizeof(m)&&ReadFile(memRead.h,&m,sizeof(m),&n,nullptr)&&n==sizeof(m);
  bool deny=(m.error==ERROR_NOT_ENOUGH_MEMORY||m.error==ERROR_COMMITMENT_LIMIT||m.error==ERROR_NOT_ENOUGH_QUOTA);
  bool hold=got&&m.measureOk&&limits&&zero&&m.maxPrivate<=pl&&m.maxPrivate<=jl;
  bool diagnostic=hold&&(kind==1?m.successful==20&&m.error==0:(m.successful>0&&m.successful<20&&deny&&m.afterReject==m.beforeReject&&ec==100u+m.successful));
  std::ostringstream detail;detail<<"telemetry="<<got<<"; successes="<<m.successful<<"; privateCommitMax="<<m.maxPrivate<<"; beforeDenied="<<m.beforeReject<<"; afterDenied="<<m.afterReject<<"; kernelPeakPreserved="<<end.PeakJobMemoryUsed<<"; kernelPeakOverLimit="<<(end.PeakJobMemoryUsed>jl);
  add(std::string(id)+"_LIVE_ALLOCATION",diagnostic?"PASS":"FAIL",detail.str(),m.error);
 }

}
void concurrentMemory(){
 constexpr SIZE_T processCap=128*MiB,jobCap=96*MiB;
 DWORD error=0;
 auto job=jobObject(processCap,jobCap,2,error);
 H port(CreateIoCompletionPort(INVALID_HANDLE_VALUE,nullptr,0,1));
 SECURITY_ATTRIBUTES sa{sizeof(sa),nullptr,TRUE};
 H start(CreateEventW(&sa,TRUE,FALSE,nullptr)),release(CreateEventW(&sa,TRUE,FALSE,nullptr));
 JOBOBJECT_ASSOCIATE_COMPLETION_PORT assoc{reinterpret_cast<void*>(1),port.h};
 if(!job.ok()||!port.ok()||!start.ok()||!release.ok()||
    !SetInformationJobObject(job.h,JobObjectAssociateCompletionPortInformation,&assoc,sizeof(assoc))){
  add("S01_CONCURRENT_JOB","BLOCKED","job, completion port or event creation failed",error?error:GetLastError());return;
 }
 Child children[2];H rd[2],wr[2];MemProbe probes[2]{};
 JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits{};
 for(unsigned i=0;i<2;++i){
  if(!createMemoryJobChild(job.h,children[i],rd[i],wr[i],error,start.h,release.h)||
     !inJob(children[i].process.h,job.h)||!queryLimits(job.h,processCap,jobCap,2,limits)){
   add("S01_CONCURRENT_JOB","BLOCKED","suspended child setup did not verify",error);return;
  }
  wr[i].reset();
 }
 if(!resume(children[0])||!resume(children[1])||!SetEvent(start.h)){
  add("S01_CONCURRENT_JOB","FAIL","controlled simultaneous start failed",GetLastError());return;
 }
 bool sampled=true;
 uint64_t sum=0;
 for(unsigned i=0;i<2;++i){
  DWORD available=0,read=0;
  for(unsigned attempt=0;attempt<200;++attempt){
   if(!PeekNamedPipe(rd[i].h,nullptr,0,nullptr,&available,nullptr)||available>=sizeof(MemProbe))break;
   Sleep(10);
  }
  uint64_t current=0;
  bool got=available>=sizeof(MemProbe)&&ReadFile(rd[i].h,&probes[i],sizeof(MemProbe),&read,nullptr)&&read==sizeof(MemProbe);
  bool live=samplePrivate(current,children[i].process.h);
  sampled=sampled&&got&&live;
  sum+=current;
  const auto& entry=probes[i];
  std::ostringstream observation;
  observation<<"successes="<<entry.successful<<"; beforeDenied="<<entry.beforeReject<<"; afterDenied="<<entry.afterReject<<"; sampledPrivate="<<current;
  bool denied=entry.error==ERROR_NOT_ENOUGH_MEMORY||entry.error==ERROR_COMMITMENT_LIMIT||entry.error==ERROR_NOT_ENOUGH_QUOTA;
  bool within=got&&live&&entry.measureOk&&entry.successful>0&&entry.successful<20&&denied&&entry.beforeReject==entry.afterReject;
  add("S01_CONCURRENT_ALLOCATION_"+std::to_string(i),within?"PASS":"FAIL",observation.str(),entry.error);
 }
 SetEvent(release.h);
 bool completed[2]{};
 for(unsigned i=0;i<2;++i)done(children[i],5000,completed[i]);
 bool zero=waitZero(job.h),readback=queryLimits(job.h,processCap,jobCap,2,limits);
 bool emptyNotice=false;unsigned memoryNotices=0;
 for(unsigned i=0;i<32;++i){
  DWORD message=0;ULONG_PTR key=0;LPOVERLAPPED value=nullptr;
  if(!GetQueuedCompletionStatus(port.h,&message,&key,&value,50))break;
  if(key!=1)continue;
  if(message==JOB_OBJECT_MSG_ACTIVE_PROCESS_ZERO)emptyNotice=true;
  if(message==JOB_OBJECT_MSG_JOB_MEMORY_LIMIT||message==JOB_OBJECT_MSG_PROCESS_MEMORY_LIMIT)++memoryNotices;
 }
 std::ostringstream detail;
 detail<<"livePrivateSum="<<sum<<"; kernelPeakJob="<<limits.PeakJobMemoryUsed<<"; jobCap="<<jobCap
       <<"; activeZero="<<zero<<"; emptyNotice="<<emptyNotice<<"; memoryNotices="<<memoryNotices;
 bool pass=sampled&&completed[0]&&completed[1]&&zero&&readback&&sum<=jobCap&&limits.PeakJobMemoryUsed<=jobCap;
 add("S01_CONCURRENT_JOB",pass?"PASS":"FAIL",detail.str());
}
void killClose(){
 DWORD err=0;auto j=jobObject(96*MiB,128*MiB,1,err);if(!j.ok()){add("S02_JOB_CLOSE","BLOCKED","job creation failed",err);return;}
 Child c;JOBOBJECT_EXTENDED_LIMIT_INFORMATION l{};
 if(!createJobChild(j.h,L"--child-hold",c,err)||!inJob(c.process.h,j.h)||!queryLimits(j.h,96*MiB,128*MiB,1,l)||!resume(c)){terminate(c);add("S02_JOB_CLOSE","BLOCKED","creation/membership failed",err);return;}
 Sleep(100);bool alive=WaitForSingleObject(c.process.h,0)==WAIT_TIMEOUT;j.reset();
 bool stopped=WaitForSingleObject(c.process.h,5000)==WAIT_OBJECT_0;if(!stopped)terminate(c);
 add("S02_JOB_CLOSE",alive&&stopped?"PASS":"FAIL","live suspended-verified child -> last job handle close -> stable process handle signaled");
}
int memoryChild(HANDLE report,HANDLE start=nullptr,HANDLE release=nullptr){
 if(start&&WaitForSingleObject(start,6000)!=WAIT_OBJECT_0)return 997;
 std::vector<void*> blocks;MemProbe m{};uint64_t current=0;
 blocks.reserve(20);m.measureOk=samplePrivate(current)?1:0;m.maxPrivate=current;
 int code=200;
 for(int i=0;i<20;i++){
  uint64_t before=0;if(!samplePrivate(before))m.measureOk=0;
  void* v=VirtualAlloc(nullptr,8*MiB,MEM_RESERVE|MEM_COMMIT,PAGE_READWRITE);
  if(!v){
   m.error=GetLastError();m.beforeReject=before;if(!samplePrivate(m.afterReject))m.measureOk=0;
   code=(m.error==ERROR_NOT_ENOUGH_MEMORY||m.error==ERROR_COMMITMENT_LIMIT||m.error==ERROR_NOT_ENOUGH_QUOTA)?100+i:999;break;
  }
  blocks.push_back(v);m.successful++;if(!samplePrivate(current))m.measureOk=0;m.maxPrivate=std::max(m.maxPrivate,current);
 }
 DWORD n=0;if(!WriteFile(report,&m,sizeof(m),&n,nullptr)||n!=sizeof(m))code=998;
 if(release&&WaitForSingleObject(release,9000)!=WAIT_OBJECT_0)code=997;
 for(auto v:blocks)VirtualFree(v,0,MEM_RELEASE);return code;
}
int activeChild(){
 STARTUPINFOW si{};si.cb=sizeof(si);PROCESS_INFORMATION pi{};auto exe=self(),cmd=q(exe)+L" --child-normal";
 if(CreateProcessW(exe.c_str(),cmd.data(),nullptr,nullptr,FALSE,CREATE_NO_WINDOW,nullptr,nullptr,&si,&pi)){
  H p(pi.hProcess),t(pi.hThread);if(WaitForSingleObject(p.h,2000)!=WAIT_OBJECT_0){TerminateProcess(p.h,99);WaitForSingleObject(p.h,2000);}return 1;
 }
 // Report actual create-process error in exit status. Only policy/quota errors can satisfy cap test.
 DWORD e=GetLastError();return int(0x10000u|(e&0xffffu));
}
int controllerChild(HANDLE channel,HANDLE parent){
 DWORD err=0;auto j=jobObject(96*MiB,128*MiB,1,err);if(!j.ok())return 11;Child c;JOBOBJECT_EXTENDED_LIMIT_INFORMATION l{};
 if(!createJobChild(j.h,L"--child-hold",c,err)||!inJob(c.process.h,j.h)||!queryLimits(j.h,96*MiB,128*MiB,1,l)||!resume(c)){terminate(c);return 12;}
 HANDLE duplicated=nullptr;
 if(!DuplicateHandle(GetCurrentProcess(),c.process.h,parent,&duplicated,SYNCHRONIZE|PROCESS_QUERY_LIMITED_INFORMATION|PROCESS_TERMINATE,FALSE,0))return 13;
 uint64_t value=reinterpret_cast<uintptr_t>(duplicated);DWORD n=0;if(!WriteFile(channel,&value,sizeof(value),&n,nullptr)||n!=sizeof(value))return 14;
 Sleep(20000);return 15; // if watchdog misses, close of job still kills child on normal unwind
}
void killController(){
 SECURITY_ATTRIBUTES s{sizeof(s),nullptr,TRUE};HANDLE r=nullptr,w=nullptr;
 if(!CreatePipe(&r,&w,&s,64)){add("S02_OWNER_FORCED_EXIT","BLOCKED","pipe creation failed",GetLastError());return;}
 H rd(r),wr(w);if(!SetHandleInformation(rd.h,HANDLE_FLAG_INHERIT,0)){add("S02_OWNER_FORCED_EXIT","BLOCKED","pipe inheritance restriction failed",GetLastError());return;}
 HANDLE pp=nullptr;if(!DuplicateHandle(GetCurrentProcess(),GetCurrentProcess(),GetCurrentProcess(),&pp,PROCESS_DUP_HANDLE,TRUE,0)){add("S02_OWNER_FORCED_EXIT","BLOCKED","owner handle duplication failed",GetLastError());return;}
 H inheritableParent(pp);HANDLE list[]={wr.h,inheritableParent.h};Attr a(1);DWORD err=0;Child ctrl;
 auto args=L"--child-controller "+std::to_wstring(reinterpret_cast<uintptr_t>(wr.h))+L" "+std::to_wstring(reinterpret_cast<uintptr_t>(inheritableParent.h));
 if(!a.set(PROC_THREAD_ATTRIBUTE_HANDLE_LIST,list,sizeof(list))||!launch(self(),args,a,ctrl,err,L"",true)||!resume(ctrl)){terminate(ctrl);add("S02_OWNER_FORCED_EXIT","BLOCKED","controller launch failed",err);return;}
 wr.reset();inheritableParent.reset();
 DWORD available=0;bool ready=false;
 for(int i=0;i<60;i++){if(!PeekNamedPipe(rd.h,nullptr,0,nullptr,&available,nullptr))break;if(available>=sizeof(uint64_t)){ready=true;break;}if(WaitForSingleObject(ctrl.process.h,0)==WAIT_OBJECT_0)break;Sleep(50);}
 uint64_t value=0;DWORD n=0;if(!ready||!ReadFile(rd.h,&value,sizeof(value),&n,nullptr)||n!=sizeof(value)){terminate(ctrl);add("S02_OWNER_FORCED_EXIT","BLOCKED","controller did not deliver stable child handle; no cleanup assertion");return;}
 H held(reinterpret_cast<HANDLE>((uintptr_t)value));
 bool alive=held.ok()&&WaitForSingleObject(held.h,0)==WAIT_TIMEOUT;
 bool killed=TerminateProcess(ctrl.process.h,99)!=FALSE&&WaitForSingleObject(ctrl.process.h,5000)==WAIT_OBJECT_0;
 bool reaped=held.ok()&&WaitForSingleObject(held.h,5000)==WAIT_OBJECT_0;
 if(held.ok()&&!reaped){TerminateProcess(held.h,99);WaitForSingleObject(held.h,3000);}
 add("S02_OWNER_FORCED_EXIT",alive&&killed&&reaped?"PASS":"FAIL","only owned controller terminated; its job child was tracked by duplicated stable process handle");
}

// Handle-relative NTFS fixture tests. POC refuses unexpected names/tags; no arbitrary document path inputs.
using NtOpenFn=NTSTATUS(NTAPI*)(PHANDLE,ACCESS_MASK,POBJECT_ATTRIBUTES,PIO_STATUS_BLOCK,PLARGE_INTEGER,ULONG,ULONG,ULONG,ULONG,PVOID,ULONG);
H relOpen(HANDLE parent,const std::wstring& leaf,bool create,DWORD& err,ACCESS_MASK access=GENERIC_READ|SYNCHRONIZE){
 if(!component(leaf)||leaf.size()>128){err=ERROR_INVALID_NAME;return H();}
 auto fn=reinterpret_cast<NtOpenFn>(GetProcAddress(GetModuleHandleW(L"ntdll.dll"),"NtCreateFile"));
 if(!fn){err=ERROR_PROC_NOT_FOUND;return H();}UNICODE_STRING name{};name.Buffer=const_cast<wchar_t*>(leaf.c_str());name.Length=(USHORT)(leaf.size()*2);name.MaximumLength=name.Length;
 OBJECT_ATTRIBUTES o{};o.Length=sizeof(o);o.RootDirectory=parent;o.ObjectName=&name;o.Attributes=0x40; // OBJ_CASE_INSENSITIVE
 IO_STATUS_BLOCK i{};HANDLE raw=nullptr;
 // FILE_OPEN_REPARSE_POINT; FILE_SYNCHRONOUS_IO_NONALERT; FILE_NON_DIRECTORY_FILE.
 constexpr ULONG opts=0x00200000|0x20|0x40;
 // FILE_OPEN=1; FILE_CREATE=2; no replace/open-if. Deny delete/write sharing.
 NTSTATUS st=fn(&raw,access,&o,&i,nullptr,FILE_ATTRIBUTE_NORMAL,FILE_SHARE_READ,create?2:1,opts,nullptr,0);
 if(st<0){err=(DWORD)st;return H();}return H(raw);
}
bool writeAll(HANDLE h,const std::string& bytes){
 DWORD n=0;return WriteFile(h,bytes.data(),(DWORD)bytes.size(),&n,nullptr)&&n==bytes.size()&&FlushFileBuffers(h);
}
using NtSetFn=NTSTATUS(NTAPI*)(HANDLE,PIO_STATUS_BLOCK,PVOID,ULONG,ULONG);
DWORD renameNoReplace(HANDLE source,HANDLE parent,const std::wstring& name){
 if(!component(name))return 0xc000000du;
 auto fn=reinterpret_cast<NtSetFn>(GetProcAddress(GetModuleHandleW(L"ntdll.dll"),"NtSetInformationFile"));
 if(!fn)return 0xc000007au;
 const size_t sz=sizeof(FILE_RENAME_INFO)+(name.size()+1)*sizeof(wchar_t);
 std::vector<BYTE>b(sz);auto p=reinterpret_cast<FILE_RENAME_INFO*>(b.data());p->ReplaceIfExists=FALSE;p->RootDirectory=parent;p->FileNameLength=(DWORD)(name.size()*sizeof(wchar_t));memcpy(p->FileName,name.c_str(),(name.size()+1)*sizeof(wchar_t));
 // FileRenameInformation (10), direct NTSTATUS; still identical pinned parent, replace = FALSE.
 IO_STATUS_BLOCK io{};return (DWORD)fn(source,&io,p,(ULONG)sz,10);
}
bool makeJunction(const std::wstring& path,const std::wstring& target){
 // Mount-point reparse fixture; both endpoints created solely under synthetic root.
 if(!CreateDirectoryW(path.c_str(),nullptr))return false;
 H d(CreateFileW(path.c_str(),GENERIC_WRITE,0,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_BACKUP_SEMANTICS,nullptr));if(!d.ok())return false;
 std::wstring subst=L"\\??\\"+target,print=target;
 // REPARSE_DATA_BUFFER mount-point header: tag,len,reserved, substitute offset/len, print offset/len.
 std::vector<BYTE> b(16+(subst.size()+print.size()+2)*sizeof(wchar_t));DWORD tag=IO_REPARSE_TAG_MOUNT_POINT;USHORT dataLen=(USHORT)(b.size()-8);
 USHORT so=0,sl=(USHORT)(subst.size()*2),po=(USHORT)((subst.size()+1)*2),pl=(USHORT)(print.size()*2);
 memcpy(b.data(),&tag,4);memcpy(b.data()+4,&dataLen,2);memcpy(b.data()+8,&so,2);memcpy(b.data()+10,&sl,2);memcpy(b.data()+12,&po,2);memcpy(b.data()+14,&pl,2);
 memcpy(b.data()+16,subst.c_str(),(subst.size()+1)*2);memcpy(b.data()+16+po,print.c_str(),(print.size()+1)*2);
 DWORD n=0;return DeviceIoControl(d.h,FSCTL_SET_REPARSE_POINT,b.data(),(DWORD)b.size(),nullptr,0,&n,nullptr)!=FALSE;
}
bool singleLinkFile(HANDLE file){
 FILE_STANDARD_INFO standard{};
 return tagOk(file,false)&&GetFileInformationByHandleEx(file,FileStandardInfo,&standard,sizeof(standard))&&
        !standard.Directory&&standard.NumberOfLinks==1;
}
void hardLinkTest(HANDLE parent,const std::wstring& inputRoot,const std::wstring& outsideRoot){
 const auto target=join(outsideRoot,L"outside.txt");
 if(!CreateHardLinkW(join(inputRoot,L"cross-boundary.txt").c_str(),target.c_str(),nullptr)){
  add("S03_HARD_LINK","BLOCKED","cannot create synthetic cross-directory hard link",GetLastError());return;
 }
 H original(CreateFileW(target.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
 DWORD error=0;
 H alias=relOpen(parent,L"cross-boundary.txt",false,error);
 H regular=relOpen(parent,L"source.txt",false,error);
 FILE_ID_INFO a{},b{};
 bool sameObject=original.ok()&&alias.ok()&&identity(original.h,a)&&identity(alias.h,b)&&same(a,b);
 bool rejected=alias.ok()&&!singleLinkFile(alias.h);
 bool control=regular.ok()&&singleLinkFile(regular.h);
 std::string contents;
 bool unchanged=original.ok()&&readBytes(original.h,contents)&&contents=="not reachable";
 add("S03_HARD_LINK",sameObject&&rejected&&control&&unchanged?"PASS":"FAIL",
     "alias shares outside fixture identity; rejected before alias read; single-link control admitted; outside bytes unchanged");
}
void handleTests(const std::wstring& root,const std::wstring& user){
 const auto d=join(root,L"files"),o=join(root,L"outside-fixture"),j=join(d,L"junction"),moved=join(root,L"renamed-fixture");
 const std::string original="DESK22 synthetic only\n",existing="do not replace";
 if(!makeDir(d,acl(user))||!makeDir(o,acl(user))||!createBytes(join(d,L"source.txt"),original,acl(user))||!createBytes(join(d,L"existing.hwpx"),existing,acl(user))||!createBytes(join(o,L"outside.txt"),"not reachable",acl(user))){
  add("S03_HANDLE_FIXTURE","BLOCKED","fixture creation failed",GetLastError());return;
 }
 H parent(CreateFileW(d.c_str(),FILE_LIST_DIRECTORY|FILE_ADD_FILE|FILE_TRAVERSE|FILE_READ_ATTRIBUTES|SYNCHRONIZE,FILE_SHARE_READ|FILE_SHARE_WRITE,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_BACKUP_SEMANTICS,nullptr));
 FILE_ID_INFO pid{},sid0{},sid1{};DWORD e=0;std::string bytes;
 if(!parent.ok()||!tagOk(parent.h,true)||!identity(parent.h,pid)){add("S03_HANDLE_FIXTURE","BLOCKED","expected directory handle unavailable",GetLastError());return;}
 hardLinkTest(parent.h,d,o);
 H src=relOpen(parent.h,L"source.txt",false,e);bool read=src.ok()&&singleLinkFile(src.h)&&identity(src.h,sid0)&&sid0.VolumeSerialNumber==pid.VolumeSerialNumber&&readBytes(src.h,bytes)&&sha256(bytes)==sha256(original)&&!sha256(bytes).empty();
 H fresh=relOpen(parent.h,L"snapshot.tmp",true,e,GENERIC_READ|GENERIC_WRITE|DELETE|SYNCHRONIZE);
 bool snapshot=read&&fresh.ok()&&tagOk(fresh.h,false)&&writeAll(fresh.h,bytes);
 std::string copied;bool sameHash=snapshot&&readBytes(fresh.h,copied)&&sha256(copied)==sha256(original);
 add("S03_HANDLE_SNAPSHOT",sameHash?"PASS":"FAIL","same handle read/copy SHA-256; no original write capability",e);
 // Keep pinned parent; controlled same-root rename attempt must be refused.
 BOOL renamed=MoveFileExW(d.c_str(),moved.c_str(),0);DWORD renameErr=renamed?0:GetLastError();
 if(renamed){ // cannot treat continued path containment as proved; restore only our synthetic directory
  BOOL restored=MoveFileExW(moved.c_str(),d.c_str(),0);add("S03_PARENT_RENAME","FAIL",restored?"unexpected rename succeeded then restored":"unexpected rename; cleanup will retain fixture for review",renameErr);
 }else add("S03_PARENT_RENAME",renameErr==ERROR_SHARING_VIOLATION||renameErr==ERROR_ACCESS_DENIED?"PASS":"FAIL","pinned parent rename denial",renameErr);
 BOOL leafMoved=MoveFileExW(join(d,L"source.txt").c_str(),join(d,L"source-moved.txt").c_str(),0);
 DWORD leafErr=leafMoved?0:GetLastError();if(leafMoved)MoveFileExW(join(d,L"source-moved.txt").c_str(),join(d,L"source.txt").c_str(),0);
 std::string now;bool unchanged=src.ok()&&identity(src.h,sid1)&&same(sid0,sid1)&&readBytes(src.h,now)&&sha256(now)==sha256(original);
 add("S03_LEAF_RENAME",!leafMoved&&unchanged&&(leafErr==ERROR_ACCESS_DENIED||leafErr==ERROR_SHARING_VIOLATION)?"PASS":"FAIL","source path rename attempt blocked and existing held-handle bytes unchanged",leafErr);
 H occupied=relOpen(parent.h,L"existing.hwpx",true,e,GENERIC_WRITE|DELETE|SYNCHRONIZE);
 bool noCreate=!occupied.ok()&&e==0xc0000035u; // STATUS_OBJECT_NAME_COLLISION
 bool noReplace=false,newName=false;DWORD re=0xffffffffu,newStatus=0xffffffffu;
 FILE_ID_INFO outId{},reopenedId{};bool outIdentity=fresh.ok()&&identity(fresh.h,outId);
 if(fresh.ok()){
  re=renameNoReplace(fresh.h,parent.h,L"existing.hwpx");
  noReplace=re==0xc0000035u;
  if(noReplace){newStatus=renameNoReplace(fresh.h,parent.h,L"new-output.hwpx");newName=(int32_t)newStatus>=0;}
 }
 fresh.reset();H published=relOpen(parent.h,L"new-output.hwpx",false,e);std::string publishedBytes;
 bool publication=published.ok()&&outIdentity&&identity(published.h,reopenedId)&&same(outId,reopenedId)&&readBytes(published.h,publishedBytes)&&sha256(publishedBytes)==sha256(original);
 H exist=relOpen(parent.h,L"existing.hwpx",false,e);std::string ebytes;
 bool oldOk=exist.ok()&&readBytes(exist.h,ebytes)&&ebytes==existing;
 std::ostringstream renameDetail;renameDetail<<"FILE_CREATE collision="<<noCreate<<"; renameCollisionNtStatus="<<re<<"; renameNewNtStatus="<<newStatus<<"; outputIdentityAndHash="<<publication<<"; existingBytes="<<oldOk<<"; originalBytes="<<unchanged;
 add("S03_NO_CLOBBER",noCreate&&noReplace&&newName&&publication&&oldOk&&unchanged?"PASS":"FAIL",renameDetail.str(),re);
 if(makeJunction(j,o)){
  H reparse=openDir(j);FILE_ATTRIBUTE_TAG_INFO t{};bool got=reparse.ok()&&GetFileInformationByHandleEx(reparse.h,FileAttributeTagInfo,&t,sizeof(t));
  add("S03_REPARSE_JUNCTION",got&&(t.FileAttributes&FILE_ATTRIBUTE_REPARSE_POINT)&&!tagOk(reparse.h,true)?"PASS":"FAIL","actual NTFS mount-point tag detected from open no-follow handle");
 }else add("S03_REPARSE_JUNCTION","BLOCKED","fixture setup unavailable; no Developer Mode or privilege change attempted",GetLastError());
 add("S03_REPARSE_OTHER","NOT_RUN","unknown/custom/cloud tags and real concurrent namespace attack corpus need approved Windows fixtures");
}

// No external network. Synthetic local IPv4/IPv6 loopback listener and positive controls only.
struct Sock {SOCKET s=INVALID_SOCKET;~Sock(){if(s!=INVALID_SOCKET)closesocket(s);}};
struct Listener {Sock s;unsigned short port=0;bool control=false;};
int connectLocal(bool v6,unsigned short port,int& error){
 Sock s;s.s=socket(v6?AF_INET6:AF_INET,SOCK_STREAM,IPPROTO_TCP);if(s.s==INVALID_SOCKET){error=WSAGetLastError();return 0;}
 u_long nonblock=1;if(ioctlsocket(s.s,FIONBIO,&nonblock)){error=WSAGetLastError();return 0;}
 int r=SOCKET_ERROR;
 if(v6){sockaddr_in6 a{};a.sin6_family=AF_INET6;a.sin6_addr=in6addr_loopback;a.sin6_port=htons(port);r=connect(s.s,reinterpret_cast<sockaddr*>(&a),sizeof(a));}
 else{sockaddr_in a{};a.sin_family=AF_INET;a.sin_addr.s_addr=htonl(INADDR_LOOPBACK);a.sin_port=htons(port);r=connect(s.s,reinterpret_cast<sockaddr*>(&a),sizeof(a));}
 if(r==0){error=0;return 1;}error=WSAGetLastError();if(error!=WSAEWOULDBLOCK&&error!=WSAEINPROGRESS)return 0;
 fd_set w,x;FD_ZERO(&w);FD_ZERO(&x);FD_SET(s.s,&w);FD_SET(s.s,&x);timeval tv{1,0};r=select(0,nullptr,&w,&x,&tv);
 if(r<=0){error=r==0?WSAETIMEDOUT:WSAGetLastError();return 0;}int len=sizeof(error);if(getsockopt(s.s,SOL_SOCKET,SO_ERROR,reinterpret_cast<char*>(&error),&len)){error=WSAGetLastError();return 0;}return error==0?1:0;
}
bool setupListener(bool v6,Listener& l){
 l.s.s=socket(v6?AF_INET6:AF_INET,SOCK_STREAM,IPPROTO_TCP);if(l.s.s==INVALID_SOCKET)return false;
 if(v6){sockaddr_in6 a{};a.sin6_family=AF_INET6;a.sin6_addr=in6addr_loopback;a.sin6_port=0;
 if(bind(l.s.s,reinterpret_cast<sockaddr*>(&a),sizeof(a))!=0)return false;int n=sizeof(a);if(getsockname(l.s.s,reinterpret_cast<sockaddr*>(&a),&n))return false;l.port=ntohs(a.sin6_port);}
 else{sockaddr_in a{};a.sin_family=AF_INET;a.sin_addr.s_addr=htonl(INADDR_LOOPBACK);a.sin_port=0;
 if(bind(l.s.s,reinterpret_cast<sockaddr*>(&a),sizeof(a))!=0)return false;int n=sizeof(a);if(getsockname(l.s.s,reinterpret_cast<sockaddr*>(&a),&n))return false;l.port=ntohs(a.sin_port);}
 if(!l.port||listen(l.s.s,4))return false;
 int e=0;l.control=connectLocal(v6,l.port,e)==1;if(!l.control)return false;
 // Drain positive-control connection so any later observed connection is attributable to test child.
 Sock a;a.s=accept(l.s.s,nullptr,nullptr);return a.s!=INVALID_SOCKET;
}
bool noPendingConnection(Listener& l){fd_set f;FD_ZERO(&f);FD_SET(l.s.s,&f);timeval t{0,100000};return select(0,&f,nullptr,nullptr,&t)==0;}
bool sandboxToken(HANDLE process,PSID expected,const std::string& label,DWORD& error){
 HANDLE raw=nullptr;
 if(!OpenProcessToken(process,TOKEN_QUERY,&raw)){
  error=GetLastError();add(label+"_TOKEN_OPEN","FAIL","OpenProcessToken TOKEN_QUERY",error);return false;
 }
 H token(raw);
 bool verified=true;
 auto record=[&](const char* name,bool valid,DWORD queryError,const std::string& detail){
  add(label+"_"+name,valid?"PASS":"FAIL",detail,queryError);
  if(!valid){verified=false;if(!error)error=queryError;}
 };
 auto query=[&](TOKEN_INFORMATION_CLASS cls,std::vector<BYTE>& bytes){
  DWORD size=0,used=0;
  if(GetTokenInformation(token.h,cls,nullptr,0,&size))return DWORD(ERROR_INVALID_DATA);
  DWORD e=GetLastError();
  if(e!=ERROR_INSUFFICIENT_BUFFER)return e;
  if(!size||size>65536)return DWORD(ERROR_INVALID_DATA);
  bytes.resize(size);
  if(!GetTokenInformation(token.h,cls,bytes.data(),size,&used))return GetLastError();
  if(used>size)return DWORD(ERROR_INVALID_DATA);
  bytes.resize(used);
  return DWORD(ERROR_SUCCESS);
 };
 auto flag=[&](const char* name,TOKEN_INFORMATION_CLASS cls){
  DWORD value=0,used=0;
  BOOL ok=GetTokenInformation(token.h,cls,&value,sizeof(value),&used);
  DWORD e=ok?ERROR_SUCCESS:GetLastError();
  record(name,ok&&used==sizeof(value)&&value==1,e,"value="+std::to_string(value)+"; bytes="+std::to_string(used));
 };
 flag("S04_TOKEN_APPCONTAINER",TokenIsAppContainer);

 std::vector<BYTE> bytes;
 DWORD e=query(TokenCapabilities,bytes);
 bool hasGroups=!e&&bytes.size()>=sizeof(DWORD);
 DWORD groups=hasGroups?reinterpret_cast<const TOKEN_GROUPS*>(bytes.data())->GroupCount:0;
 record("S04_TOKEN_CAPABILITIES",hasGroups&&groups==0,e,"groupCount="+std::to_string(groups));
 e=query(TokenAppContainerSid,bytes);
 PSID sid=!e&&bytes.size()>=sizeof(TOKEN_APPCONTAINER_INFORMATION)?
  reinterpret_cast<const TOKEN_APPCONTAINER_INFORMATION*>(bytes.data())->TokenAppContainer:nullptr;
 bool matched=sid&&IsValidSid(sid)&&EqualSid(sid,expected);
 record("S04_TOKEN_PACKAGE_SID",matched,e,matched?"expected package SID matched":"package SID verification failed");
 e=query(TokenIntegrityLevel,bytes);
 sid=!e&&bytes.size()>=sizeof(TOKEN_MANDATORY_LABEL)?
  reinterpret_cast<const TOKEN_MANDATORY_LABEL*>(bytes.data())->Label.Sid:nullptr;
 UCHAR count=sid&&IsValidSid(sid)?*GetSidSubAuthorityCount(sid):0;
 DWORD rid=count?*GetSidSubAuthority(sid,count-1):MAXDWORD;
 record("S04_TOKEN_INTEGRITY",count&&rid<=SECURITY_MANDATORY_LOW_RID,e,"integrity RID="+std::to_string(rid));
 return verified;
}
struct AccessResult {bool queried=false;bool granted=false;DWORD error=0;};
AccessResult descriptorAccess(HANDLE token,const std::wstring& sid){
 const auto text=L"O:SYG:SYD:(A;;0x1;;;WD)(A;;0x1;;;"+sid+L")";
 PSECURITY_DESCRIPTOR sd=nullptr;
 if(!ConvertStringSecurityDescriptorToSecurityDescriptorW(text.c_str(),SDDL_REVISION_1,&sd,nullptr))
  return {false,false,GetLastError()};
 GENERIC_MAPPING mapping{1,2,4,7};
 PRIVILEGE_SET privileges{};DWORD size=sizeof(privileges),granted=0;BOOL status=FALSE;
 BOOL ok=AccessCheck(sd,token,1,&mapping,&privileges,&size,&granted,&status);
 DWORD error=ok?ERROR_SUCCESS:GetLastError();
 LocalFree(sd);
 return {ok!=FALSE,status!=FALSE&&(granted&1)!=0,error};
}
bool accessContrast(HANDLE process,const std::wstring& packageSid,bool expectAAP,const std::string& label){
 HANDLE raw=nullptr,duplicate=nullptr;
 if(!OpenProcessToken(process,TOKEN_QUERY|TOKEN_DUPLICATE,&raw)){
  add(label+"_ACCESS_TOKEN","FAIL","OpenProcessToken",GetLastError());return false;
 }
 H primary(raw);
 if(!DuplicateToken(primary.h,SecurityIdentification,&duplicate)){
  add(label+"_ACCESS_TOKEN","FAIL","DuplicateToken",GetLastError());return false;
 }
 H token(duplicate);
 const auto aap=descriptorAccess(token.h,L"S-1-15-2-1");
 const auto package=descriptorAccess(token.h,packageSid);
 auto report=[&](const char* id,const AccessResult& result,bool expected){
  bool pass=result.queried&&result.granted==expected;
  add(label+id,pass?"PASS":"FAIL","queried="+std::to_string(result.queried)+
      "; granted="+std::to_string(result.granted)+"; expected="+std::to_string(expected),result.error);
  return pass;
 };
 const bool a=report("_AAP_ACCESS",aap,expectAAP);
 const bool b=report("_PACKAGE_ACCESS",package,true);
 return a&&b;
}
int sandboxChild(const std::wstring& root,unsigned short p4,unsigned short p6){
 // Root must be a parent-created POC fixture, not an arbitrary source path.
 if(root.find(L"desk22-poc-")==std::wstring::npos||!p4||!p6)return 0x8000;
 DWORD er=0;unsigned bits=0;
 const auto scratch=join(root,L"scratch"),bin=join(root,L"bin"),secret=join(root,L"private.txt");
 H in(CreateFileW(join(bin,L"fixture.txt").c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,nullptr));
 std::string text;if(in.ok()&&readBytes(in.h,text)&&text=="SYNTHETIC INPUT")bits|=1;
 H out(CreateFileW(join(scratch,L"result.txt").c_str(),GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr));
 if(out.ok()&&writeAll(out.h,"SYNTHETIC OUTPUT"))bits|=2;
 H r(CreateFileW(secret.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,nullptr));er=r.ok()?0:GetLastError();if(!r.ok()&&er==ERROR_ACCESS_DENIED)bits|=4;
 H w(CreateFileW(secret.c_str(),GENERIC_WRITE,0,nullptr,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,nullptr));er=w.ok()?0:GetLastError();if(!w.ok()&&er==ERROR_ACCESS_DENIED)bits|=8;
 H other(CreateFileW(join(join(root,L"other-work"),L"fixture.txt").c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,nullptr));
 if(!other.ok()&&GetLastError()==ERROR_ACCESS_DENIED)bits|=1024;
 H marker(CreateFileW(join(scratch,L"files-reached.txt").c_str(),GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr));
 if(marker.ok())writeAll(marker.h,std::to_string(bits));
 marker.reset();
 const int spawn=activeChild();
 if(spawn==int(0x10000u|ERROR_ACCESS_DENIED)||spawn==int(0x10000u|ERROR_NOT_ENOUGH_QUOTA))bits|=2048;
 WSADATA wd{};if(WSAStartup(MAKEWORD(2,2),&wd)==0){int e4=0,e6=0;int a=connectLocal(false,p4,e4),b=connectLocal(true,p6,e6);
 if(!a&&e4==WSAEACCES)bits|=16;if(!b&&e6==WSAEACCES)bits|=32;if(a)bits|=64;if(b)bits|=128;
 if(e4&&e4!=WSAEACCES)bits|=256;if(e6&&e6!=WSAEACCES)bits|=512;WSACleanup();}
 return bits;
}
void sandboxTests(const std::wstring& root,const std::wstring& user,const std::wstring& parent){
 std::wstring mon=L"Bogunon.Desk22.Poc."+guid();PSID pkg=nullptr;
 HRESULT hr=CreateAppContainerProfile(mon.c_str(),L"DESK22 synthetic isolation POC",L"Ephemeral synthetic POC",nullptr,0,&pkg);
 if(FAILED(hr)||!pkg){add("S04_S05_LPAC","BLOCKED","no-capability profile creation failed; no alternate elevated path",DWORD(hr));return;}
 auto p=sidText(pkg);bool setup=false;
 PWSTR local=nullptr;HRESULT profileHr=GetAppContainerFolderPath(p.c_str(),&local);
 std::wstring profile=SUCCEEDED(profileHr)&&local?local:L"";if(local)CoTaskMemFree(local);
 if(profile.empty()){add("S04_S05_LPAC","BLOCKED","GetAppContainerFolderPath failed; no user-profile env inheritance",DWORD(profileHr));FreeSid(pkg);HRESULT del=DeleteAppContainerProfile(mon.c_str());add("S06_PROFILE_CLEANUP",SUCCEEDED(del)?"PASS":"FAIL","delete ephemeral profile",DWORD(del));return;}

 const auto b=join(root,L"bin"),s=join(root,L"scratch");
 // Root ACL is already owned/private. Add package traversal only to this synthetic root (not ancestors).
 Sec newRoot(acl(user,p,false,false));
 DWORD err=0;if(newRoot.ok()){
  BOOL present=FALSE,unused=FALSE;PACL d=nullptr;
  if(GetSecurityDescriptorDacl(newRoot.sd,&present,&d,&unused)&&present){
   err=SetNamedSecurityInfoW(const_cast<wchar_t*>(root.c_str()),SE_FILE_OBJECT,DACL_SECURITY_INFORMATION|PROTECTED_DACL_SECURITY_INFORMATION,nullptr,nullptr,d,nullptr);
   setup=err==ERROR_SUCCESS;
  }
 }
 PSID other=nullptr;
 HRESULT otherHr=DeriveAppContainerSidFromAppContainerName((L"Bogunon.Desk22.Poc.Other."+guid()).c_str(),&other);
 auto otherText=SUCCEEDED(otherHr)&&other?sidText(other):L"";
 if(other)FreeSid(other);
 const auto otherWork=join(root,L"other-work");
 setup=setup&&!otherText.empty()&&otherText!=p&&makeDir(otherWork,acl(user,otherText,false,true))&&
 createBytes(join(otherWork,L"fixture.txt"),"OTHER SYNTHETIC WORK",acl(user,otherText))&&
 makeDir(b,acl(user,p,false,true))&&makeDir(s,acl(user,p,true,true,true))&&
 copyBinary(self(),join(b,L"probe.exe"),acl(user,p,false))&&
 copyBinary(join(parent,L"loader-entry-crt.exe"),join(b,L"loader-entry-crt.exe"),acl(user,p,false))&&
 copyBinary(join(parent,L"loader-entry-nocrt.exe"),join(b,L"loader-entry-nocrt.exe"),acl(user,p,false))&&createBytes(join(b,L"fixture.txt"),"SYNTHETIC INPUT",acl(user,p,false))&&createBytes(join(root,L"private.txt"),"SYNTHETIC SECRET",acl(user));
 if(!setup){add("S04_S05_LPAC","BLOCKED","isolated DACL/MIC fixture preparation failed; no broad grants",err?err:GetLastError());goto cleanup;}
 {
  auto evaluate=[&](bool optOut,const std::string& label,const std::wstring& binary,const std::wstring& args,DWORD sentinel,bool gateResume,bool fileStage,Listener* v4,Listener* v6){
   DWORD error=0;
   auto job=jobObject(128*MiB,160*MiB,1,error);
   SECURITY_CAPABILITIES caps{};caps.AppContainerSid=pkg;
   DWORD policy=PROCESS_CREATION_ALL_APPLICATION_PACKAGES_OPT_OUT;
   DWORD childPolicy=PROCESS_CREATION_CHILD_PROCESS_RESTRICTED;
   HANDLE jobs[]={job.h};
   Attr attr(optOut?4:3);
   Child child;
   std::string stage="job";
   bool launched=job.ok();
   if(launched){stage="job list";launched=attr.set(PROC_THREAD_ATTRIBUTE_JOB_LIST,jobs,sizeof(jobs));}
   if(launched){stage="security capabilities";launched=attr.set(PROC_THREAD_ATTRIBUTE_SECURITY_CAPABILITIES,&caps,sizeof(caps));}
   if(launched&&optOut){stage="LPAC opt-out";launched=attr.set(PROC_THREAD_ATTRIBUTE_ALL_APPLICATION_PACKAGES_POLICY,&policy,sizeof(policy));}
   if(launched){stage="child restrictions";launched=attr.set(PROC_THREAD_ATTRIBUTE_CHILD_PROCESS_POLICY,&childPolicy,sizeof(childPolicy));}
   if(launched){stage="CreateProcessW";launched=launch(join(b,binary),args,attr,child,error,s,false,profile);}
   if(!launched){add(label+"_LAUNCH","BLOCKED","suspended launch failed at "+stage,error?error:GetLastError());return std::pair<bool,bool>{false,false};}
   add(label+"_LAUNCH","PASS","CreateProcessW returned suspended child");
   const bool token=sandboxToken(child.process.h,pkg,label,error);
   JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits{};
   const bool membership=inJob(child.process.h,job.h)&&queryLimits(job.h,128*MiB,160*MiB,1,limits);
   add(label+"_JOB",membership?"PASS":"FAIL","suspended child membership and unchanged limit readback");
   const bool access=accessContrast(child.process.h,p,!optOut,label);
   const bool verified=token&&membership&&access;
   if(!verified||!gateResume){
    terminate(child);
    const bool stopped=WaitForSingleObject(child.process.h,5000)==WAIT_OBJECT_0&&waitZero(job.h);
    add(label+"_TERMINATED",stopped?"PASS":"FAIL","child terminated without resume; preconditions not met");
    add(label+"_ENTRY","NOT_RUN","no resume permitted after missing prerequisite");
    return std::pair<bool,bool>{verified&&stopped,false};
   }
   if(!resume(child)){
    DWORD e=GetLastError();terminate(child);
    add(label+"_ENTRY","FAIL","ResumeThread failed; no fallback",e);
    return std::pair<bool,bool>{verified,false};
   }
   bool completed=false;
   DWORD code=done(child,8000,completed);
   bool zero=waitZero(job.h);
   JOBOBJECT_BASIC_ACCOUNTING_INFORMATION accounting{};
   const bool tracked=QueryInformationJobObject(job.h,JobObjectBasicAccountingInformation,&accounting,sizeof(accounting),nullptr)!=FALSE;
   const bool normal=completed&&zero&&tracked&&accounting.TotalProcesses==1;
   std::ostringstream detail;detail<<"exitDecimal="<<code<<"; exitHex=0x"<<std::hex<<code<<std::dec<<"; completed="<<completed<<"; activeZero="<<zero<<"; totalJobProcesses="<<accounting.TotalProcesses;
   add(label+"_CLEANUP",zero&&tracked&&accounting.TotalProcesses==1?"PASS":"FAIL",detail.str());
   if(!fileStage){
    bool entry=normal&&code==sentinel;
    add(label+"_ENTRY",entry?"PASS":"FAIL",detail.str()+"; exact entrypoint sentinel required",code);
    return std::pair<bool,bool>{verified,entry};
   }
   H marker(CreateFileW(join(s,L"files-reached.txt").c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
   std::string fileBits;
   const bool markerRead=marker.ok()&&tagOk(marker.h,false)&&readBytes(marker.h,fileBits,16)&&!fileBits.empty()&&std::all_of(fileBits.begin(),fileBits.end(),[](char ch){return ch>='0'&&ch<='9';});
   const bool ownResult=normal&&(code&~0xfffu)==0;
   add(label+"_ENTRY",ownResult&&markerRead?"PASS":"FAIL",detail.str()+"; runtime child must emit marker & valid exit",code);
   add("S05_FILE_PHASE_MARKER",markerRead?"PASS":"NOT_RUN",markerRead?"file phase reached; probe bits="+fileBits:"no child file-stage evidence");
   const bool no4=noPendingConnection(*v4),no6=noPendingConnection(*v6);
   add("S04_CHILD_EXIT",!ownResult?"NOT_RUN":(code&2048)?"PASS":"FAIL",detail.str()+"; child restriction denial required");
   add("S04_LOOPBACK_IPV4",!ownResult?"NOT_RUN":(code&16)&&no4?"PASS":"FAIL",detail.str()+"; WSAEACCES and no pending accept required");
   add("S04_LOOPBACK_IPV6",!ownResult?"NOT_RUN":(code&32)&&no6?"PASS":"FAIL",detail.str()+"; WSAEACCES and no pending accept required");
   H out(CreateFileW(join(s,L"result.txt").c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
   std::string bytes;
   const bool output=out.ok()&&tagOk(out.h,false)&&readBytes(out.h,bytes)&&bytes=="SYNTHETIC OUTPUT";
   add("S05_LOCAL_ACL",!ownResult||!markerRead?"NOT_RUN":(code&15)==15&&output?"PASS":"FAIL",detail.str()+"; input read, scratch output, private read/write denial");
   add("S05_OTHER_WORK",!ownResult||!markerRead?"NOT_RUN":(code&1024)?"PASS":"FAIL",detail.str()+"; synthetic other-package read denial");
   return std::pair<bool,bool>{verified,ownResult&&markerRead};
  };
  struct EntryCase {const char* id;const wchar_t* binary;const wchar_t* args;DWORD sentinel;};
  const EntryCase cases[]={{"ORIGINAL",L"probe.exe",L"--loader-entry",0x4d20},{"CRT_MIN",L"loader-entry-crt.exe",L"",0x4d21},{"NOCRT_MIN",L"loader-entry-nocrt.exe",L"",0x4d22}};
  bool originalEntry=false,originalContrast=false;
  bool matrixContrast=true;
  for(auto& x:cases){
   // Standard AppContainer is diagnostic entry-only. Never used as a runtime fallback.
   auto ac=evaluate(false,std::string("AC_")+x.id,x.binary,x.args,x.sentinel,true,false,nullptr,nullptr);
   auto lp=evaluate(true,std::string("LPAC_")+x.id,x.binary,x.args,x.sentinel,ac.first,false,nullptr,nullptr);
   matrixContrast=matrixContrast&&ac.first&&lp.first;
   if(std::string(x.id)=="ORIGINAL"){originalEntry=lp.second;originalContrast=ac.first&&lp.first;}
  }
  add("S04_ACCESS_CONTRAST",matrixContrast?"PASS":"FAIL","pre-resume AAP vs package-SID token access for diagnostic binaries; not child I/O");
  if(originalEntry&&originalContrast){
   WSADATA ws{};
   const int socketError=WSAStartup(MAKEWORD(2,2),&ws);
   if(socketError){add("S04_NETWORK_CONTROL","BLOCKED","parent WSAStartup failed",socketError);}
   else{
    Listener v4,v6;
    const bool ready4=setupListener(false,v4),ready6=setupListener(true,v6);
    add("S04_NETWORK_CONTROL",ready4&&ready6?"PASS":"BLOCKED","local parent IPv4/IPv6 loopback and drain only");
    if(ready4&&ready6){
     const auto args=L"--child-sandbox "+q(root)+L" "+std::to_wstring(v4.port)+L" "+std::to_wstring(v6.port);
     evaluate(true,"LPAC_ACCESS",L"probe.exe",args,0,true,true,&v4,&v6);
    }
    WSACleanup();
   }
  }else add("S04_NETWORK_CONTROL","NOT_RUN","LPAC original entrypoint not proven; no child access stage");
  // Ensure absence is explicit; tiny entry sentinels are not access evidence.
  for(const auto* id:{"S04_CHILD_EXIT","S04_LOOPBACK_IPV4","S04_LOOPBACK_IPV6","S05_FILE_PHASE_MARKER","S05_LOCAL_ACL","S05_OTHER_WORK"}){
   if(std::none_of(results.begin(),results.end(),[&](const Result& r){return r.id==id;}))add(id,"NOT_RUN","original LPAC entry and access-stage preconditions required; no alternative execution");
  }
 }

cleanup:
 FreeSid(pkg);HRESULT del=DeleteAppContainerProfile(mon.c_str());
 add("S06_PROFILE_CLEANUP",SUCCEEDED(del)?"PASS":"FAIL","delete only ephemeral generated profile",DWORD(del));
}
bool removeFileIf(const std::wstring& s){DWORD a=GetFileAttributesW(s.c_str());if(a==INVALID_FILE_ATTRIBUTES)return GetLastError()==ERROR_FILE_NOT_FOUND||GetLastError()==ERROR_PATH_NOT_FOUND;if(a&FILE_ATTRIBUTE_DIRECTORY)return false;return DeleteFileW(s.c_str())!=FALSE;}
bool removeDirIf(const std::wstring& s){DWORD a=GetFileAttributesW(s.c_str());if(a==INVALID_FILE_ATTRIBUTES)return GetLastError()==ERROR_FILE_NOT_FOUND||GetLastError()==ERROR_PATH_NOT_FOUND;if(!(a&FILE_ATTRIBUTE_DIRECTORY))return false;return RemoveDirectoryW(s.c_str())!=FALSE;}
bool cleanup(const std::wstring& root){
 bool ok=true;for(auto folder:{L"files",L"renamed-fixture"}){
  auto d=join(root,folder); // directory fixture only; do not follow junction
  DWORD a=GetFileAttributesW(d.c_str());if(a!=INVALID_FILE_ATTRIBUTES&&(a&FILE_ATTRIBUTE_REPARSE_POINT)){ok=false;continue;}
  ok=removeDirIf(join(d,L"junction"))&&ok;
  for(auto f:{L"source.txt",L"source-moved.txt",L"cross-boundary.txt",L"existing.hwpx",L"snapshot.tmp",L"new-output.hwpx"})ok=removeFileIf(join(d,f))&&ok;
  ok=removeDirIf(d)&&ok;
 }
 for(auto pair:std::vector<std::pair<std::wstring,std::vector<std::wstring>>>{{L"outside-fixture",{L"outside.txt"}},{L"other-work",{L"fixture.txt"}},{L"scratch",{L"result.txt",L"files-reached.txt"}},{L"bin",{L"probe.exe",L"loader-entry-crt.exe",L"loader-entry-nocrt.exe",L"fixture.txt"}}}){
  auto d=join(root,pair.first);DWORD a=GetFileAttributesW(d.c_str());if(a!=INVALID_FILE_ATTRIBUTES&&(a&FILE_ATTRIBUTE_REPARSE_POINT)){ok=false;continue;}
  for(auto f:pair.second)ok=removeFileIf(join(d,f))&&ok;ok=removeDirIf(d)&&ok;
 }
 ok=removeFileIf(join(root,L"private.txt"))&&ok;ok=removeDirIf(root)&&ok;return ok;
}
void report(const TokenInfo&t){
 std::cout<<"{\"schema\":1,\"scope\":\"synthetic-native-poc-only\",\"standardUser\":"<<(t.standard?"true":"false")<<",\"tokenValid\":"<<(t.valid?"true":"false")<<",\"elevated\":"<<(t.elevated?"true":"false")<<",\"adminMember\":"<<(t.admin?"true":"false")<<",\"elevationType\":"<<t.type<<",\"integrityRid\":"<<t.il<<",\"tests\":[";
 for(size_t i=0;i<results.size();i++){if(i)std::cout<<",";auto&r=results[i];std::cout<<"{\"id\":\""<<esc(r.id)<<"\",\"status\":\""<<esc(r.status)<<"\",\"detail\":\""<<esc(r.detail)<<"\",\"win32OrNtStatus\":"<<r.error<<"}";}
 std::cout<<"]}\n";
}
int wmain(int argc,wchar_t** argv){
 if(argc==2&&wcscmp(argv[1],L"--loader-entry")==0)return 0x4d20;
 if(argc==2&&wcscmp(argv[1],L"--child-normal")==0)return 0;
 if(argc==2&&wcscmp(argv[1],L"--child-hold")==0){Sleep(30000);return 13;}
 if(argc==3&&wcscmp(argv[1],L"--child-memory")==0)return memoryChild(reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[2],nullptr,10)));
 if(argc==5&&wcscmp(argv[1],L"--child-memory")==0)return memoryChild(
  reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[2],nullptr,10)),
  reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[3],nullptr,10)),
  reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[4],nullptr,10)));
 if(argc==2&&wcscmp(argv[1],L"--child-active")==0)return activeChild();
 if(argc==4&&wcscmp(argv[1],L"--child-controller")==0)return controllerChild(reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[2],nullptr,10)),reinterpret_cast<HANDLE>((uintptr_t)_wcstoui64(argv[3],nullptr,10)));
 if(argc==5&&wcscmp(argv[1],L"--child-sandbox")==0)return sandboxChild(argv[2],(unsigned short)wcstoul(argv[3],nullptr,10),(unsigned short)wcstoul(argv[4],nullptr,10));
 TokenInfo t=tokenInfo();
 if(!t.valid){add("S07_STANDARD_USER","BLOCKED","token inspection failed");report(t);return 2;}
 add("S07_STANDARD_USER",t.standard?"PASS":"BLOCKED",t.standard?"actual medium integrity standard user":"not actual standard-user token; narrowly scoped API tests only, no privilege adjustment");
 if(argc!=3||wcscmp(argv[1],L"--synthetic-work-root")!=0){add("PRECHECK","BLOCKED","one isolated fixture parent required");report(t);return 2;}
 std::wstring parent=argv[2];std::vector<H> pinned;DWORD err=0;
 if(!trustedRoot(parent,pinned,err)){add("PRECHECK","BLOCKED","C Guardian: local NTFS scratch root, no reparse ancestors and >=10 GiB free required",err);report(t);return 2;}
 std::wstring root=join(parent,L"desk22-poc-"+guid());if(!makeDir(root,acl(t.userSid))){add("PRECHECK","BLOCKED","private synthetic root create failed",GetLastError());report(t);return 2;}
 add("PRECHECK","PASS","local NTFS scratch with >=10 GiB free; unique private synthetic fixtures only");
 add("S01_EXISTING_STRICT_PEAK","NOT_RUN","strict FAIL from POC-02 retained; no repeat stress");
 sandboxTests(root,t.userSid,parent);
 add("S04_DNS_LAN_SMB","NOT_RUN","no DNS, non-loopback, SMB or real network probes permitted");
 add("S06_CRASH_RESTART_JANITOR","NOT_RUN","native POC does not implement production crash/restart janitor");
 add("S08_STAGING_CAP","NOT_RUN","bounded fixture only; adversarial disk exhaustion not performed");
 add("S09_FUTURE_HARDENING","NOT_RUN","production exploit mitigation audit out of POC");
 add("S10_ELECTRON_ENGINE","NOT_RUN","actual Electron Node mode and IeumOffice engine not embedded or executed by synthetic native probe");
 add("S06_SYNTHETIC_CLEANUP",cleanup(root)?"PASS":"FAIL","remove known synthetic fixture names, never recursive unknown path deletion");
 report(t);return 0;
}

