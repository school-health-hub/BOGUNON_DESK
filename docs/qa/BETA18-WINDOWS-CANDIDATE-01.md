# BETA18 Windows 통합 검수 후보

2026-12-13 KST. 사용자 승인에 따른 Cloud Windows x64 NSIS/Portable 한 세트. 공개 배포 승인과 구분한다.

## 기준과 실행

- 제품 Source: `954eb97338592e19b6d301166fe7d3fb05a1fe5c` / 버전 `2.0.0-beta.18`.
- 승인 당시 HEAD: `e52c46590ce18df856b14944ba7a6691d72de2bf`.
- 패키징 controller: `f61cded56dfbc86943b66c8ef9696cd8f7b92e27`.
- [Windows Actions 49065799369](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49065799369), job 150927701874, Windows2025/Node24.
- 별도 qa/controller와 고정 product checkout을 사용. 제품 코드·디자인·버전·OAuth·계정·저장 계약을 변경하지 않았다.
- 기존 승인 Google OAuth prepare/seal 도구, GC09 Client 지문 대조, 원본 npm lock/SheetJS0.20.3 SHA512, native5 재사용 출처·소스·실행 파일 해시 검증을 재사용했다.
- Guardian: disposable hosted runner, 가용 RAM4GiB 및 작업 디스크10GiB 최소. 학교 PC 작업 없음.
- 기존 전체 UI/기능·DB·실서버 QA를 반복하지 않았다. 제품 빌드의 타입 검사와 새 실행본의 런타임/포함 계약만 확인한다.

## 검사 방식

- 두 EXE를 실행하지 않고 각각 7z payload와 app.asar를 독립 추출한다. 두 내장 ASAR 전체 해시를 서로 대조한다. 최초 runner의 staged ASAR는 종료 후 재조회할 수 없어, 재개에서는 최초 생성 EXE의 고정 해시·Source 메타데이터·원본 빌드 성공 증거를 재사용한다.
- Source·dirty=false·제품 version, 신규 update-config 공개키, 승인 OAuth 설정·QA OAuth 제외, BOGUNON public auth 및 Workspace Gate를 확인한다.
- Modern Rose/Launcher, 공식 수다리 PNG9종 원본 해시, finished-newsletter protocol·task-links, NEWSLETTER UI/Main, PDF/Zod bundle과 emitted dependency graph, native5/OCR 포함을 확인한다.
- 실제 EXE에서 추출한 모듈의 import graph와 필수 모듈 포함, 동결 Source 메타데이터를 확인한다. 종료/업데이트 보호 구현은 제품 Source에서 변경하지 않았다. 이 검사는 실제 Windows 종료·계정 복원 성공을 대신하지 않는다.
- 빌드/패키징 시 개인키를 복구하지 않는다. 패키징 후 별도 step에서만 암호화 서명키를 임시 위치로 가져오고 전용 Environment Secret으로 메모리 복구한다.
- QA Artifact 암호와 signing recovery 암호가 다름을 확인한다. 두 추출 payload에서 개인키 PEM/PKCS8 DER 및 두 암호의 원문 부재를 검사한다.
- 실제 최종 NSIS의 SHA256/byte size를 바탕으로 기존 signer의 schema2 manifest를 서명하고 실제 product validator로 검증한다. 내용 변조도 거부해야 한다. Release URL은 형식 계약일 뿐 실제 Release를 생성하지 않는다.
- 평문 EXE 두 개의 ZIP을 기존 BOGC01 AES-256-GCM으로 암호화하고 메모리 복호화 roundtrip을 확인한다. export만 upload하며 평문 EXE/ZIP·OAuth JSON·암호화 key backup·개인키는 후보 Artifact에 업로드하지 않는다. key backup은 기존 별도 복구 Artifact에 그대로 보존한다.
- 새로 만든 job 소유 private/recovery 임시 경로만 정리한다. 기존 Artifact·캐시·사용자 데이터는 삭제하지 않는다.

## 실제 실행·설치 후속 범위

이 패키징은 앱 실행·설치 QA가 아니다. 아래는 **NOT RUN**이다.

- 실제 Windows Electron 투명 창/클릭 통과, 메뉴 스크롤, Dock·작업표시줄, OS DPI125/150%, 다중 모니터·전체 화면·절전 복귀·CPU/RAM.
- 네이티브 파일 선택/저장, 완성 이미지 승인·교체·복원·8페이지 관리·PNG/PDF 출력, Scene 편집기 실제 조작.
- 실제 Clipboard/외부 드래그·공문 OCR/실제 AI, Google/BOGUNON 계정 복원·실서버 CRUD·DPAPI 오류 진단.
- NSIS 설치·동일 profile/설정·자료 보존, beta.18→beta.19 실제 상위 업데이트·다운로드 중단/설치 실패 복구·안전 종료·UpdateWorkGuard 실제 네이티브 동작.

