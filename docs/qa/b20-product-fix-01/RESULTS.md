# B20-PRODUCT-FIX-01 검수 결과

기준 제품 `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7`, 동결 Release `b3719b35f573a26d0e2987a72bf13f14cd107409`, 기존 NSIS/Portable Artifact `16717917152`. QA-FIX, QA-02 및 QA-03 보존 브랜치는 원격으로 대조했다.

| 검수 | 판정 및 출처 |
|---|---|
| Wide 최초 수정 이후 기존 소스·변경 영향 범위 | 297/297 및 65/65 PASS. Main·Renderer·Tests TypeScript PASS. [Windows 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49330047491) |
| 브라우저 레이어 대조 | Compact·Standard·Wide·Full에서 버튼 중앙과 양쪽 가장자리 PASS. 이전 31 값에서 겹치는 점의 실패를 재현했다. B20-QA-03의 기존 Windows 설치본에서 확인된 실제 OS 클릭 증거와 일치한다. [초기 렌더러 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49330047491/artifacts/16775219349) |
| 수정 전 Compact 드래그 | FAIL. 초기 설정 아이콘 포인터 동작은 패널 표시 검정에서 실패했다. 키보드로 설정창을 열어 확인을 이어갔으며, 드래그 핸들 중앙은 Renderer에서 발행한 hit-region 안에 있었지만 핸들이 DOM hit-test의 대상이 아니었다. [집중 진단](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49331013906) |
| 최종 소스 회귀 | 기존 297개와 신규 4개, 영향 범위 기존 65개와 신규 4개 PASS. Main·Renderer·Tests TypeScript와 변경 코드 검사 PASS. [최종 Windows 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49331352802) |
| 최종 제품 Renderer | PASS. Wide 포함 네 폭에서 중앙·가장자리 및 키보드, 런처 입력 복원. Compact에서 이전 메뉴가 핸들을 가린 조건을 재현하고, 수정 뒤 이동·정상 크기 증가·충돌 거부·설정 확인·숨김 및 재표시·저장 후 복원을 확인했다. [영수증 및 합성 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49331352802/artifacts/16779790204) |
| 버전 비교 | PASS. 기존 비교기로 beta.21 > beta.20 및 beta.19, 동일 버전 0, beta.21 < 안정 버전 2.0.0을 확인 |
| 수정된 NSIS/Portable와 Windows Electron 입력 | NOT RUN. 이번 작업은 패키징 이전 검수다. 실제 시스템 고배율 및 물리 다중 모니터도 NOT RUN |

Cloud Linux는 원래 SheetJS 다운로드가 HTTP 403으로 실패했다. 승인된 Windows CI 캐시로 고정 SheetJS 0.20.3 및 기존 SHA512를 유지하고 검수했다. 브라우저 검수는 수정 제품의 컴파일된 Renderer, 합성 브리지와 합성 자료로 실행했다.

수정 Source는 `f8736a200f6cccbb9707bc0ab92c8d620adbba23`이다. 최종 후보 및 보고서는 [독립 원격 브랜치](https://github.com/school-health-hub/BOGUNON_DESK/tree/fix/b20-widget-editor)에 보존했다. Artifact는 2027-01-14 01:14 KST에 만료된다. Cloud에서 별도 진단 실행의 Artifact 직접 다운로드는 스토리지 HTTP 403이었다. 최종 실행의 업로드 결과와 CI 로그를 확인했다.
