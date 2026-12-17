# INTEGRATION-FINAL-QA-01

최종 제품 Source SHA `d74d668f816ae6c9c7bfd3cfb2ba3db579a4dffa`. 판정 **CONDITIONAL**. 공개 릴리스 및 운영 설치는 **HOLD**다.

## 2026-12-01 KST Guardian 사전 점검

| 항목 | 관측 |
| --- | --- |
| C: | 4.65–4.66 GiB, 최소 10 GiB 미달 |
| F: | 115.10 GiB, 최소 30 GiB 충족 |
| 가용 RAM | 0.53 GiB, 경량 검사 0.75 GiB 미달 |
| 메모리 상태 | commit 여유 10.71 GiB, 순간 페이지 값 2467/s |
| 프로세스 | Electron 12개. 점검 표본에서 Cargo·rustc·Vitest 없음. 기존 실행본의 제품 SHA와 QA 프로필은 미검증 |
| 경로 | Guardian 루트는 F: build-cache. 이 worktree의 build/dist/release-electron-p0 연결과 node_modules는 확인되지 않았다. 현재 쉘 TEMP/TMP는 C:, Cargo/npm/Electron 캐시 override는 미설정 |

PowerShell Guardian은 UnitTest HOLD를 반환했다. 신규 빌드 출력은 생성하지 않았다. 기존 Electron 프로세스는 유지했다.

## 2026-12-02 KST 재점검

- C: **7.44 GiB**, F: **115.10 GiB**. C:는 전일 4.65 GiB보다 약 2.79 GiB 회복했으며, 최소 10 GiB까지 약 2.56 GiB 남았다.
- PowerShell Guardian 가용 RAM **0.37 GiB**, 별도 빠른 표본 **0.18 GiB**, commit 여유 **14.66 GiB**. UnitTest **HOLD**. 이번 프로세스 이름 조회에서 Electron·Cargo·rustc·Vitest가 검출되지 않았다. 다른 이름으로 실행되는 앱의 상태는 확인되지 않았다.
- Guardian 루트는 F:로 설정되어 있다. 작업공간의 build/dist/release-electron-p0 및 node_modules는 목록에 없으며, 현재 셸 TEMP/TMP는 C:이고 npm·Electron 캐시 override는 미설정이다. 보호 빌드 경로의 실제 연결은 여전히 미검증이다.
- 원격 제품 기준과 기존 QA 체크포인트 일치 확인, `git diff --check d74d668 HEAD` PASS. 제품 수정 없음. TypeScript·집중 테스트·빌드·Windows GUI·설치형 및 Portable은 계속 **NOT RUN**이다. 전체 판정 **CONDITIONAL**, 배포 **HOLD**.

## 실행 결과

| 영역 | 상태 및 근거 |
| --- | --- |
| Git 계보·범위 | PASS. 로컬·원격 후보 일치, GC-09 `efc3c98` 직계 조상 확인. 이후 감사, Guardian, Dock, 업데이트 카드 커밋을 파일 단위로 확인 |
| 정적 검사 | PASS. `git diff --check efc3c98 HEAD` 및 `node --check`로 Main 진입점, Desktop Surface controller, updater service, Palette preload, 업데이트 protocol 5개 검사 |
| TypeScript, Guardian·Dock·Calendar·updater 집중 테스트 | NOT RUN. RAM 게이트 미충족. 구문 검사는 타입 검사와 동작 검증을 대체하지 않는다 |
| Renderer/Main 빌드 | NOT RUN. C: 및 RAM 미달, 전체 F: 경로 연결 미검증 |
| Dock Windows GUI | NOT RUN. 홈·BOGUNON·폴더·메모·업무 도구·설정·전체 일정·명시적 Workspace, 정렬·오류·포커스·복원 확인 필요 |
| Google Calendar Windows GUI | NOT RUN. 월간 위젯·소형 패널·오늘 집계·월 이동·표시 설정·반복 일정·오프라인 복귀·연결 해제·배치 확인 필요. 전용 QA 데이터로만 편집 |
| 업데이트 카드 Windows GUI | NOT RUN. 발견·다운로드·숨기기·취소·재시도·설치 동의 취소, 포커스·DPI·모니터 변경·동시 사용 확인 필요. 합성 데이터로 서명·변조·중복·미저장 원고 차단 확인 필요 |
| 설치형·Portable 및 제한 ASAR | NOT RUN. OAuth 설정 공급, DPAPI 복원, 격리 사용자 경로, Palette 및 저장 지속성 확인 필요. 소스에서 Portable 업데이트 비활성 조건만 확인 |

## 발견 사항과 릴리스 게이트

- BOGUNON Dock은 소스에 고정된 기존 웹 origin을 사용한다. 사용자별 승인 주소와의 일치는 미확인이다. 주소 차이는 격리 GUI에서 기록한다.
- 최종 후보에서 동적으로 재현된 결함은 아직 없다. 이번 QA 브랜치는 문서 체크포인트이며 제품 코드 수정은 없다.
- 보호된 F: 빌드 경로와 Guardian 조건을 충족한 뒤 타입 검사 → 집중 테스트 → 보호 빌드 → Windows GUI 및 설치형·Portable 순서로 진행한다. 실제 운영 설치와 공개 릴리스는 별도 승인 대상이다.
- 공개 OAuth는 제품용 Desktop 클라이언트 및 설정 공급, 개인정보처리방침, 브랜드·범위 검증, Testing 제한 해소와 설치형·Portable 재인증 확인이 남아 있다.
- `codex/integration-final-qa-01`의 원격 HEAD는 이 문서를 포함한 커밋이다. 게시 후 upstream 0/0, 작업 트리 clean 및 원격 main을 확인한다. 게시 대상은 이 문서 한 건이다. 전문 보안 scanner는 NOT RUN이다.