기존 Cloud 시각·집중 회귀·런타임 증거는 원래 Source 및 범위를 유지해 재사용하며, 이를 새 Windows 실환경 PASS로 승계하지 않는다.

## 로컬 Codex 설치/검수 인계 — 빌드 없음

1. 기존 F: 비공개 QA 폴더와 운영 profile을 보호한다. 새 작업별 경로에 Artifact를 저장하고 다운로드 ZIP·내부 암호문·각 EXE의 새 SHA256을 모두 대조한다. 과거 Artifact 전용 고정 해시 wrapper를 사용하지 않는다.
2. 기존 검증된 2-pass streaming CLI로 인증 복호화한다. 암호는 기존 QA Artifact용 보안 입력 경로만 사용한다. 서명키 복구 암호는 실행본 복호화에 사용하지 않는다. 값·Vault·토큰을 로그/캡처에 포함하지 않는다.
3. Portable 검수는 기존 승인 QA wrapper/Windows 사용자/appData/userData/sessionData/TEST_RUN/TEMP 격리를 유지해 한 개만 실행한다. 단순 실행 RAM0.75GiB와 시스템 응답성을 확인하며 무거운 GUI 자동화는 별도 Guardian 기준을 적용한다. 로컬 빌드·재패키징 없음.
4. NSIS는 동일 appId 때문에 같은 Windows 사용자에 기존 설치본이 있으면 실행 파일을 교체할 수 있다. 먼저 운영 설치 등록과 설치 경로를 읽기 전용 확인하고 승인된 격리 Windows/QA 설치 범위에서 검수한다. QA 환경변수를 무시한 일반 실행으로 운영 profile을 열지 않는다.
5. NSIS는 기존 appId `kr.sungandi.schoolhealthdesk.electronp0`, perMachine=false, allowElevation=false, 설치 경로 변경 UI 없음, runAfterFinish=false, deleteAppDataOnUninstall=false 계약을 유지한다. 일반 userData는 기존 `%APPDATA%/BOGUNON-DESK-ELECTRON-P0`이며 기존 TEST_RUN/QA path 계약도 유지한다. 기존 사용자 profile을 초기화하거나 Store profile과 혼용하지 않는다.
6. 모듈별 기존 저장/내보내기를 확인하고 검수용 합성 자료만 사용한다. 일반판 전체 암호화 백업이 구현됐다고 가정하거나 인증정보/DPAPI Vault를 복사하지 않는다. 설치/제거 후 자료 자동 복구를 보장하지 않는다.
7. NotSigned/SmartScreen 및 기관 정책 제한을 명확히 안내한다. 보안 프로그램 비활성화·인증서 임의 등록·정책 우회를 하지 않는다. 기관 정책상 실행 불가 시 HOLD한다.
8. 사용자 인증/MFA가 필요한 경우 공식 보안 화면에서 사용자만 입력한다. 정상 종료 후 이번 QA 프로세스 잔여 여부를 확인한다. 기존 운영 자료·beta.17·OAuth 설정·main·Release·업데이트 피드를 변경하지 않는다.

## 배포·업데이트 경계

NSIS는 설치/향후 업데이트 기본 후보, Portable은 검수/복구용이다. Ed25519 manifest 서명 PASS는 Authenticode 게시자 신뢰나 실제 설치 PASS와 다르다. 미서명 일반 사용자 자동 송출은 HOLD하며 유료 인증서/서비스를 신청하지 않았다. 이번 manifest를 운영 feed에 게시하지 않았다. 공개 Release·main 병합·운영 업데이트 송출은 별도 승인 전 HOLD한다.

## 생성 횟수와 재개 이력

제품 빌드 및 electron-builder 패키징은 **각 1회**, NSIS·Portable 한 세트만 생성했다. 이후 재개 job에는 빌드/패키징 명령이 없으며 동일 EXE 해시를 고정 대조한다.

