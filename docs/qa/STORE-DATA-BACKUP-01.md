# STORE-DATA-BACKUP-01

검증일: 2026-12-03. 기능 판정 **PASS(아래 명시한 v1 범위)** / 정식 Store 출시 **CONDITIONAL**.

## 기준 및 Source

- 브랜치: `feature/msix-store-no-finance-01`
- 시작 HEAD: `ab9fb7a43c85e1643af494e81bf758065b606dbd`
- 이전 제품 Source: `19816a6f13ff3e0659b0ce8f301ee0f93a5ce522`
- **새 패키지 Source: `ff507430f757164c95d65ea765d406b419de0eca`, dirty=false**
- 최종 Windows QA controller: `c77d80eb6be516e666dd1ca227e4164e1f8e1d0f`
- 패키지 Source 이후 변경은 QA workflow/scripts뿐이다. 최종 보고 커밋은 문서만 변경한다. 기존 ARM64 및 x64 설치 PASS는 역사적 근거로 보존하며 새 기능 PASS로 자동 승계하지 않았다.

## 구현 및 사용자 흐름

Store 설정에 **데이터 백업·복원**을 추가했다. 일반판에는 이 진입점과 backup bridge를 제공하지 않는다.

> 앱을 제거하면 이 기기에 저장된 데이터가 삭제될 수 있습니다. 제거하거나 PC를 교체하기 전에 백업 파일을 안전한 위치에 저장해 주세요.

1. 사용자 암호와 확인 암호를 입력하고 내보내기를 선택한다.
2. Main 소유 Windows 저장 대화상자에서 앱 데이터 외부 위치를 직접 선택한다.
3. 복원 시 암호와 백업 파일을 선택하고, 검증된 문서 목록에서 **한 항목씩** 선택한다.
4. 전체 문서 교체 범위를 검토하고 Main 확인창에서 승인한다. 해당 항목의 기존 내용을 교체하며 자동 병합하지 않는다.
5. 정상 종료 경로에서 기존 store flush와 미저장 문서 보호를 거친다. Renderer 종료 이후 원자적으로 복원하고 앱을 다시 실행하여 데이터를 재조회한다.
6. 취소·암호 오류·손상·미지원 형식·경합·저장 실패 시 성공으로 표시하지 않는다. 백업 없는 제거 후 자동 복구는 제공하지 않는다.

### v1 포함 범위 — 전체 프로필 백업이 아님

기존 module validator와 SettingsStore를 재사용한다. 다음 **10개 문서만** allowlist로 취급한다.

| 항목 | userData 상대 경로 |
|---|---|
| DESK 로컬 일정 | work-data/local-events/events.json |
| 개인 할 일 | work-data/local-tasks/tasks.json |
| 빠른 메모 | work-data/quick-memo/memo.json |
| 기존 layout 설정 | poc-settings/layout.json |
| Purchase 설정 | work-data/purchase-settings/settings.json |
| 개인 Inventory | work-data/inventory/inventory.json |
| Finder V1 | work-data/education-video/library.json |
| Finder V2 | work-data/education-video/library-v2.json |
| 학교 프로필 | work-data/school-profile/school.json |
| 학교 주소 설정 | work-data/school-admin/admin.json |

**제외:** Finance, 인증/refresh/access token, DPAPI Vault, Google OAuth 설정·Secret, 기기별 자격증명, Google 캐시, 온라인/공동 DB, 업무 폴더의 기기별 경로, 도장 이미지, 임시 원고·세션, 보건소식지 프로젝트/자산 및 외부 원본 파일. 모든 OS/Palette geometry를 복원하는 기능도 아니다. UI에 포함·제외 범위와 프로젝트/원본 파일 별도 보관 필요성을 안내한다. 기존 일반판 데이터는 읽거나 이전하지 않는다.

### 보안 및 실패 처리

- `.bogbackup` / `BDSB01`, 형식 version 1, AES-256-GCM.
- 임의 salt 16 bytes, nonce 12 bytes, tag 16 bytes; AAD `BOGUNON-STORE-DATA-BACKUP-1`.
- scrypt N=32768/r=8/p=1, 32-byte key, maxmem 64MiB. 암호 12~256자. 암호는 저장/로그/artifact에 남기지 않는다. 분실 시 복구할 수 없다.
- 최대 32MiB 및 모듈별 기존 제한, 문서 SHA-256, strict 필드/버전/중복/모듈 검증. 해시는 GCM 인증을 대체하지 않는다.
- 복호화된 import는 Main 메모리에서 검증한다. Renderer에는 경로 대신 검토 token 및 항목 정보만 전달한다. 검토 token 5분 만료, 취소/늦은 승인 무효화, 복원 직전 현재 파일 hash 재확인.
- UNC, symlink/junction, hardlinked 입력 및 앱 데이터 내부 위치를 차단한다. 전체 사용자 AppData도 제외하여 MSIX 가상화 경로에 백업하는 일을 막는다. Windows 8.3 별칭은 실제 canonical 경로와 함께 검증한다.
- 내보내기는 fsync한 암호화 임시 파일을 독점 publication하여 기존 파일을 덮어쓰지 않는다. **현재 publication은 hardlink 지원 파일시스템이 필요하며 Windows NTFS에서 검증했다. exFAT/비지원 파일시스템은 NOT RUN이고 지원을 보장하지 않는다.**
- 복원은 기존 원자적 SettingsStore 교체와 CAS를 사용한다. 다른 문서는 건드리지 않는다. 한 문서 단위 원자성이며 전체 문서를 동시에 복원하는 트랜잭션은 아니다.
- primary가 없고 recovery backup만 있으면 내보내기를 거부하여 데이터를 조용히 누락하지 않는다.

