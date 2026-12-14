# B19-FINAL-INT — beta.19 최종 통합

## 소스 provenance

| 구분 | 고정 SHA |
|---|---|
| 기존 통합 | `ffbe1addd2c64b4c5d580d03404727e88602a415` |
| 기존 RC 내장 Source | `7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356` |
| 통합 Base / 보호 RC | `fa48787c59628cdc9383c8002dbe614e435b3523` |
| SUDARI-UX-02 제품 / 보존 | `1c1216e230f2e7a756c6604db452cc0ceb3c4c60` / `1cb43271df76393865712d09468459bf9a0458f5` |
| WORKSPACE-UX-01 제품 / 보존 | `a4569ee0e68491806c5b72a52613e31aaa9a7c5c` / `95fb774941a41163c253c4bd126a7aa24db648a0` |
| AUTO-QA-01 | `03209da72e54764501bfcf6e83add732237a284a` |

## 제품 변경 및 충돌 검토

제품 커밋을 순서대로 적용했다. Git은 겹친 세 파일을 자동 적용했고, 아래 동작을 양쪽 제품 기준과 줄 단위로 대조했다.

- `desktop-surface-controller.ts`에서 수다리 권한 경계, Palette Only 전환과 복귀, 폭 저장 및 모니터별 재배치를 유지했다. 일반 Dashboard를 띄우던 기존 Palette IPC는 설정·업무 창의 닫기 보호와 Palette 복귀를 처리한다.
- `main.mts`에서 기존 LOW 창의 assistant wiring, Main에서 조립하는 제한된 알림 projection, 폭 IPC의 송신자와 인수 검증, 트레이·중복 실행 복귀 및 시작 오류의 보호된 종료를 유지했다.
- `preload.cts`에서 기존 업무 창의 제한된 폭 설정 호출과 수다리 측 계약을 공존시켰다. Palette에는 기존 전용 preload를 유지했다.
- Palette 홈과 오류 화면에서 일반 Dashboard로 진입하던 기존 경로를 정리했다. 내부 Dashboard와 설정·도구 호스트는 유지했다.
- 독립 QA 보고서, 증거 ZIP과 Chromium 도식 캡처는 원래 브랜치에서 보존했다. 통합 자동 검수에는 기존 AUTO-QA 실행기, 수다리 합성 Host, 새로 통합된 제품의 Palette 창 측정기를 사용한다.

보호 RC와 비교해 패키지 버전·builder 설정, 업데이트 서명·피드 설정, Google Calendar Main, BOGUNON Account Vault, AiSafetyAuthority, 학교 공동업무·DESK17 Source 및 기존 PNG 이미지의 바이트 차이가 없다. Calendar OAuth Scope 구현은 기존 승인 심사 Source와 일치한다. 승인 통합 제품 SHA는 RC 패키징 Source의 조상이므로 재병합하지 않았다.

## 검수 경계

Cloud Linux에서 RAM 약 16 GiB 가용, 디스크 약 29 GiB 여유를 확인했다. Cloud 로컬에서 SheetJS 고정 버전 다운로드가 CDN 403으로 거절되어 npm 잠금 파일을 유지한 채 GitHub Actions Ubuntu 24.04 / Node 24.22.3 환경을 사용했다. 운영 계정, OAuth 시크릿, 실제 AI, 운영 DB를 이 검수에 사용하지 않았다.

첫 실행에서 독립 검수에 이미 기록된 생활기록부 native fixture 부재와 외부 전송 HOLD 기대값, 동결 UI와 다른 기존 Calendar 셀 테스트 및 업데이트 문구 기대값이 드러났다. 업데이트 UI 검사는 AUTO-QA-01의 확정 계약을 가져왔다. Calendar는 기존 셀 검사의 실패 이력을 보존하고 통합 영향의 일정 UI·Google 계약으로 집중했다. 생활기록부는 로컬 입력·승인·권한 보호를 집중 검수하며 native 전체는 별도 판정한다. 두 번째 실행에서 Palette 종료 브리지의 선택 타입 오류를 확인하고 선택 호출로 수정했다.

- [첫 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49207706360)
- [두 번째 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49207930680)

## 제품 Source와 증거

제품 변경을 포함한 마지막 커밋은 `582ffe319b3b03c6266d92c2128ec4ade6ad8f21`이다. 이후 검수 도구와 보고서는 별도 커밋으로 관리한다. 제품 후보의 Main·Renderer 타입 검사, 제품 build, 보호 입력 검사, C01 및 집중 회귀 결과를 GitHub Actions에 보존했다. WORKSPACE-UX-01에서 보고된 Node 24 BodyInit 문제는 고정 의존성의 Ubuntu 빌드에서 재현되지 않았다.