- 첫 run 49065799369: 실제 생성·기본 Source/버전 검사까지 성공. 검사 도구가 존재하지 않는 `finished-workspace` 클래스를 요구해 중단했다. 실제 클래스는 `finished-workarea`다. 제품 코드 문제가 아니며 검사 이름만 수정했다. 생성 파일은 기존 BOGC01 방식으로 암호화해 원본 Artifact 16656405576에 NOT VERIFIED 상태로 보존했다.
- 첫 재개 49066620976: 원본 Artifact ZIP SHA256, 암호문 해시, 2-pass GCM 인증 및 두 EXE 고정 해시가 일치했다. 양쪽 내장 검사/173개 런타임/PDF/Zod/PNG9 검사는 통과했다. 이후 공용 계정 검사에 원래 staged 경로를 넘겨 파일이 없어 중단했다. 실제 추출된 ASAR 경로로 지원 workflow만 수정했다.
- 최종 재개에서는 원본 동일 바이트를 다시 사용한다. 최초 runner의 원본 staged ASAR와 별도 전체 해시 비교는 최종 재개에서 수행했다고 주장하지 않는다. Portable↔NSIS 내장 ASAR 해시 일치와 각 원본 EXE의 고정 SHA256으로 동일 후보임을 확인한다.
- 기존 실패 로그와 원본 암호화 Artifact는 그대로 보존하며 실패를 PASS로 바꾸지 않는다. 최종 Artifact가 준비되면 NOT VERIFIED 원본 대신 최종 링크를 사용한다.

## 실제 생성 파일 — 재개에서도 동일 바이트

| 종류 | 파일명 | bytes | SHA256 |
|---|---|---:|---|
|Portable|`BOGUNON-DESK-2.0.0-beta.18-win-x64.exe`|204564592|`474C83502D526E591E25D7F22DC22BA5DF7224801D2AA2D97E1E55ADDC04B042`|
|NSIS|`BOGUNON-DESK-Setup-2.0.0-beta.18-x64.exe`|223740262|`62E974D699247A3B5123304DE1044F0B772580672CAE883EB012A808469EC938`|

두 파일의 공통 내장 ASAR SHA256: `fe0e9589fda73ec9377b5f139d0a70ec7dd09aef27592cf3524e00e5e8d79099`.

최초 생성 Artifact ZIP SHA256: `ff8c5e0390a85edb7aae8648809b98664a0dfb43aa82cc101bf8bba6b9fe55b6`. 이는 최종 다운로드 ZIP SHA256과 다른 대상이다. 최종 ZIP은 같은 암호문에 새 검사·서명 요약을 추가하므로 별도 해시를 가진다.

## 최종 결과 — 패키징·내장 검사·NSIS manifest PASS

- 최종 검증/암호화 재보존 [Actions 49066891878](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49066891878): **SUCCESS**, job150931227405.
- 최종 검사 controller: `28ce7b2fe653788f42b7ce9d4552bfdd1e2325b6`. 실제 제품/내장 Source는 여전히 `954eb97338592e19b6d301166fe7d3fb05a1fe5c`.
- 최초 빌드 runner 가용 RAM13.28GiB, 최종 검사 runner13.27GiB. Guardian 기준 PASS.
- 실제 패키징 1회 및 코드 변경 없는 바이트 재사용을 [후보 파일](beta18-package/CANDIDATES.json), [내장 검사](beta18-package/PACKAGE-INSPECTION.json), [manifest 검사](beta18-package/MANIFEST-VERIFICATION.json)로 확인한다.

| 필수 항목 | 최종 상태 / 근거 |
|---|---|
| Source·clean·version | 양쪽 ASAR: 승인 Source, dirty=false, 2.0.0-beta.18 |
| 신규 공개키 | 양쪽 update-config와 registry 지문 `5a668acacf646ea5b238a69b2aff896374a3f14a1f9f2a0ddd338e585ba43bdf` 일치 |
| Google OAuth | 승인 GC09 Desktop 형식/Client 지문 대조, ASAR 설정값 일치·QA OAuth 제외·Google Calendar capability=true |
| BOGUNON·우리 보건실 | 승인 고정 origin의 public key만 허용, server-role/secret key 거부, Workspace Gate 원본 일치 |
| Modern Rose·학교 주소·Launcher·Finance | 실제 payload 포함 및 동결 Source 재사용. 실환경 동작은 NOT RUN |
| 수다리 PNG9종 | 각 원본 파일 SHA와 실제 ASAR Renderer 자산 SHA 일치 |
| NEWSLETTER·task-links·finished protocol | 실제 ASAR 필수 Main/Preload/protocol·UI 포함 |
| PDF/Zod 런타임 | 실제 ASAR에서 추출한 173개 import graph, bare dependency 없음, isolated finished store PDF 생성 및 동일 ZodError 경계 PASS |
| native5/OCR | 원본 native hash manifest와 두 EXE의 resource bytes 일치·OCR manifest 검사 PASS |
| 저장/설치/종료 계약 | appId·builder·Main·저장 schema·UpdateWorkGuard 제품 소스 변경 없음. 실제 설치/종료는 NOT RUN |
| 개인키·암호 제외 | 키는 패키징 후 복구, 두 실제 추출 payload에 해당 키 PEM/PKCS8 DER·QA 암호·복구 암호 원문 없음 |
| 실제 NSIS manifest | 신규 운영 키 복구·서명, NSIS 223740262bytes / SHA `62e974d699247a3b5123304de1044f0b772580672cae883eb012a808469ec938`, 실제 제품 validator 승인·해시 변조 거부 |
| Authenticode | 두 EXE **NotSigned**. Ed25519와 별개이며 일반 자동 배포 승인 아님 |
| 설치·로그인·실제 업데이트 | **NOT RUN** |

