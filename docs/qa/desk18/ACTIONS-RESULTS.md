# DESK18 최종 자동 검수 및 인계

독립 개발 후보와 GitHub Actions 검수: **PASS**. 운영 반영: **HOLD**.

| 대상 | 검수한 소스 | 결과 | 공식 실행 |
|---|---|---|---|
| DESK | `3ebeea841a259eba525e182bc1b0fa38a584c7ed` | **PASS** — 79건, renderer typecheck, 격리 DB, 기본 및 실제 Electron renderer build | [49527465808](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49527465808) |
| WEB | `763e1c528ac9e088fa8fc807927c73619be96417` | **PASS** — 42건, donor/운영 SQL hash, SDK, lint, typecheck, Next build | [49527916350](https://github.com/sungandi86-max/bogunon/actions/runs/49527916350) |

- [DESK 초안 PR #38](https://github.com/school-health-hub/BOGUNON_DESK/pull/38): beta.23 Source 기준 독립 개발. main/운영 Release 변경 없음.
- [WEB 초안 PR #15](https://github.com/sungandi86-max/bogunon/pull/15): 기존 공동 물품 클라이언트/원장 재사용. 운영 배포 없음.
- 결과 문서만 추가한 후속 커밋은 `[skip ci]`로 표시했다. 위 소스 커밋에 실행된 공식 결과를 문서 커밋에서 실행된 결과로 바꾸어 표시하지 않는다.

## 검수 범위

XLSX·XLS(BIFF8)·CSV 실제 생성 파일, 열 인식/연결 모델, 오류·중복·기존 재고 보호, 동일 파일/요청 재시도, 알림 3유형 묶음과 해결 반영, 늦은 응답/로그아웃 격리, 개인 할 일·메모 비변경, 기존 Purchase 도메인·세션·정산·CSV 회귀, 명시적 학교 확인과 최소 품목 전달, 예정 등록 시 재고 불변, 수량 수정 입고, 동시/중복 입고 방지, 취소 보호, 강사 기존 명시적 사용 권한, 교사 공동 원장 조회 반영, 메뉴/이전 의약품 링크, 학교 설정 팝업을 검수했다. DB는 합성 자료를 넣은 일회성 격리 PostgreSQL만 사용했다.

선행 DESK 화면 기대 4건과 추가 WEB 링크 테스트의 홈 전용 선택자 실패는 현재 UI 흐름에 맞게 고친 뒤 위 최종 실행에서 모두 통과했다. WEB lint는 기존 unused import 경고 2개, 오류 0개다. DESK에 별도 lint 명령은 없어 noUnused를 포함한 TypeScript 검수와 diff-check를 사용했다.

## 남은 구분

- **PARTIAL**: 운영 schema/역할/closure manifest에 맞춘 CLOSED 설치 패키지는 별도 검토가 필요하다. 개발 SQL은 isolated guard가 있으며 운영 실행용이 아니다.
- **NOT RUN**: 실학교 자료, 실제 사용자 계정, 운영 DB 변경, Windows 설치·패키징, 실제 모바일/Windows GUI 검수, Production 배포, Release·업데이트 송출.
- 초기 SheetJS 네트워크 **BLOCKED**는 사용자가 게시한 환경 허용 정책을 현재 인스턴스에 적용하여 해소했다. 기존 패키지 버전/lockfile을 교체하지 않았다.
- 상세 재사용 범위, 파일/행 제한, 수량 0 비고 처리, 운영 전 필요한 사항은 `docs/DESK18-INTEGRATION.md`를 참고한다.

이 파일은 전체 통합 설계방 제출용 인계 자료다. 다른 대화방으로 직접 전송한 것으로 표시하지 않는다.