## 변경 파일

제품:
- electron-p0/store-backup-protocol.ts
- electron-p0/main/store-backup.ts
- electron-p0/main/store-backup-service.ts
- electron-p0/main/main.mts
- electron-p0/preload/preload.cts
- electron-p0/protocol.ts
- electron-p0/renderer/StoreBackupSettings.tsx
- electron-p0/renderer/SurfaceSettings.tsx

집중 검사 및 실행 지원:
- electron-p0/tests/store-backup.test.ts
- .github/workflows/msix-store-no-finance-01.yml
- .github/workflows/store-backup-focused.yml
- .github/workflows/store-backup-recheck.yml
- scripts/qa/store-no-finance-trial.ps1
- scripts/qa/store-backup-installed.ps1
- scripts/qa/store-backup-installed-runtime.mjs
- scripts/qa/store-backup-picker.ps1
- scripts/qa/store-backup-recheck.ps1

## 집중 검증

| 분류 | 판정 | 근거 |
|---|---|---|
| 집중 테스트 | PASS 13 | [47067860826](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47067860826) |
| Main/Renderer/tests TypeScript | PASS | 동일 집중 run의 실제 tsconfig 명령 |
| Electron 및 renderer production build | PASS | [47068612668](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47068612668) |
| ASAR/beforePack | PASS 4 | 동일 package run |
| Finance 산출물/bridge 제외·GitHub updater 차단 | PASS | Store artifact audit |
| 기존 CLI 4개·OCR 자원 무결성 | PASS | 승인 자원 재사용 및 manifest/hash 검증 |
| lint | NOT RUN | package.json에 lint 스크립트 없음 |

집중 테스트는 암호/변조/절단, schema/hash/중복/미지원 문서, 제외 데이터 sentinel, 외부 경로·덮어쓰기 차단, hardlink·recovery-only 상태, 선택 문서 복원, write failure·경합·기존 손상 보존, 취소·늦은 승인, flush 실패와 export 취소를 검증했다. 물리 디스크 장애/전원 차단을 실험한 것은 아니다.

첫 Windows 단위 run 47067018146의 9 PASS/2 FAIL은 8.3 임시 경로 canonicalization 문제였다. 최소 수정 후 47067359262에서 11 PASS, 추가 보호 검사 후 최종 13 PASS. 기존 기능 전체 QA/OAuth 실연동은 반복하지 않았다.

## 단 한 번 생성한 새 MSIX

- Source: `ff507430f757164c95d65ea765d406b419de0eca`
- Identity: `BogunonDesk.StoreNoFinanceTrial`
- Publisher: `CN=BOGUNON-PRIVATE-QA`
- Version: `2.0.16.0`, x64, 아직 실제 Store 신원 아님
- 원본 unsigned MSIX: **264498172 bytes**
- SHA-256: `B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00`
- MakeAppx 검증/해제 후 279개 파일 hash 일치 PASS.
- [암호화 package artifact 15701181049](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47068612668/artifacts/15701181049)
- artifact ZIP: 264583757 bytes, SHA-256 `c322c903866968ba18c6c3ee271c62eac1606c1dbcaf5b348b52dbac6c12913a`
- 만료: 2027-01-02 08:44:15 UTC.
- 기존 BOGC01 AES-256-GCM 암호화와 roundtrip 검증 후 보존. 평문 MSIX·인증 설정·암호는 공개 artifact에 업로드하지 않았다.

빌드 run 자체의 최종 상태는 최초 native picker QA 실패 때문에 failure다. **빌드/패키징 성공과 초기 GUI 실패를 구분한다.** 이후 동일 암호화 artifact를 받아 2-pass 복호화와 고정 해시 검증만 수행했으며 재빌드/재패키징하지 않았다.

## 실제 설치된 Windows UI 백업·제거·재설치·복원

최종 [Windows Actions 47071236306 — SUCCESS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47071236306)

환경: GitHub hosted 일회성 **Windows Server 2025 x64**, 실제 Appx 등록과 설치된 Electron 실행. Windows 11 사용자 PC 결과로 표현하지 않는다. RAM Guardian 및 기존 등록/프로필 부재 사전조건 확인. 일반 사용자/학교 PC 인증서 저장소는 변경하지 않았다.

