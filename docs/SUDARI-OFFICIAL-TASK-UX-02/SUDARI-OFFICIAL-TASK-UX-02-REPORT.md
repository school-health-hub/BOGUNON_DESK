# SUDARI-OFFICIAL-TASK-UX-02 독립 개발 보고서

2026-12-16 · DESK 16 · 판정 PARTIAL

- [beta.24 Base](https://github.com/school-health-hub/BOGUNON_DESK/commit/e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6) e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6
- [제품](https://github.com/school-health-hub/BOGUNON_DESK/commit/54879518ede5c4e9c91d5e9df1db125ca016da5d) 54879518ede5c4e9c91d5e9df1db125ca016da5d
- [집중 QA](https://github.com/school-health-hub/BOGUNON_DESK/commit/a2c8365a6f21174cff463112d1cca33ddd92eed6) a2c8365a6f21174cff463112d1cca33ddd92eed6
- [인계 브랜치](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/sudari-official-task-ux) feature/sudari-official-task-ux
- 최종 인계 커밋은 이 파일을 포함한 브랜치의 제출 시점 HEAD다. 자기 참조를 피하기 위해 전체 SHA와 push 후 비교는 제출 메시지에서 별도로 제공한다.

## 구현과 확인

|단계|판정|관측 결과|
|---|---|---|
|P0|PASS|공개 저장소의 v2.0.0-beta.24 태그와 Base 일치. 18790056d4044e50fefd6aed1e2f05a6488759f7과의 merge-base가 Base다. 로컬·원격 동명 브랜치 없음 확인 후 F:에 새 worktree 생성, 초기 clean 확인.|
|P1|PASS (합성)|원문 날짜, 후보, 사용자 확정, 설명을 분리했다. 2006.12.23.(수)는 자동 보정하지 않고 요일·연도 경고를 표시한다. 경계값 -366/+730일, 윤년, 월말과 모호한 날짜를 검사했다. 원문과 경고 확인 전 저장은 0건이다. 실제 OCR 원인은 UNKNOWN이다.|
|P2|PASS (로컬)|일반 요약과 이미지에서 후보를 먼저 검토한다. 혼합·불명확 동작은 직접 유형 선택이 필요하다. 수행일은 별도 제안이고 일정은 종일이다. 기존 Provider로 Task 묶음과 Event 개별 저장을 분리했다. 혼합 실패·재시도는 합성 단위검사에서 성공 Task 재저장 0건이다.|
|P3|PARTIAL|원본 Task에서 마감과 수행일을 파생했다. 같은 날짜는 한 번 표시한다. 완료 이력은 유지하고 활성 마감과 D-Day에서 제외한다. 경과·오늘·+7/+8 및 수정·삭제, 오늘 업무 부분집합의 미완료 수를 검사했다. 새 달력 상세 버튼과 모든 위젯의 동시 갱신은 실제 Host에서 전 구간 검증하지 않았다.|

실제 Windows Electron 45.2.1 개발 Host가 현재 Main 저장 핸들러와 production preload를 조합하고 제품 React 화면을 렌더링했다. 설치본 전체 실행이나 패키징 검수가 아니다. 합성 원문을 2026-12-23으로 직접 수정한 후 로드한 Task 1건의 dueDate와 details.content가 일치했고 Event는 0건이었다. 다음 후보인 보고회 참석은 2026-12-24 Event로만 저장됐고 앞서 저장한 Task는 그대로였다. [실행 화면](gallery.html)은 창의 실제 콘텐츠 크기 900×680과 1280×800에서 얻었다. 별도 DPI·pageZoom 시험은 NOT RUN이다.

## 검증 기록

- Renderer 및 테스트 TypeScript 진단 0건. 최종 Host용 Main·Preload 및 Vite 빌드 성공. 전체 제품 build는 NOT RUN이다.
- 최초 RED는 공통 모듈이 없어 수집 단계에서 실패했다. 단계마다 독립된 RED 로그를 확보하지 못했다. 21개 파일에서 134건 중 133건이 한 번에 통과했다. 삭제 안내를 못 찾은 local-tasks-ui는 Base와 최종 소스에서 각각 3/3 단독 통과했다. 메모리 압박과 실패의 인과관계는 미확인이다.
- 최종 Host 9건 중 최초 5건, 재검사 3건과 저장 중 종료 1건 통과. results/finalgui, recheck, writecheck의 txt 참조. 소스 SHA 전달, 명시적 마감일 입력, 오류 안내 선택자와 두 번째 저장 완료 대기를 보강했다. C01 세 창 승인 취소·타 창 저장 실패, D01 종료·저장, D02 오류·이미지 실패 후 재시도 포함.
- 별도 기존 Host 2건 FAIL. 이미지 응답 형식 오류 후 p2:ai:generate 성공 기록을 기대하는 검사와 C01 복합 검사 중 재정 화면 ‘수입 등록’ 대기 시간 초과다. 동일한 Base Renderer와 변경 없는 Main/Preload에서 같은 지점으로 재현했다. results/gui.txt와 guibase.txt 참조. 재정용 네이티브 리소스는 제공하지 않았다.
- 별도 SUDARI 메뉴 브랜치의 Compact·설정·비활성화·알림·snooze·history 전체 라이브 회귀, DESK17 실계정 동기화와 실물 OCR은 NOT RUN이다. 보호 파일 해시와 기존 수다리·Skill·work-items 집중 검사를 구분한다.

## 경계와 보존

기존 작업방 fb7f926150a793f1d659cf912649cb43c751cadd의 로컬 3커밋 및 Cargo.toml 수정 보존. worktree 81개와 원격 head 407개를 시작 시 기록했다. refs-start 및 refs-prepush에 주요 ref를 발췌했다. dialog-electron과 desk22-b-win-01의 이동 원인 미확정. 수다리 메뉴, inventory, update, dialog-electron, desk22-document-engine 비교 시 제품·QA 변경 파일 직접 교집합 0건. SkillPanel과 배치, 공문 진입점, 공통 창 종료·달력의 의미상 충돌은 통합 때 재검토한다.

합성 프로필만 사용했다. 전송 차단은 Main fetch에 example.invalid를 능동 요청해 차단 건수 증가를 확인했다. 일반 등록 시 합성 Provider 호출도 0건이다. 실제 API·운영 DB·계정·자동 외부 등록을 사용하지 않았다. 네트워크 전체 패킷 검사는 NOT RUN이다. 별도 비밀 검사기 미확인으로 패턴 검사와 수동 검토를 사용했다. 탐지 누락 위험이 남는다. 원시 로그·프로필·기존 캐시는 로컬에 보존했다. results/*.txt는 원본 해시가 있는 선별 발췌다. PNG는 합성 실행 원본이다.

Guardian 시작 C 53.34 GiB, F 95.52 GiB, 가용 RAM 2.18 GiB, commit 여유 약 11.4 GiB. RAM 일시 하락 후 회복했다. F:의 작업별 출력, 기존 의존성 및 wrapper를 사용했다. GUI 권장 4 GiB 미만에서 single-browser 기준 1.5 GiB를 적용했다. 신규 Rust·패키징·설치 없음.

P4 공통 배치·팝업 하단 잘림·달력 전체 레이아웃, 별도 SUDARI-UX-02, 외부 lifecycle, 모바일·schema·엔진 변경, beta.25 편입·통합·출시·updater·운영 배포는 HOLD다.
