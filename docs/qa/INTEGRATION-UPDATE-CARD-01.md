# INTEGRATION-UPDATE-CARD-01

판정 **CONDITIONAL**. 소스 정적 검사 PASS, 실제 실행과 Windows GUI NOT RUN.

기준 Dock SHA `882da8f943a33d47ff4c5f76ba48eea3e0e13295`, GC-09 원본 `efc3c983ab09e5fe565c5f49b79b5344bf9006ab`. 제품 후보는 원격 `codex/integration-update-card-01`의 이 문서를 포함한 HEAD다. 출시는 HOLD다.

## 카드와 상태

기존 504×400 중앙 업데이트 창의 Renderer와 제한 IPC를 재사용한다. 새 창은 Dock이 표시되는 모니터의 작업 영역 우측 하단에 최대 376×420 DIP로 배치한다. 작은 작업 영역에서는 제한하고, Dock 모니터가 없을 때는 기존 Workspace의 모니터를 기준으로 삼는다. 디스플레이 연결·분리·메트릭 변경 및 명시적 재열기 시 배치를 다시 계산한다. 자동 알림은 비활성 표시, 트레이·알림 클릭은 명시적 열기다. 설치 승인 창은 기존 카드 안에서 열며 일반 Workspace를 표시하지 않는다.

- 최신 또는 확인 중에는 기존 버전과 상태 안내를 표시한다.
- 발견 시 실제 새 버전, 릴리스 노트 발췌 최대 세 건, 업데이트 받기·나중에 하기·상세 보기를 제공한다. 트레이와 알림 클릭은 카드를 연다.
- 다운로드 중에는 파일에 기록한 바이트 수, 서명된 매니페스트 크기, 실제 진행률을 사용한다. 평균 전송 속도는 스트림 측정이 1초 이상 누적된 경우 표시한다. 계속 작업 또는 Escape로 카드를 닫아도 다운로드는 계속되며, 다운로드 취소는 기존 취소 IPC를 호출한다.
- 다운로드 완료는 기존 무결성 검증을 완료한 ready 상태를 사용한다. 설치 가능 상태에서만 설치 버튼을 표시한다. 기존 SurfaceDialog의 취소 초기 포커스와 저장 완료 후 명시 승인 경로를 재사용한다.
- 오류는 기존 updater 메시지와 확인 재시도 및 닫기를 사용한다.

## 변경 범위와 보호

`main/main.mts`는 표시와 배치, `desktop-surface-controller.ts`는 Dock 모니터 조회, `update-protocol.ts`와 `main/update-service.ts`는 진행 상태 공급, `renderer/update/{main.tsx,update.css}`는 카드 표시를 담당한다. Dock 실행 분기와 Google Calendar·메모·위젯 설정 파일은 변경 범위 밖이다. 서명 및 만료 검사, 크기·SHA-256, sender 검사, 설치 요청 중복 차단, 사용자 동의, 저장 실패·취소, 설치 직전 재검증 및 종료 순서는 기존 코드 경로를 유지한다. 배포 채널과 운영 Release에 대한 변경은 없다.

## 검증 및 인계

- Guardian 실측 C: 11.41 GiB, F: 115.10 GiB, 가용 RAM 0.54 GiB, commit 여유 11.12 GiB, Electron 프로세스 12개. 경량 검사 기준 0.75 GiB에 미달했다.
- `git diff --check`와 Node `--check`로 변경된 Main 파일 세 건 구문 검사 PASS. 이 검사는 TypeScript 타입 검사와 실행 검증을 대체하지 않는다.
- TypeScript, updater 집중 런타임, 빌드·패키징, 실제 Windows GUI 및 캡처 NOT RUN. 이 브랜치의 안심 검증 항목에는 합성 서명 위조·파일 변조·중복 설치·승인 취소·원고 저장 실패·비정상 IPC가 포함된다.
- 최종 Windows 후보에서 발견·수동 다운로드·숨기기·재열기·취소·설치 확인·오류를 검증한다. 작은 화면·125% DPI·혼합 DPI·모니터 분리, Dock 및 GC-09 소형 일정 패널과의 동시 조작, 포커스 복귀를 함께 확인한다. 설치형과 Portable은 업데이트 지원 상태를 각각 확인한다.
- 원격 게시 후 후보 SHA와 upstream 0/0은 `git ls-remote --heads origin codex/integration-update-card-01`와 `git rev-list --left-right --count HEAD...@{upstream}`로 확인한다. 공개 게시 범위는 소스와 이 문서다. 일반 비밀값 패턴을 확인하며 전문 scanner는 NOT RUN이다.
