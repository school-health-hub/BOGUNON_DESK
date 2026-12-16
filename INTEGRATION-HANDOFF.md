# BETA25-UPDATE-UX-02 integration handoff

## Boundary

- Base: public source tag `v2.0.0-beta.24` (`e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`)
- Branch: `fix/beta25-update-ux`
- Candidate identity: `2.0.0-beta.25`
- Production release, updater pointer, website, database, mobile sync and I-eum Office remain unchanged and on HOLD.
- BETA25-INVENTORY-01 and BETA25-SUDARI-UX-01 are not merged here.

## Root cause

After update consent, beta.24 detached `cmd.exe` and Windows PowerShell to wait for the app, run NSIS and restart DESK. `windowsHide` could not guarantee that these shells stayed invisible under UAC or institutional policy. The in-app update card also died with the app, leaving no branded progress surface during installation.

## Change

- Replace the shell trampoline with a bundled Windows GUI-subsystem helper.
- Keep the existing signed manifest, Ed25519 verification, SHA-256 download verification, work-save confirmation, Sudari routing and NSIS installer.
- Recheck SHA-256 in the helper after the app exits and before NSIS starts.
- Keep a BOGUNON DESK update window alive through parent shutdown, install and relaunch.
- Show determinate progress only while bytes and total size are known. NSIS uses an indeterminate progress bar and explicit wording.
- Add a per-user mutex, 120-second parent-exit bound and 20-minute observation bound. A timed-out installer is not killed or automatically retried.
- Preserve result receipts for completed, duplicate, timeout, verification, installer and restart failures so the relaunched app can show recovery guidance.

## 패키징 원인과 근거

- [최초 실패](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49674576498)와 [재현](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49678157242)에서 helper 빌드가 미추적 Cargo.lock, tools/update-helper/target 및 build/update-helper를 생성했다. build.mjs의 git status 결과가 build-meta에 dirty로 기록되어 sudari-native-package.mjs가 거부했다. 앱과 addon의 소스 해시나 승인된 네이티브 파일의 해시가 달라서 발생한 실패는 아니다.
- Cargo.lock을 추적하고 --locked를 사용한다. .gitignore에는 두 생성물 디렉터리만 추가했다. [beta.24 패키징](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49541993014)의 네이티브 입력 검증과 공개 인증 변수 주입, 암호화 보관을 재사용했다. 공개 인증 설정 누락은 로그인 비활성 경고이며 clean 검사와 별개다.
- [패키징 성공](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49678773211) 제품 Source `9c7a15b8ee055d4548a589e8056a8c8edd5f60d1`. clean 메타데이터, GUI subsystem, NSIS와 portable에 포함된 helper 및 addon 대조 통과. addon SHA-256 `f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073`. 이 후보는 후속 전환 중 버전 판독 실패로 교체했다.
- 최초 녹색 작업의 내부 테스트 결과를 재검토했다. 기존 41건은 재사용하고 뒤따른 명령 성공으로 가려졌던 설치 테스트 6건은 GUI 계약으로 수정했다. [6건 및 네이티브 실패 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49679895428)에서 부모 대기 120초, 중복, 해시 거부, 합성 설치 실패를 확인했다.

## 후속 전환에서 발견한 별도 결함

[실패 기록](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49683060826)에서 설치 경로의 EXE 버전은 2.0.0-beta.25.1이었으나 helper가 version-verification-failed로 재실행을 중단했다. [리소스 검사](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49684387036)에서 같은 040904b0 표의 FileVersion 반환 길이가 beta.25에는 끝 NUL을 포함하고 시험용 beta.25.1에는 포함하지 않음을 확인했다. tools/update-helper/src/main.rs는 끝 NUL을 최대 한 개만 제거한 뒤 UTF-16 문자열 전체를 비교한다. [수정 후 검사](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49684736038)에서 두 EXE 각각의 일치 및 짧거나 긴 불일치가 통과했다. 서명, 해시, 정합성 조건은 유지한다.