실제 Linux Electron 제품 창에서 legacy 모드가 Palette로 전환되는지 확인했다. Compact·Standard·Wide·Full의 창 폭과 실제 Modern Rose CSS 그리드 폭을 각각 비교했다. 25% 아이콘 보호 상한과 사용자 프로필 보존, 폭 초기화, 일반 Dashboard 진입 방지를 함께 검증했다. 창 캡처와 측정 JSON은 [제품 Source 검수 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49208441920/artifacts/16715369268)에 있다. 해당 실행의 수다리 합성 Host 단계는 실패로 남아 있다.

[기존 AUTO-QA-01 공식 검수 결과](https://github.com/school-health-hub/BOGUNON_DESK/blob/03209da72e54764501bfcf6e83add732237a284a/docs/qa/AUTO-QA-01-RESULTS.md)의 결과는 각 고정 후보와 검수 범위에 귀속한다.

- [제품 Source 전체 변경 파일](https://github.com/school-health-hub/BOGUNON_DESK/compare/fa48787c59628cdc9383c8002dbe614e435b3523...582ffe319b3b03c6266d92c2128ec4ade6ad8f21)
- [변경 진단 및 의존성 확인](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49208683560). 독립 Host 빌드가 제품 잠금 파일에 없는 `esbuild`를 참조한 원인을 확인했다. 기존 CI의 Vite SSR 방식으로 전환했다.

## 최종 판정

검수한 HEAD는 `89de8311d373736c91ad45fe690c7cac295bdee1`이다. 제품 Source와의 차이는 QA 도구에 한정된다. 보고서와 인계 문서 커밋은 제품 빌드 입력을 바꾸지 않는다.

| 검수 | 판정 | 범위 |
|---|---|---|
| Main·Renderer TypeScript, 제품 Electron build, 보호 입력 | PASS | 기존 고정 의존성, 생성된 수다리 CJS, Palette preload 및 OAuth QA 분리 확인 |
| AUTO-QA-01 및 후보 회귀 | PASS | Desktop Surface, Dock·Launcher, 사용자 설정, Palette Only, 수다리, 계정·동기화, 로컬·Google 일정, 업데이트 및 종료 보호 |
| C01 / Common AI Safety | PASS | 빌드 산출물의 C01 코디네이터와 배선, 합성 권한·미저장 입력 보호 |
| Linux Electron 제품 Palette | PASS | legacy mode 전환, 프리셋 실제 창·그리드 폭, 프로필 보존 및 폭 초기화 |
| 수다리 Linux Electron 합성 Host | PASS | 단일 입력, 메신저 문구와 복사, 결과·재시도·취소·오류, 인접 화면 캡처 및 다른 업무 창의 미저장 보호 |
| 생활기록부 도우미 | PARTIAL | 로컬 UI와 IPC·개인정보·승인 경계 집중 검사 PASS. 모든 문서 형식의 native 종단은 이번 후보에서 미실행 |
| 기존 Google Calendar 승인 계약 | PASS | 승인 OAuth Source, 별도 계정·Vault, 일정 계약 회귀. 새 Windows 패키지 내장 설정과 실제 동의는 별도 단계 |
| Windows Native, 실제 AI·Google 계정, 실제 업데이트 | NOT RUN | 최종 Windows 실행본과 별도 승인 필요. OS DPI·작업표시줄·물리 다중 모니터 포함 |

[최종 Actions 성공](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49208737595) · [실행 화면·창 측정·검수 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49208737595/artifacts/16716245610). Artifact 만료는 2027-01-13 12:58 KST이며 GitHub ZIP digest는 `sha256:c400faf6c2a03715ec27688b80e9b3c3b4cae16c3eb4f5bd2a93783e8a58b6b6`다. 이 Cloud의 Artifact 다운로드는 저장소 서버 403으로 제한되어 ZIP의 별도 재다운로드 검사는 하지 못했다. CI 실행 및 업로드 결과와 GitHub 등록 무결성 기록을 보존했다.

**B19-RELEASE-RC 준비 완료, 별도 승인 대기.** 기존 `integration/beta19` 및 `release/beta19-rc01`의 원격 HEAD를 보존했다. 새 Windows 패키징, 운영 변경 및 공개 출시는 HOLD다.
