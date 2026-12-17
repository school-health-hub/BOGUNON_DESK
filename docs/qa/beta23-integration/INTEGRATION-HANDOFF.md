# BETA23-INTEGRATION-01 통합 인계

- 통합 브랜치 `integration/beta23-sudari`
- 통합 검수 Source `63f9e4c5f2e9fb4a7e2e4844048f2a720da0ef59`
- 제품 변경 Source `92e6e5976ac634a2dda409fcf42b2b893e1cbe2f`
- beta.22 보호 RC `ac25b303908be05e7fd8f57afc20624aa3f3a393`

## 승인 기준과 운영 계약

전체 통합 설계방이 인정한 학교 PC LIVE-01 결과를 재사용했다. ChatGPT 계정 인증, 플랜 권한, `gpt-6.3-astra` 실제 추론, 수다리 답변 표시 PASS다. 별도 API Key는 사용하지 않았으며 추가 과금 여부는 미확인이다. LIVE-01의 지정 문장 범위에서 관측한 결과이며 beta.23 통합본의 실계정 수락 검수는 NOT RUN이다. 이번 통합의 추가 실제 AI 호출은 0건이다.

beta.22 제품 Source `fce5267497bb34a2a4c71d40db613a39365550a4`를 조상으로 포함한다. AI-02A의 Provider 상태·선택, UX-03 대화창, Main 내부 AI-03 실행 구조와 AI-04 승인 모듈·SHA-256 정책을 이어받았다. 일반 알림, 업데이트 알림·업데이트 엔진, 위젯 배치, 업무·일정 및 인증정보 저장 경로의 기존 코드와 자료 계약을 유지했다. 워드마크는 사용자가 승인한 **Pacifico**를 적용하고 SIL OFL 1.1 원문을 함께 묶는다. [격리 Electron 제목 확인](SUDARI-Pacifico.png)

패키징된 제품에서만 ASAR 내부의 클린 Source 메타데이터와 같은 Source의 addon SHA-256을 읽는다. Windows x64 고정 경로의 실제 네이티브 모듈 해시가 일치해야 수다리에서 ChatGPT를 사용할 수 있다. 로그인·직접 플랜 사용 권한·계정별 모델 선택 상태를 재확인하며, 인증 만료나 권한 철회 시 보호 경로가 전송을 막는다. 일반 공유 창과 기존 독립 CLI의 생성 차단을 유지한다.

일반 수다리 입력마다 기존 LOW 승인·일회 소비·취소 및 개인정보 검사를 적용한다. LIVE-01 지정 문장, 전체 1회 원장, 격리 실행 옵션은 통합 Source에 없다. 검수 조상 브랜치를 병합하지 않았으며 합성 transport는 Windows 제품 빌드에 포함하지 않는다.

## 검수 범위

- Windows CI가 고정 잠금 파일로 의존성을 설치해 Main·Renderer·전체 Tests TypeScript PASS를 확인했다. Cloud Linux의 동일 설치는 SheetJS CDN 403으로 불가했다.
- 기존 AI-SAFETY 승인·취소, Provider 상태·선택, 수다리 UI·업데이트 알림 및 종료 보호 집중 회귀 32개가 PASS했다. 보호 RC의 물리 설치·기존 자료 검수는 재사용했다.
- AI-04에서 검수된 모듈의 Rust Source가 동일함과 실제 addon SHA-256을 대조했다. 격리 ASAR 계약에서 고정 리소스 경로, 신뢰 pin, Pacifico 및 라이선스 포함과 합성·LIVE 파일 제외를 확인했다. 무결성 pin 불일치와 더티 Source는 거부했다. [Windows 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49451895954)

실제 최종 NSIS·Portable 생성 및 설치, main 병합, 공개 Release와 운영 업데이트 송출은 별도 승인 전 HOLD다. beta.22 학교 PC 설치본과 사용자 자료를 보존한다.

## UX-03B 최종 워드마크

사용자가 B안 Sniglet을 최종 선택했다. 27px Regular와 1.1px 자간을 적용했다. Sniglet 원본과 SIL OFL 1.1을 제품 준비 경로에 포함하고 기존 Pacifico 파일은 새 스테이징에서 제거한다. 360 × 392 격리 Electron 화면에서 폰트 로딩과 제목 잘림 여부를 확인했다. [Sniglet 화면](SUDARI-Sniglet.png)
