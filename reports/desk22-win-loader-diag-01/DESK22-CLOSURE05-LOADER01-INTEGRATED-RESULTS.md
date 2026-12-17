# DESK22-LICENSE-CLOSURE-05 + WIN-LOADER-DIAG-01 통합 결과
2026-12-17 KST

**L PARTIAL · S BLOCKED · P NOT READY / HOLD.** 기존 IeumOffice 0.14.2 CLI subset과 제품/R5 승인 기능 유지. 제품 연결·엔진 포함 RC·공개 배포 HOLD.

## 고정 Source와 작업 계약
- R5 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`, 제품 `d231581a0072cc047e156544912ccbca40f967e2`, 통합 QA `2db12ff331c6d87442f9d9328e1490eb517c8559`.
- L04 `af986423054f12a86fbee98f4c979fb607c13670`, S04 `209dd1c92cb8659f1ea3539cc3eac74c38c375e4`의 Git 객체와 기존 원격 보고서 확인. 변경 경로는 독립 L/S 브랜치 보고서·synthetic POC·해당 전용 workflow만. 직접 제품 worktree checkout 대신 승인 GitHub Git Data API와 분리된 Cloud 작업 디렉터리 사용.
- 기존 기술 회귀 1,965 PASS / 66 FAIL / 5 Pending, 신규 0은 **기존 증거**. 이번 제품 전체 회귀·actual engine runtime·패키징 모두 NOT RUN.
- 신규 과금, 외부 공급자 문의 발송, 정책/방화벽 변경, 사용자 자료 접근, 실제 AI, main 병합, Release/updater, 운영 활성화 없음.

## L — 코드 사용 동의와 재배포 구분
사용자의 개발자 직접 코드 활용 동의 확인을 범위 한정 기록(사용자 확인; 원본 직접 검증 없음). 개인 식별자, 인용문, 원본 이미지 등 비공개 자료를 기록 및 공개하지 않음. 코드 사용 허가를 반복 요청하지 않는다. 공식 [IeumOffice 법적 고지](https://ieumoffice.com/legal) 및 [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0.html) 조건부 권한, 저작권·LICENSE/NOTICE·변경표시·제3자 고지, 상표 및 [한컴 공개 규격](https://online.hancom.com/support/downloadCenter/hwpOwpml) 조건을 별도 적용한다.

49 SPDX / 48 NOASSERTION / 111 CJS 후보와 기존 물리 증거·tarball SRI·고지·공급망 증거 재사용. L01/L02/L04는 정확한 build 증거 필요; 공개 공식 또는 독립 재현 증거를 우선하며 부족한 경우에만 공급자 자료를 요청한다. L03 partial, L05/L07 실제 패키지 검증, L06 표기 적용, L08 실제 제3자 권리/의무 및 내부 출시 판단 미완료. 별도 공급자 허가를 일률적으로 요구하지 않는다. 제품 About, 오픈소스 고지, 사용자 안내, README 및 한컴 안내의 위치를 설계했다. 외부 발송 및 제품 고지 실제 적용은 미실행.
- L report HEAD `d9e1edb53abddcfd7094470d996b87bb7708199a` / codex/desk22-license-closure-05. 신규 바이너리/Windows L 검증 없음.
- [L 결과](https://github.com/school-health-hub/BOGUNON_DESK/blob/d9e1edb53abddcfd7094470d996b87bb7708199a/reports/desk22-license-closure-05/LICENSE-CLOSURE-05-RESULTS.md), [문의 수정](https://github.com/school-health-hub/BOGUNON_DESK/blob/d9e1edb53abddcfd7094470d996b87bb7708199a/reports/desk22-license-closure-05/REVISED-SUPPLIER-REQUEST.md).

## S — DLL 초기화 원인 분리 실측
- [Run 49951765859](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49951765859), source `cdcc29053fbee1e9d126b30963e630e0705eb775`, 원본 JSON SHA-256 `c3ee436e566534c344163890daf4ec46b25423402df871fac766020c5a7cf856`. 기존형/CRT 최소/CRT-free 모두 MSVC compile 성공. wrapper의 importApiCount 필드명 오타로 사전 검사 중단. Child 미실행. 검증 기준 완화 없이 해당 필드명만 수정.
- [Run 49951988780](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49951988780), source `e4e36243797ec469b24c185893b2cdd1310e8db1`, 원본 JSON SHA-256 `ad2069f521c91d66c6c534c5c1a544ea1d2d1cfc10ef17e61652d3ac008970cb`. 동일 native sources, 수정 wrapper. Windows Server x64 26100, C Guardian 통과, 78 native test identities: PASS 58 / FAIL 6 / BLOCKED 1 / NOT RUN 13.
- 직접 static import: 기존형 6 DLL/145 API, CRT minimum 1 DLL kernel32/70 API, CRT-free 1 DLL kernel32/1 API(ExitProcess). 기존형 /DELAYLOAD pragma가 LNK4229로 무시됨(두 실행 모두 관측); 독립 CRT-free에는 Winsock 직접 import 없음. Transitive runtime/system DLL 모두를 식별했다고 하지 않는다.
- 정상 AC와 LPAC 모두 3종 entry sentinel 실패, 6/6 동일 0xC0000142. DACL contrast·capability 0·expected package SID·low IL·Job suspended membership/readback 사전 검증 PASS. 각각 Job total 1/active 0 및 synthetic fixture/profile cleanup 좁은 PASS. LPAC opt-out 특유 또는 CRT 의존성만으로 실패 설명 불가. 정확한 실패 DLL/공통 loader 초기화 원인은 미확정.
- 정상 진입 미성립에 따라 실제 파일 접근/작업 간 차단/IPv4·IPv6 접근 시험은 NOT RUN. S01 prior strict FAIL 고정(100663296 / 105607168 / 94818304), 반복 stress 없음. S07 admin/elevated runner로 BLOCKED. S02/S03 이전 좁은 PASS 보존, 현 진단 재실행 안 함. S08~S10 NOT RUN. 두 workflow conclusion failure.
- 같은 실행의 반복 중단. 승인된 Windows11 실제 표준사용자(기존 계정, no UAC, C Guardian) 환경에 한해 독립 minimal probe 실시; 공통 loader 단계/실제 환경 차이의 근거 확보 후에만 다음 access/actual engine 단계. Microsoft Q&A Win32 공개 기술 문의 초안 재사용, 발송 승인 전 미전송, 응답 보장/유료 지원 아님.

## P — 제품 연결 준비
기존 Adapter/IPC UI consumer를 유지하고 Main의 내부 factory/launch/handle·staging·grant port 경계만 추후 검토. 실패 시 unavailable/default off; 일반 프로세스 fallback 금지. 실제 구현 변경은 승인 전 하지 않는다. 실제 engine runtime·파일/네트워크 격리·표준 사용자·strict memory cap·권리/고지와 최종 packaging 서명까지 독립 Gate로 관리.

## 다음 필수 조치
1. 기존 공급자 재문의에서 코드 사용 허락 문구 삭제, 실제 필요한 자료만 사용자에게 제공(발송 미실행). 공개/재현 자료 또는 공급자 답변으로 exact link/notice 문제를 종결.
2. 사용자가 이미 사용하는 비관리자 Windows11 개발·검수 환경의 안전한 독립 실행 경로 확보. 동일 runner 반복, 정책 완화, 관리자 계정 생성 금지.
3. 정상 시작 확인 이후에만 합성 실제 접근 차단, 그 다음 실제 IeumOffice/Electron 독립 검증 계획. POC 결과 자체를 제품 보안 승인으로 확대 금지.
4. 제품 연결 승인 요청: NOT READY. 엔진 포함 RC HOLD, 기존 엔진 제외 내부 RC 별도 관리.

최종 독립 branch HEAD와 자료의 SHA-256은 인계 원장 및 최종 보고로 제공한다. 현재 문서가 포함되는 commit SHA 자체는 자기참조하지 않는다.

