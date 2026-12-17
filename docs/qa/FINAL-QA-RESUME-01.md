# FINAL-QA-RESUME-01

배포 판정 **HOLD**. 기능 기준은 `d74d668f816ae6c9c7bfd3cfb2ba3db579a4dffa`이며, Windows runner에 전달한 빌드 경로 통합 소스는 `34c97c3f687dd3e7e44a10c75d27c3ad1b9d37f8`이다.

## 학교 PC와 출력 경로

- 시작 표본 C: 22.00 GiB, F: 115.10 GiB, 가용 RAM 1.52 GiB. 이후 표본 2.06 GiB. 메모리 사용 상위는 Chrome, ChatGPT, Codex, ASDSvc였다. 실행 중인 앱을 유지했다.
- GC-09의 루트 Vite 및 Electron의 Renderer·Account·Instructor Vite에 캐시 경로를 연결했다. 공개 npm build 및 Windows Electron package 스크립트는 Guardian을 호출한다. Native CLI 5개의 산출물 읽기 위치는 Guardian Cargo 경로를 사용하며 CI에서는 기존 crate-local 위치를 사용한다.
- 실제 학교 PC에서 Guardian 자식 프로세스의 TEMP/TMP, Vite, Cargo, npm 및 Electron 캐시 경로가 모두 F:의 `integration-dock-01-9d152e1fee35` 하위인지 확인했다. `build`, `dist`, `release-electron-p0` junction의 실제 대상도 같은 F: 작업공간이다.
- 로컬 Guardian·Dock 경량 검사 **20 PASS**. Dock 검사는 정적 실행 경로 검사다. 기존 내부 스크립트의 직접 실행과 수동 ASAR/특수 QA에는 Guardian을 명시적으로 적용해야 한다. 전체 패키징의 실측 출력은 NOT RUN이다.

## Windows 검증

[첫 Windows Actions 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46770424305)은 Electron 타입 검사 및 Guardian·Dock을 통과했다. 집중 검사 80건 중 56건 PASS, updater 24건은 필수 `UPDATE_QA_TEMP` 누락으로 실패했고, 후속 빌드는 건너뛰었다. 워크플로에 runner 전용 임시 경로와 제한 ASAR 검사를 추가했다. 제품 코드는 그대로다.

[재실행 46770760024](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46770760024)의 소스는 `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`다.

재실행 **PASS**. Electron Main·Renderer·tests TypeScript, Guardian·Dock 20건, Google Calendar·updater 80건, Electron production build, 제한 ASAR 런타임 목록 4건이 통과했다. ASAR는 빌더 파일 선택 규칙을 적용한 테스트 보관본이다.

설치형·Portable 전체 패키징, 실행본 Windows GUI, 운영 설치, 실제 OAuth 및 사용자 일정 변경은 NOT RUN이다. Windows 검증 실행본을 확보한 후 Dock의 승인 주소·Explorer·메모 복원, GC-09 달력 편집·오프라인 복귀, 업데이트 카드의 다운로드 지속 및 설치 취소·무결성 차단을 확인한다. 공개 OAuth와 릴리스 승인은 별도 게이트다.

QA 기록은 `codex/integration-final-qa-01`에 보존한다. 이 문서 커밋의 부모가 Windows runner에서 검증한 소스이며, 게시 후 로컬·원격 HEAD와 upstream 대비 0/0을 확인한다.
