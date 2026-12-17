# SUDARI-AI-03 통합 인계

제품 검수 Source는 `02514df1b22932d36be63eecef5e292d0204965e`이다. 02D 보존 HEAD `3812e8d46d02dec81ad9a91bb8866d8ff8f3db74`에서 분기했다. Provider 계약 `4b3a924a16a68cb1d1b13eb70d662c43a2382246`과 동결된 beta.22 후보를 유지한다.

## 실행 구조

수다리의 명시적 ChatGPT 선택은 기존 Preload와 LOW writer 상태·실행 IPC를 사용한다. Main은 소유 창과 frame을 확인한 뒤 기존 `AiService`의 단일 `AiSafetyAuthority`로 직접 입력과 최종 Responses 요청을 결합한다. Main에서 승인 ID를 소비하며 Rust도 만료 전 동일 ID의 재사용을 거부한다. ChatGPT 계정 및 모델 선택, 인증 작업과 요청의 동시 실행 제한은 기존 `ChatGptService`가 관리한다.

Windows x64 모듈은 기존 Rust DPAPI 등록·자격증명 저장과 동일한 형식을 읽는다. 기존 인증 CLI와 동일한 자격증명 경로·파일 크기 검사를 적용하고 자격증명 문자열이 포함된 응답을 폐기한다. 전송 전 등록 ID, 현재 토큰 및 권한, 승인된 모델·세대·본문 바이트·만료·취소를 확인한다. 기존 `PlanTransport`의 고정 HTTPS 경로와 응답 완료 파서를 사용한다. 취소 후 완료가 늦게 도착하면 Rust, Main 승인, LOW writer 요청 세대 및 Renderer가 결과를 폐기한다. 계정 인증 CLI의 생성 차단과 OpenAI·Gemini의 명시적 선택 경로를 유지한다.

Main은 제품에서 고정 리소스 경로 `chatgpt-main/chatgpt_main.node`와 신뢰하는 SHA-256이 일치할 때만 모듈을 로드한다. 현재 제품에는 승인된 addon SHA-256 고정값이 없어 운영 생성은 `LEGACY_BLOCKED`를 유지한다. 로딩 불가 또는 불일치는 기존 업무 기능에 영향을 주지 않는다. Windows 개발 QA는 같은 Main 서비스, LOW IPC, Preload, 수다리 창을 직접 사용하는 격리 호스트에서 합성 전송만 컴파일한 모듈을 연결한다. 실제 앱의 운영 게이트와 독립된 개발 검수이다.

이 구조의 신뢰 범위는 Electron의 Renderer와 Main 분리 및 제품의 검증된 설치 리소스이다. 동일 OS 사용자 권한의 임의 코드 실행까지 격리하는 경계는 별도 운영 환경 정책에 의존한다. 공개 배포 시에는 신뢰되는 addon digest를 설치물 내부에 고정하고 합성 기능 없는 빌드만 포함해야 한다.

## 검수

- Linux Electron 45.2.1에서 실제 수다리 입력부터 결과 표시까지 정상 합성 요청 1회 PASS. 동일 승인 재사용, 만료, 원본 변경, 승인 본문의 형태 위반, 모델·세대·계정 변경 차단 PASS. 전송 전 및 전송 중 취소와 늦은 응답 폐기 PASS. 실제 API 호출 및 다른 Provider 자동 전환 0.
- Main·Renderer TypeScript PASS. 변경된 Rust 승인 fixture 2/2 PASS. 집중 JS 회귀에서 136 PASS, 1 SKIP. 공유 창 생성 테스트 4 FAIL과 비동기 rejection 1건은 02D 고정 기준에서도 동일하게 재현됐다. 구형 생성 허용 기대와 계정 상태 fixture를 이 작업에서 변경하지 않았다.
- Windows x64에서 선행 Source `ee4f93b9a82ec32a190b1d4f9642599797e85e5f`의 정상 1회 전송, 수다리 결과 표시, 기존 CLI DPAPI 형식 호환, 재사용·만료·변조·계정 변경 차단, 전송 전·중 취소 및 늦은 응답 폐기 PASS. [선행 Windows QA](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49444037388)
- 최종 Source의 Windows x64 Electron 45.2.1 종단 **PASS**. 정상 요청 전송 1회 및 수다리 결과 표시, DPAPI 형식 호환, 과대 자격증명 파일 차단, 재사용·만료·본문·모델·세대·계정 변경 거부, 전송 전·중 취소 및 늦은 응답 폐기를 확인했다. 합성 전송 3건은 정상 생성·진행 중 취소·지연 응답 폐기 시나리오다. 실제 추론과 다른 Provider fallback은 각각 0건이다. [최종 Windows QA](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49444403275)
- Windows 화면과 실행 영수증 Artifact `16833564258`의 다운로드를 GitHub 연결 도구로 확인했다. 만료는 2026-12-22 11:13 KST다. [실제 Windows 합성 화면 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49444403275/artifacts/16833564258)

## 운영 승인 조건

제품별 공식 OAuth 등록 및 배포 적격성, 사용자 동의로 부여된 `resource.invoke` 및 `chatgpt.tokens.use.direct` 권한, 실제 갱신·철회·사용량 오류를 별도 승인된 계정에서 확인해야 한다. 이번 개발 QA는 합성 계정과 응답을 사용한다. 실제 외부 추론, 운영 `LEGACY_BLOCKED` 해제, beta.23 최종 패키징, 공개 Release 및 업데이트 배포는 HOLD다. [OpenAI 공식 Electron 사례](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt)
