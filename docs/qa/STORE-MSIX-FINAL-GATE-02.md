# STORE-MSIX-FINAL-GATE-02

검증일: 2026-12-03 KST. **최종 CONDITIONAL / 정식 출시 HOLD.**
기존 MSIX의 Windows x64 설치·실행 및 기본 Store 프로필의 제거 정책을 실제 검증했다.
실제 다른 버전 업데이트는 적법한 패키지 쌍이 없어 NOT RUN이다.

## 1. 고정 기준과 변경 범위

- 저장소/브랜치: school-health-hub/BOGUNON_DESK / feature/msix-store-no-finance-01.
- 시작 원격 HEAD: **279d6e4fe53e26f0ba73d84c8c1ebe207aa7d1ce**, 일치 확인.
- 기존 Product Source: **19816a6f13ff3e0659b0ce8f301ee0f93a5ce522**, 그대로 사용.
- 원본 MSIX: **AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268**,264491179bytes.
- 기존 암호화 artifact15693275189와 기존2-pass GCM 도구·Secret을 재사용했다.
- 제품 재빌드/재패키징/ASAR 사후 변경/버전 변경 없음. 서명은 일회성 QA 사본에만 추가.
- [기존 ARM64 결과](STORE-MSIX-TEST-SIGN-01.md)는 보존했고 ARM64 테스트·CLI/OCR 전체·Google/BOGUNON CRUD·기존 빌드를 반복하지 않았다.
- 이번 파일: .github/workflows/store-msix-final-gate-02.yml, scripts/qa/store-msix-final-gate-02.ps1, scripts/qa/store-msix-final-gate-runtime.mjs 및 이 문서. 제품 코드 변경0.

## 2. Windows x64 실제 실행

최종 [Actions47064454978](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064454978) completed/success.
QA controller **08e151f65895681773d09328b86aa46f81b46bc6**.
실제 OS는 **Microsoft Windows Server2025 Datacenter10.0.26100, AMD64**, runner label windows-2025, 실제 image windows-2025-vs2026 /20261123.321.1이다.
일회성 GitHub hosted VM의 새 합성 사용자 환경이며, 학교 PC·기존 일반판·실사용 계정에 접근하지 않았다.
**이는 실제 x64 결과이지만 Windows11 x64 client 결과로 표시하지 않는다.** Windows11 ARM64는 앞선 별도 증거이다.

Guardian는 GUI 시작 전 가용 RAM1.5GiB 이상을 요구하고, preexisting 일반판/Store 프로필 및 같은 package 등록이 있으면 중단하도록 했다. 통과 결과는 GUARDIAN.json에 보존했다.
CI의 기존 C:/D: 경로만 사용했고 학교 PC·F: QA 프로필·기존 Portable에는 작업하지 않았다.

### 해시·서명

| 항목 | 실제 결과 |
| --- | --- |
| 원본 암호화 ZIP | A74160D057B9FCD6BF4287140AB0D145E8F91169672EDF98F129C08CBFF2FCE9 일치 |
| GCM | 기존 도구의 authenticatedPasses2/committed/inputUnchanged 확인 |
| 원본 MSIX | AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268 일치·변경 없음 |
| QA 서명 사본 | **99B8E9EC45A2D62A9A10D9668BBB96F958274A3C2A62003D37368E87A9FDFA6A** |
| QA 사본 크기 | **264487081bytes** |
| Subject/Publisher | CN=BOGUNON-PRIVATE-QA 일치 |
| 서명 검증 | SignTool /pa /all 성공, Authenticode Valid, 생성 인증서와 signer 일치 |
| 등록 identity | BogunonDesk.StoreNoFinanceTrial_2.0.16.0_x64__wrh780tj9mfyj |

이전 승인 방식과 동일하게 RSA2048/SHA256·code-signing EKU·NonExportable 개인키·1일 만료 테스트 인증서를 새 VM에만 생성했다.
공개 .cer만 그 VM의 LocalMachine TrustedPeople에 추가하고, CurrentUser My의 정확한 인증서로 QA 사본만 서명했다.
PFX/개인키/비밀번호를 내보내지 않았다. AllowUnsigned·loose registration·Developer Mode·신뢰 검사 우회·유료 인증서·Store 제출 없음.
테스트 사본은 종료 시 제거했으며 정식 배포본이 아니다.

### 실제 판정