[실제 시간 제한 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49681612229)은 버전 문자열 수정 전 helper에서 합성 설치 프로그램과 실행할 수 없는 버전 리소스 파일을 사용했다. restart-failed 안내 창과 1200.9초 뒤 installer-timeout 안내 창의 응답을 확인했다. 설치 프로그램은 강제 종료되지 않았다. 중복, 대기 시간 및 오류 안내 처리 코드는 이후 변경되지 않았다.

## 최종 제품 식별

[최종 패키징](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49684795753)에서 제품 Source `65e071aec1c6383492529718e97b51871aa91404`의 dirty=false, GUI subsystem, 패키지 EXE의 정확한 버전, NSIS와 Portable 내부 파일 검사를 통과했다. [암호화 후보](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49684795753/artifacts/16946419779)는 검수용이다. 두 EXE 모두 Authenticode NotSigned이며 업데이트 명세의 Ed25519 서명과 별개다.

| 파일 | SHA-256 |
|---|---|
| NSIS | `04C65185D8AEA34FBC249B51D52DC561738AC693D9646FC8E5D3892D9F731E88` |
| Portable | `85A31E24FFEAA663EC46DB455F98057C4C1FA82BCD62E28E19A51C627C3CA96A` |

제품 변경은 electron-p0/main/update-installer.ts와 update-outcome.ts, tools/update-helper, scripts/electron-p0/build-update-helper.mjs, .gitignore, builder.json 및 버전 파일에 한정했다. NSIS가 교체하는 경로 밖에 helper를 복사하고 설치 중 파일을 읽기 공유로 유지한다. 검수는 .github/workflows/beta25-*.yml, scripts/qa/beta25, scripts/qa/b22/update-channel.mjs 및 electron-p0/tests에 있다. 최종 제품 Source 이후 변경은 검수와 인계 자료뿐이다.

## Windows 검수 구분

기존 host-overlay 계약은 소스 호환성 검사다. 설치 검수는 두 호스트에 실제 NSIS를 설치한 다음 해당 러너에서만 ASAR에 테스트 HTTPS 신뢰와 피드를 설정한다. 기존 updater 코드는 그대로 둔다. 운영 업데이트 서버나 운영 키를 이용하는 무수정 배포 시험은 아니다.

- 최초 전환은 공식 beta.24 NSIS에서 패키징한 beta.25로 간다. 이미 배포된 셸 실행과 설치 중 안내 공백은 새 버전으로 소급 수정할 수 없다.
- 후속 전환은 같은 beta.25 NSIS에서 러너 전용 beta.25.1로 간다. 버전 메타데이터만 변경해 재포장한 시험 대상이며 공개하지 않는다.

## 최종 Windows 결과와 동결

[Actions 49687335931](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49687335931)에서 두 전환 PASS. 제품은 위 65e071a에 통합 후보로 동결한다. 검수 커밋은 5689434이고 인계 커밋은 이 문서만 변경한다. 브랜치에 별도 태그나 Release를 만들지 않는다.

| 검수 | 최초 전환 | 후속 전환 |
|---|---|---|
| 실제 실행 버전 | 2.0.0-beta.25 | 2.0.0-beta.25.1 |
| 다운로드 표본 | 3,866,624 / 228,077,767 바이트, 1% | 4,014,080 / 228,009,202 바이트, 1% |
| 전체 HWND 관측 | 8,969회 | 7,799회 |
| 시작 시점 대비 새 창 | Terminal 393548, PseudoConsole 196874 | helper 2752830만 관측 |
| 설치 중 helper 표시 | 0 / 7,162회 | 6,057 / 6,057회 |
| 수다리 완료 문구 UI Automation | HWND 327750 | HWND 262654 |
| 실제 Windows 화면 및 JSON | [최초 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49687335931/artifacts/16948892710) | [후속 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49687335931/artifacts/16949204473) |