새 manifest는 실제 NSIS bytes를 참조하는 schema2/channel beta/version2.0.0-beta.18이며 `bogunon-update.json`으로 최종 Artifact에 포함한다. beta.17을 currentVersion으로 사용해 상위 버전 검증을 통과했다. 실제 앱 다운로드/설치나 beta.18→19 업데이트를 수행했다는 뜻이 아니다. 해당 GitHub Release URL에는 아직 파일을 게시하지 않았고 manifest를 운영 피드에 올리지 않았다.

재사용 runtime helper의 JSON에는 도구 범위를 뜻하는 `NO ASAR/EXE`·`packaging:HOLD` 문구가 남아 있다. 그 도구 자체가 EXE를 생성하지 않는다는 의미이며, 이번 실제 후보의 최종 판정은 BETA18-PACKAGE.json/manifest 검사/성공 run을 기준으로 한다. 원본 helper 증거 문구를 소급 수정하지 않았다.

## 최종 암호화 다운로드

[**beta18-private-candidate-49066891878 / Artifact16656585936**](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49066891878/artifacts/16656585936)

- 다운로드 ZIP: **428,464,794 bytes**.
- 다운로드 ZIP SHA256: **`29a1cf19d799b9e7962d29a0fe788d1325fcf01568d8bab5badc36a5e5d98848`**. API digest와 업로드 로그 일치.
- 만료: **2027-01-12 13:32:09 KST** (`2027-01-12T04:32:09Z`).
- 설치 파일은 `candidates.zip.bogc` 안에서만 제공한다. 기존 **QA Artifact 암호** 및 검증된 2-pass streaming 도구를 사용하며 **signing recovery 암호를 사용하지 않는다**.
- 내부 암호문 SHA는 `ENCRYPTED-SHA256SUMS.txt`, 각 복호화 EXE SHA는 위 표와 `SHA256SUMS.txt`에 있다. ZIP·암호문·EXE는 서로 다른 해시 대상이다.
- 최종 암호문은 최초 seal/roundtrip을 통과한 원본과 동일 바이트다. 재개에서 2-pass GCM 인증/committed/inputUnchanged와 두 EXE 고정 SHA를 확인하고 cipher를 그대로 복사했다. 새 설치본/새 암호문을 다시 생성하지 않았다.
- 업로드14개: 암호문, ENCRYPTED-SHA256SUMS, SHA256SUMS, CANDIDATES, NATIVE-REUSE, NATIVE-SHA256SUMS, NATIVE-CHECKOUT, ORIGINAL-RUNTIME, PACKAGED-RUNTIME, BETA18-PACKAGE, RESUME-PROVENANCE, AUTHENTICODE, bogunon-update, MANIFEST-VERIFICATION. 평문 EXE/ZIP·OAuth 원문·키 복구 파일·개인키는 포함하지 않는다.
- public 저장소 Artifact를 평문 비공개 보관처로 취급하지 않는다. 암호화와 별도 암호 보관이 보호 경계다. 만료 전에 승인된 비공개 저장 위치에 암호문을 보존한다.

완료 job 로그의 제한된 패턴 검사에서 private-key PEM·Google client ID/secret·access token 형식은 검출되지 않았다. 모든 정보 유출 가능성을 포괄하는 보증이 아니라 추가 확인이다. 실제 비밀값을 읽어 출력하거나 Git에 보관하지 않았다.

## 원격 보호 및 최종 판정

Source954 이후 변경은 QA workflow·검사 지원 script·문서/공개 검증 JSON뿐이다. electron-p0 제품 소스/src/config/builder/lockfile은 승인 Source와 동일하다. 사용자 자료·배치·학교/계정·Google 설정을 수정하지 않았다.

재확인한 beta.17 `cce545a90c75c54891f8ed285b129ceb4c7df174`, SUDARI `100a20d598a1507fed9d9ee1a9d316159b9e6710`, NEWSLETTER `5956077299a54ead1f4635ecdb9cb9cea8a0ac3f`는 그대로다. 기존 증거는 출처를 유지했다. main·공개 Release·운영 feed·일반 업데이트 송출·유료 서명 정책 변경 없음.

**Cloud 검수 후보 생성·무결성·실제 NSIS manifest 서명 PASS / 사용자 실제 Windows 검수 준비 완료 / 실제 실행·설치·상위 업데이트 NOT RUN / 일반 공개와 자동 배포 HOLD.**
