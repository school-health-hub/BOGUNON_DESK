# BETA25-SUDARI-UX-01 · 독립 후보 동결

- fix/beta25-sudari-menu 기준 e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6 (공개 beta.24)
- 제품 변경 마지막 커밋 976e5e261c7f8bcda856c80203cc3e14b09d3a7f
- Windows 검수 df7fc67ad22c78459d8af387369ad48357834374 · [Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49580385646)
- [화면 PNG 및 steps.json](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49580385646/artifacts/16900255298) · 2027-01-14T15:48:05Z 만료 · SHA-256 8630430485825a2e99a7d2dc105adb8e2d671b96d1060f897485ec53aaf9e2bd

## 통합 범위
Sudari.tsx 우클릭 항목과 구분선, sudari.css 메뉴 스타일, placement.ts 메뉴 전용 배치, SkillPanel.tsx 지원 스킬 표시만 반영한다. 기존 실행기, 대화창, 스킬 데이터와 실행 기록은 유지한다. 물품관리 후보는 별도 보존한다.

## Windows 2025 PASS
격리된 beta.24 NSIS 설치 호스트에 후보 Renderer를 적용하고 외부 통신을 차단했다. Renderer build, typecheck, 9개 파일 45건 통과. 초기 모의 배치 실패는 좌표 보정으로 해결했고 새 프로필의 수다리 사용 동의 및 비동기 저장 대기를 검수기에 반영했다.

768×720 작업 영역, 100%에서 메뉴 (8,150) 260×369, 세로 스크롤 0. 순서 및 4·8번째 뒤 구분선 확인. 좌클릭 입력·전송·빠른 요청 표시 및 설정 스킬 7개 확인.
- 오늘의 보건업무, 통합 캘린더, 공문 캡처로 업무 생성 화면 진입과 DESK 열기 후 Palette 표시 확인
- 알림 30분 중지 및 복귀, 숨김과 복원, 환경설정, 업데이트 안내 패널 확인
- 프로그램 종료 코드 0

## 제한
100~200%와 화면 모서리는 좌표 모의 검사다. 실제 다중 모니터·시스템 고배율, 실계정 AI, 운영 업데이트 조회와 공식 beta.25 설치본은 NOT RUN. DESK17과 이음오피스 실행은 HOLD. 출시 및 통합은 별도 승인 대상이다.