| 항목 | 판정 | 범위 |
| --- | --- | --- |
| 원본 무결성/서명 사본 검증 | PASS | 실제 파일 해시·서명 |
| MSIX 설치 | PASS | Add-AppxPackage 실제 실행 |
| 설치 앱 실행 | PASS | 설치된 WindowsApps EXE, process.windowsStore=true |
| Source | PASS | info.sourceSha=19816a6f… |
| Finance 접근 경계 | PASS | Preload finance 없음, Main p2:finance: handler0 |
| Finance 모든 메뉴/검색 UI 조합 | NOT RUN | 경계 차단과 모든 화면 조작을 구분 |
| 기본 Store 전용 profile | PASS | QA root override 없이 실제 기본 경로 확인 |
| 합성 일정 저장 | PASS | 기존 events IPC로1건 저장 |
| 정상 종료·재실행 복원 | PASS | 같은 id·1건, 같은 파일 해시 |
| 완전 제거 | PASS | 자기 trial만 제거, 등록0 |
| 동일 패키지 재설치·실행 | PASS | 재설치 후 목록0건으로 초기 시작 |
| 제거 후 자동 데이터 복원 | NOT RUN: 제공하지 않음 | 이 시험에서 기존 합성 데이터는 삭제됐음. 성공 요건으로 강제하지 않음 |
| 일반판 비간섭 | PASS: 시험 범위 | 일반판 프로필 preexisting 없음·시험 후 생성 없음, Finance 내용/파일 조회0 |
| 정상 종료·프로세스 정리 | PASS | 각 실행 normalExit=true, 최종 ownedProcesses0 |
| 인증서·개인키·신뢰·등록·private 파일 정리 | PASS | CLEANUP.json; WinPSCompatSession도0 |
| 실제 버전 업데이트 | NOT RUN | 아래 패키지 쌍 부재 |
| 실제 Store 배포/Windows11 x64 client/운영 로그인 | NOT RUN | 범위 밖/환경 미실행 |

GUI는 실제 installed Electron 화면 x64-first.png/x64-restart.png/x64-reinstall.png로 보존했다.
저장 검사는 실제 Windows 앱의 기존 IPC를 사용했다. 마우스로 모든 일정 UI를 조작한 테스트 또는 실서버 일정 검증이라고 표시하지 않는다.

## 3. 기본 저장 경로와 완전 제거 결과 — 실제 관측 PASS

이번 시험은 ELECTRON_P0_QA_PROFILE/QA_ROOT/TEST_RUN을 공급하지 않았다.
새 VM에 기존 프로필이 없음을 먼저 확인하고, 실제 기본 Store profile에 합성 자료만 저장했다.
이전 ARM64 시험처럼 외부 QA root를 유지한 채 제거한 경우와 구분한다.

앱이 반환한 논리 경로:

- appData: C:\Users\runneradmin\AppData\Roaming
- userData: C:\Users\runneradmin\AppData\Roaming\BOGUNON-DESK-ELECTRON-P0-STORE
- sessionData: 위 userData 하위 chromium.
- 합성 일정: 위 userData 하위 work-data\local-events\events.json.

앱 밖에서 같은 SHA-256을 가진 실제 파일을 확인한 물리 경로:

```text
C:\Users\runneradmin\AppData\Local\Packages\BogunonDesk.StoreNoFinanceTrial_wrh780tj9mfyj\LocalCache\Roaming\BOGUNON-DESK-ELECTRON-P0-STORE\work-data\local-events\events.json
```

382bytes, SHA-256 **19190C66FB6F306CF769054FE1305CB22A321CB13E8F033553ECF4A093D25890**.
앱 내부 파일 해시·앱 외부 package-container 파일 해시가 같았다. 논리 Roaming 경로만으로 물리 저장·영속성을 추정하지 않았다.

실제 순서:

1. 저장 후 정상 종료→재실행: 합성 일정1건 복원, 동일 hash.
2. 앱 정상 종료→Remove-AppxPackage: 위 파일 exists=false, package container exists=false.
3. 동일 서명 패키지 재설치→실행: 같은 논리 userData 경로를 반환하지만 합성 일정 present=false/count0. 이벤트 파일 해시는 null.
4. 다시 정상 종료 및 자기 trial 제거, 인증서/신뢰/private 파일/호환 세션 정리.

**완전 제거 뒤 데이터 삭제는 이번 패키지의 관측된 정책이며, 그것 자체를 설치 결함 FAIL로 판정하지 않는다. 자동 복원이 필요하다고 주장하거나 과거 외부 QA profile 복원을 기본 보존 증거로 사용하지 않는다.**
이 결과는 현재 placeholder PFN/OS/깨끗한 신규 프로필에 대한 결과다. 기존 디렉터리·다른 Windows 버전·최종 Store PFN에서의 동작까지 보장하지 않는다.