각 증거의 qa.zip.bogc에 desktop-b22-update-offer.png, desktop-download.png, desktop-b22-update-ready.png, desktop-b22-update-consent.png, parent-wait.png, installer-running.png, restart.png를 보관한다. Actions 보관 만료 예정일은 2027-01-15 UTC다. 원본 이미지는 암호화 상태로 두었고 화면 판정은 자동화로 수행했다. HWND는 약 20ms 대기 간격으로 IsWindowVisible 표본을 취했다. 표본 사이의 순간 노출이나 모든 PC 환경을 보증하지 않는다.

양쪽 모두 앱 IPC로 업데이트 확인 후 수다리 버튼 클릭, 서명 오류 거부, 연결 중단 및 변조 파일 거부 후 재시도, 설치 동의, 이전 PID 종료, 설치 성공, 설치 경로의 새 PID와 파일 버전, 완료 문구를 확인했다. 일정, 할 일, 메모, 화면 설정, 레이아웃, 수다리 설정, 합성 DPAPI 파일의 SHA-256을 전후 비교했다.

실제 재부팅과 전원 차단, 기관별 UAC 및 설치 권한 거부, 실계정 세션과 학교 연결은 미검증이다. 비정상 종료 후 자동 롤백은 보장하지 않는다. 설치가 진행 중일 가능성이 있으면 중복 실행하지 않고 상태와 설치 버전을 확인한다. helper의 프로세스 생성 성공만으로 화면 준비가 보장되지는 않는다. 정상 경로에서는 별도 UI 검수로 이를 확인했다. 최초 전환에서 콘솔 비노출과 설치 안내 지속은 충족하지 못한다. 그 제한은 배포된 beta.24에 남는다.

## Data protection

The update code does not change profile paths, AppData, settings, login/session storage, school connection configuration or uninstall policy. NSIS remains per-user with `allowElevation: false`; Windows and institutional policy may still require or deny elevation without being bypassed.

## Integration notes

- Do not resolve conflicts by restoring the former PowerShell bootstrap.
- Keep `update-config.json` keys and release signing outside this branch.
- Re-run the combined candidate after INVENTORY-01 and SUDARI-UX-01 integration because both can affect shutdown consent and packaged contents.

## Preserved prior integration handoff

The beta.24 source carried the following B19 handoff. It remains historical context and is not an authorization to release beta.25.

### B19-FINAL-INT 인계

최종 통합 브랜치는 `integration/beta19-final`이다. 보호 RC `fa48787c59628cdc9383c8002dbe614e435b3523`에서 출발했다. 제품 변경과 검수 결과는 [통합 보고서](B19-FINAL-INTEGRATION-REPORT.md)를 참조한다.

#### B19-RELEASE-RC

1. 별도 패키징 승인 후 통합 보고서에 기록한 제품 Source를 고정한다. 보호 RC의 버전, 설치 계약, 승인 Desktop OAuth 설정 및 기존 빌드 입력의 provenance를 재사용한다.
2. 승인된 Storage Guardian 기준의 Windows runner에서 NSIS·Portable 한 쌍을 만들고, 각 실행 파일의 SHA-256과 내장 Source, 서명, 업데이트 설정, Google Calendar 제품 설정 및 수다리 projection CJS 포함을 확인한다.
3. 격리 프로필에서 Palette Only, Wide 그리드, 설정과 개별 업무 창, 수다리 인접 배치, 다른 창의 미저장 입력 보호 및 사용자 자료 이관을 집중 검수한다. 실제 OS DPI, 작업표시줄과 다중 모니터를 Linux 화면 증거와 구분한다.
4. 실제 Google 계정 동의 및 일정 읽기·쓰기·해제, 실제 AI, 최신 후보 업데이트는 각각 승인된 범위에서 실시한다. 기존 공개 Release, 운영 업데이트, 운영 DB 및 모바일 활성화는 HOLD다.
