# B20-PRODUCT-FIX-01 검증 계층

| 계층 | 범위 |
|---|---|
| 소스 | 동결 테스트 수리 커밋에서 테스트와 전용 실행기 8개 파일 선별. 기존 297개 검수와 65개 영향 검수 계약 재사용 |
| 타입·정적 검사 | Main·Renderer·Tests TS 설정 각각 검사. 기존 ESLint 실행기가 없는 상태에서 git diff --check, Node 구문과 TS의 컴파일러 규칙 사용 |
| Windows CI의 Chrome | 실제 제품 Renderer와 CSS, 합성 Preload·sessionStorage. 실제 CSS hit-test, 위젯 선택창, 저장·복원 시나리오. 브라우저 입력은 Windows OS 물리 포인터 관측과 구분 |
| Windows Electron 설치본 | 미패키징 수정 후보의 Win32 native 입력, 실제 시스템 고배율, 물리 듀얼모니터는 NOT RUN. 기존 beta.20 관측 증거는 기준선으로 활용 |
| 데이터 경계 | 합성 학교·일정·프로필만 사용. 외부 브라우저 요청은 차단하고 학교 시스템 호출은 합성 브리지로 기록 |

Storage Guardian 적용. Cloud 작업 시작 시 여유 디스크 약 27 GiB와 가용 메모리 약 16 GiB를 확인했다. 최종 Windows Workflow는 검사 시 가용 RAM 13.44 GiB 및 작업 디스크 146.54 GiB로 기준인 4 GiB 및 10 GiB를 통과했으며 신규 제품 패키징을 수행하지 않는다. Cloud Linux의 원본 잠금 파일 설치에서 SheetJS CDN HTTP 403이 확인되어 저장소의 기존 승인 캐시 경로를 사용하는 Windows CI로 검증했다.