공식 근거:
- [packaged desktop 파일시스템 동작](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes): 가상화 대상의 새 AppData 파일은 per-user/per-app 저장으로 병합되어 보인다.
- [앱 데이터 수명](https://learn.microsoft.com/en-us/windows/apps/design/app-settings/store-and-retrieve-app-data): 업데이트와 완전 제거의 수명주기를 구분하며, local app data는 일반적으로 업데이트 때 유지되고 제거 시 삭제된다.
- [flexible virtualization](https://learn.microsoft.com/en-us/windows/msix/desktop/flexible-virtualization): unvirtualized 위치는 별도 선언/권한/정책 대상이다. 이번에는 manifest·capability를 변경하지 않았다.

### 업데이트 보존과 제거 후 보존은 별개

| 상황 | 현재 확보된 내용 |
| --- | --- |
| 정상 종료/재실행 | 실제 합성 자료 복원 PASS |
| 같은 identity의 다른 버전 업데이트 | 공식 플랫폼 계약 검토만 완료. 실제 제품 시험 NOT RUN |
| 완전 제거/동일 버전 재설치 | 실제 삭제·0건 시작 확인 PASS |
| 제거 전 export→제거→명시적 import | 별도 backup/restore 제품 흐름 필요; 이번 미구현·NOT RUN |

### 보존이 필요한 경우의 최소 설계

현재 앱을 제거해도 개인 로컬 자료가 자동 보존된다는 안내를 해서는 안 된다.
보존 요구가 있다면 다음을 별도 승인 범위로 구현/검증해야 한다.

- 사용자 명시적 선택으로 패키지 container 밖의 비공개 위치에 백업/export. 기존 모듈별 내보내기를 재사용하되, 전체 profile 백업/복원이 이미 완성됐다고 주장하지 않는다.
- 백업에 version/schema·모듈 목록·Source/생성 시각·파일 hash를 포함하고 필요한 경우 암호화. 사용자 동의 없는 자동 업로드 없음.
- 재설치 후 Main-owned 파일 선택→무결성/schema/revision 검사→항목 미리보기·충돌 확인→명시적 적용. 손상·미지원 버전으로 기존 데이터를 덮어쓰지 않음.
- OAuth token/DPAPI Vault는 일반 업무 백업과 분리. 다른 PC/사용자로 복사하지 않고 재로그인을 기본으로 한다. Finance는 Store 백업 범위에 넣지 않는다.
- 개인/공동 데이터 분리, 현재 CLOSED Gate 및 기존 서버 데이터 불변 유지.
- 제거·재설치 경고/복원 방법과 보존 책임을 명확히 안내. 데이터 보존을 위해 임의로 unvirtualizedResources 권한을 추가하지 않음.

이번 작업에서는 backup 기능·저장 경로·manifest·업무 로직을 수정하지 않았다.

## 4. 실제 버전 업데이트 — NOT RUN

GitHub 최근 Actions 목록에서 MSIX 최초 trial부터 현재 no-Finance 작업까지 확인하고 관련 artifact metadata/manifest 기록을 비교했다.

| 확인 후보 | Identity/Version | 사용할 수 없는 이유 |
| --- | --- | --- |
| feasibility47045567431 /artifact15690378162 | BogunonDesk.MsixTrial /2.0.16.0 | 현재와 다른 Name, 일반판 Finance 포함, unsigned |
| no-Finance47049918118 /artifact15693020435 | BogunonDesk.StoreNoFinanceTrial /2.0.16.0 | 같은 버전, unsigned. 이전 버전이 아님 |
| 현재47050056422 /artifact15693275189 | BogunonDesk.StoreNoFinanceTrial /2.0.16.0 | 이번 원본 |
| 이전 테스트 서명 사본들 | 같은 identity /2.0.16.0 | 같은 버전. 인증서/사본은 일회성 VM 정리됨 |
| 나머지 초기 no-Finance artifact들 | 2.5~3.3KB 수준 실패 증거 | 정상 이전 버전 패키지의 증거가 아님 |

이 범위에서 **같은 Name/Publisher의 적법하게 서명된 낮은 버전→현재 버전 쌍을 확보하지 못했다**. 모든 개인 저장 공간에 그런 파일이 절대 없다고 주장하지 않는다.
실제 인플레이스 업데이트·데이터 유지·업데이트 후 Finance 차단은 전부 NOT RUN이다.
동일2.0.16.0 재설치를 업데이트로 간주하거나, manifest만 고쳐 낮은 버전을 만들거나, 서명/버전 검사를 우회하지 않았다.

남은 최소 조건:
- 적법한 동일 identity의 이전 버전 원본을 제공받아 신뢰/출처를 검증할 수 있으면 재사용.
- 그런 패키지가 없다면 **다른 실제 버전의 시험 빌드가 필요**하다. 현재 패키지를 기준 버전으로 두고 승인된 다음 제품 버전을 정식 빌드하는 경로가 가능하다.
- 필요한 변경은 승인된 버전 메타데이터·동일 identity/Publisher·QA 서명·기존 패키징뿐이며, 이번에는 새 버전/빌드를 임의 생성하지 않았다.
- 별도 승인 후에만 해당 패키지 쌍으로 설치→합성 자료→실제 인플레이스 업데이트→복원/Finance 차단을 검증한다.

## 5. 오류 처리와 제한

1. [47063807344](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47063807344), controller7968d7e3…: Server2022 PowerShell7 Appx autoload가0x80131539로 차단. 서명/설치 전. QA 절차 결과 HOLD이며 job success를 설치 PASS로 쓰지 않는다. 인증서 생성 없음·정리 PASS.
2. [47064013223](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064013223), controllerbb5467b2…: 지원되는 Import-Module Appx -UseWindowsPowerShell로 모듈 문제 해결. 원본 검증·서명·설치 PASS, Playwright Electron 실행은 Process failed to launch로 **FAIL**. 기본 데이터 시험·재설치는 NOT RUN. 원인이 OS 제약인지 앱/자동화 조합인지 확정하지 않는다.
3. [47064454978](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064454978), controller08e151f…: 다른 표준 x64 hosted image Server2025에서 실제 실행과 기본 데이터 시험 완료. Server2022 실패를 PASS로 지우지 않는다.

서버 환경 두 종류를 조사했고 제품 수정은0회다. 모듈 호환 경로 QA 수정과 환경 선택만 수행했다.
기존 ARM64 PASS 반복 없음. 실제 제품 패키징·전용 이전 버전 생성 없음.
Windows11 x64 client는 이번 미실행이며 Server2025 결과를 그 결과로 대체하지 않는다.
Finance 모든 화면 탐색, 실제 Google/BOGUNON 서버 연동, 다른 모듈 전체 회귀, Store 서비스 업데이트도 반복하지 않았다.

## 6. 증거·정리

최종 [artifact15699186781](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064454978/artifacts/15699186781):
-428666bytes, SHA-256 **fd787f03d9611a42d1fea56d91a7c1ee1a271369a40dce6ff30a1350f769c5a7**.
- 만료2027-03-03 17:12:29 KST.
- 14개 파일: ENVIRONMENT/GUARDIAN/HASH-VERIFY/SIGNATURE/RESULT/CLEANUP, X64-first/restart/reinstall JSON, DATA-BEFORE-REMOVE/DATA-AFTER-REMOVE JSON, x64-first/restart/reinstall PNG.
- 평문 MSIX/EXE/ASAR·OAuth 설정·DPAPI Vault·프로필 DB·PFX·개인키는 미포함.

이전 실패/차단도 보존:
- [artifact15698316703](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47063807344/artifacts/15698316703),822bytes, sha256dbfb2b1fa0f7349180c664eafb41db854f593c6af54b710590e1b121fea31028.
- [artifact15699061247](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064013223/artifacts/15699061247),2162bytes, sha2566774977db0db46484b9b8297008eeffc6c419c4b6dbe2803774638eb15b74f0c.
- Server2022 QA 서명 사본51B2AA9586CE0B76793200A8ED541203F7727AED292BD8B70B488EA0BCD832DC /264487071bytes. 원본은 불변, 사본은 정리됨.

최종 CLEANUP: ownedRegistrationRemoved=true, certificateRemoved=true(-DeleteKey 사용), trustRemoved=true, privateFilesRemoved=true, ownedProcesses0, compatSessionsRemaining0.
일반판 Finance/설치본/업무 데이터·기존 F: QA profile·학교 PC·운영 OAuth·DB는 변경하지 않았다.
원본 암호화 artifact와 기존 NSIS/Portable 증거도 보존했다.
main/integration 병합·Store 계정 등록/제출·공개 Release·유료 인증서 구매 없음.

## 7. 최종 판단·원격 상태

**이번 x64 설치/기본 저장/완전 제거 정책의 실행 검증은 완료, 전체 출시 게이트는 CONDITIONAL/HOLD다.**
남은 실질적인 출시 조건은 적법한 다른 버전 업데이트 검증, 제거 후 보존이 필요한 자료의 명시적 backup/restore 정책 및 해당 실제 흐름 검증이다.
실제 Store Identity/서명·배포는 여전히 별도이며 이번 자체 서명을 정식 게시자 서명으로 취급하지 않는다.

동일 기능 브랜치에 force=false/expected SHA로 forward-only commit/push했다. 보고서 커밋 이후 원격 HEAD와 문서 readback을 확인한다.
로컬 checkout이 없는 연결형 작업이므로 로컬 working tree clean/0-0 명령을 실행했다고 주장하지 않는다.