원본은 보존하고 Publisher와 일치하는 일회성 테스트 인증서로 QA 사본만 서명했다.
- signed copy: 264494071 bytes
- SHA-256: `4B662046E76BD5B39F6EF40D42356EE64DF1311E3B283429F6FA5510823F5922`
- QA 서명은 정식 Store 서명이 아니다.

| 실제 실행 항목 | 판정 |
|---|---|
| Add-AppxPackage 설치, 실제 package identity | PASS |
| Store 전용 기본 프로필 사용 및 일반판 비간섭 | PASS |
| 합성 일정 1건 생성 | PASS |
| 설정 UI 암호 입력·실제 Windows 저장 dialog로 외부 암호화 백업 | PASS |
| 암호문에서 합성 제목/암호 평문 부재 | PASS |
| 정상 종료 → QA 패키지 제거 | PASS |
| 제거 후 외부 백업 hash 불변 | PASS |
| 동일 signed MSIX 재설치, 새 프로필 일정 0건 | PASS |
| 실제 Windows 열기 dialog → 검토 → Main 확인창 승인 | PASS |
| 종료 flush → 복원 → 자동 재실행 | PASS |
| 일정 전체 값(UTC timestamp 포함) 원본 일치 | PASS |
| 변조 백업 선택 → 오류 → 기존 일정 문서 불변 | PASS |
| 최종 정상 종료 및 QA 프로세스 0개 | PASS |
| QA 앱 등록·인증서/개인키·신뢰·호환 세션 정리 | PASS |

합성 외부 백업: 2742 bytes, SHA-256 `90EE2CD936D35B5F53D8279AD32B9793671DE4574C8FF46DA09222E167C249DB`.
백업 파일·암호·복호화 프로필은 증거 artifact에 포함하지 않고 private 임시 자원으로 정리했다.

[스크린샷/결과 JSON 증거 15702176686](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47071236306/artifacts/15702176686):
- 10 files, ZIP 320431 bytes
- SHA-256 `2fc5252352145bf2cdd389dcb0a55755c8c51e6db4733e9302c91ad02b98a9bc`
- backup-export.png, 복원 검토/확인 및 손상 거부 화면, 결과/정리 JSON 포함.

### 자동화에서 발견한 문제와 처리

첫 native 파일명 UIA 조회는 실패했고, Unicode/실제 dialog 계층 탐색 보완으로도 파일명 컨트롤이 노출되지 않았다. 세 번째 방식에서 **제목과 handle을 정확히 확인한 실제 dialog만 전경으로 확인하고 키보드로 파일 경로 입력**하여 해결했다. 임의 창/강제 클릭/검증 우회를 하지 않았다.

47070435113에서는 export 및 제거·재설치까지 PASS했으나 재설치 후 React 준비 전 settings 이벤트를 보낸 QA boot race로 restore 진입이 실패했다. controller에서 app-shell/React 준비를 기다리도록 수정한 뒤 최종 run에서 실제 open dialog와 전체 복원까지 PASS했다. 이 변경은 QA 전용이며 제품 패키지를 다시 만들지 않았다. 중간 실패 run/log는 삭제하지 않았다.

## 남은 제한 / 출시 차단

- 실제 다른 버전 MSIX 인플레이스 업데이트: **NOT RUN**. 적법한 이전 버전 쌍이 없으며 새 버전을 임의 생성하지 않았다.
- 실제 Store identity/서명/심사·제출·공개 배포: **NOT RUN**. main/integration 변경 없음.
- 새 백업 기능의 Windows 11 x64/ARM64 수동 UX, 여러 PC/다중 모니터, OS DPI: **NOT RUN**.
- v1의 10개 문서 외 자료는 별도 보관 필요. 전체 작업 환경/프로젝트 복구 완료로 안내하지 않는다.
- NTFS 외 목적지(특히 exFAT) 지원은 보장하지 않는다. 암호를 잃으면 복구할 수 없다.
- 실제 Google/BOGUNON 서버 기능은 이 작업에서 재시험하지 않았다. 인증 저장소는 백업하지 않으며 재설치 후 재로그인이 필요할 수 있다.
- 일반판 Finance/운영 데이터·실학교 정보·Google OAuth 설정/운영 DB는 변경하지 않았다.

**CLOUD DONE:** Store 전용 암호화 백업/복원 구현, 집중 검사, 단일 MSIX 생성, 실제 설치·제거·재설치·복원/손상 보호 Windows QA, 증거 보존.
**LOCAL QA REQUIRED:** 사용자 PC에서 원하는 외부 저장 매체와 암호 관리·v1 제외 자료 별도 보관에 대한 최종 사용성 확인.
**BLOCKED:** 실제 Store 출시 신원/제출과 미검증 실제 버전 업데이트는 이번 작업의 완료로 간주하지 않는다.
