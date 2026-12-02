# WINDOWS-PRODUCT-QA-01

배포 **HOLD**. 후보 패키징과 GUI 결과는 각각 기록한다.

- 후보 Source SHA `1d2069bd7d5379e16b2c6305d06d95e5f049dae2` 및 인계 HEAD `f8a4d939c78af966e08aaa8cacfc7961e287293a`의 차이는 `docs/qa/FINAL-QA-RESUME-01.md` 한 건이다.
- [기존 Windows CI](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46770760024)에서 해당 Source SHA의 타입 검사, 집중 검사 및 제한 ASAR 검사를 통과했다. 기존 검증 세트는 반복하지 않는다.
- [Windows 후보 패키징](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46771509403)은 고정 Source SHA를 체크아웃하여 x64 NSIS·Portable, 내장 SHA·버전 및 파일 SHA-256을 확인한다. 산출물은 Actions artifact 목적이다.
- 사전 표본 C: 22.00 GiB, F: 115.10 GiB, RAM 2.17 GiB. Windows 전체 패키징을 GitHub runner로 보냈다.

## 현장 검증

| 범위 | 상태 |
| --- | --- |
| NSIS·Portable 파일 및 해시 | PASS. 기존 Actions 실행 성공 및 F:에 내려받은 두 EXE의 바이트 수와 SHA-256 확인 |
| Dock | NOT RUN. 홈, 승인 주소, Explorer·저장 순서, 메모 복원, 설정·도구·일정, 패널 포커스 검증 필요 |
| Google Calendar | NOT RUN. 합성 위젯 표시와 실제 QA 캘린더 검증을 구분한다. 패키지에는 OAuth 설정을 포함하지 않는다. 패키지의 제품 설정 공급 계약을 사용하며 QA용 unpackaged 환경변수는 패키지에서 지원되지 않는다 |
| 업데이트 카드 | NOT RUN. 작은 화면·DPI·혼합 모니터, 진행률·숨김·취소, 설치 동의 및 서명·변조 fixture 확인 필요 |
| 실제 설치·배포 | NOT RUN / HOLD |

Portable 실행 전 F:에 별도 RUNNER_TEMP, QA 루트와 고유 실행 ID를 할당한다. `ELECTRON_P0_QA_PROFILE=1`, `ELECTRON_P0_QA_ROOT`, `ELECTRON_P0_TEST_RUN`를 사용하고 운영 프로필과 경로가 분리된 뒤 실행한다. Portable은 자동 업데이트 비활성 조건이 있으므로 updater 동작은 별도의 격리 fixture에서 확인한다. BOGUNON 목적지는 승인 주소와 비교하고 차이를 기록한다.

이번 변경은 패키징 워크플로 및 QA 기록이다. 공개 OAuth 승인, 실제 Windows GUI 결과, 패키징 산출물 검증이 출시 전에 필요하다.

## 실행 46771509403 후속 검증

패키징, runner 내장 SHA 확인, 업로드 모두 PASS. 기존 실행을 사용했다. 두 파일은 beta.16 x64이며 로컬 해시와 runner 매니페스트 및 SHA256SUMS가 일치했다.

| 파일 | 바이트 | SHA-256 |
| --- | ---: | --- |
| Portable | 196070464 | `8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92` |
| NSIS | 214973015 | `7FE84F31DB4F94439B3A4CA6E76CB9B820AE6AA3163DD3B8B56BD6E89793CA7A` |

Portable 실행 전 C: 21.70 GiB, F: 114.33 GiB, RAM 1.51 GiB로 기준 충족. F: 전용 QA 프로필에서 Portable 프로세스와 응답 중인 BOGUNON DESK 창 핸들을 확인했다. 압축 해제된 실제 Portable의 app.asar에서 `build-meta.json`을 읽어 Source SHA `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`, dirty=false를 독립 확인했다. NSIS는 설치하지 않았으며 내장 SHA 근거는 같은 runner의 공통 app.asar 확인이다.

GUI는 **NOT RUN**. Windows Computer Use의 `list_windows`가 초기 호출·재시도·세션 재초기화 후에도 시간 초과했다. 창 핸들 확인은 시작 검증 범위다. Dock·Google Calendar·업데이트 카드 화면 및 상호작용 증거는 확보하지 못했다. Portable QA 실행은 운영 프로필과 분리되었으며 종료 확인은 하지 않았다. 전체 판정 **CONDITIONAL**, 배포 **HOLD**.
