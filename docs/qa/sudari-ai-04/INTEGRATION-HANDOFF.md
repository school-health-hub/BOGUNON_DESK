# SUDARI-AI-04 beta.23 통합 인계

실계정 검수 절차 및 Windows 개발용 배포 구성 준비가 완료됐다. 현재 앱의 ChatGPT 생성은 `LEGACY_BLOCKED`다. 실제 사용자 동의와 외부 추론 실행에 대한 별도 승인으로 검수용 빌드의 실행 범위를 정한 뒤 계정의 플랜 권한을 확인한다.

## 공식 지원과 제품에서 확인한 범위

| 항목 | 판정 및 근거 |
| --- | --- |
| 앱 배포 형태 | 공식 문서는 적격 오픈소스 도구와 로컬 개인 프로젝트를 지원하며 유료 또는 원격 호스팅 앱에는 별도 대기 목록을 안내한다. BOGUNON_DESK의 Public 저장소와 Apache-2.0, Electron Main에서 사용자의 OpenAI API에 직접 요청하는 실행 구조는 오픈소스 데스크톱 유형에 해당한다. 실제 배포판이 해당 유형으로 제공되는지와 특정 계정의 권한 부여는 검수 시 구분한다. |
| OAuth 등록 | 기존 소스는 설치별 host ID, 브라우저 루프백과 PKCE, 발급된 클라이언트 ID 재사용, 사용자별 DPAPI 저장을 구현한다. `https://api.openai.com/v1` resource와 `resource.invoke`, `chatgpt.tokens.use.direct`를 요청한다. 실제 활성 계정의 등록과 동의 내역은 이번 합성 작업에서 조회하지 않았다. |
| 플랜과 권한 | 적격 Plus·Pro 계정은 플랜 사용량을 공유할 수 있다. 계정 로그인, 플랜 보유, 앱에 플랜 사용을 허용한 상태는 각각 확인한다. 공식 예제는 연결된 자격증명의 실제 `chatgpt.tokens.use.direct` grant로 실행을 제어한다. `resource.invoke`는 OAuth 권한 요청에 유지하며 응답 scope 목록의 별도 반복 표기를 실행의 추가 조건으로 두지 않는다. |
| 모델과 실행 | 현재 연결된 계정의 토큰으로 `GET /v1/models`를 조회하고 해당 목록의 모델로 공용 `POST /v1/responses`를 호출한다. 완료 이벤트를 검증한다. 실제 계정의 모델 목록과 사용량은 NOT RUN이다. |
| 갱신과 철회 | 기존 refresh token 갱신과 DPAPI 저장을 재사용한다. 서버가 갱신 응답에 더 좁은 scope 목록을 돌려주면 이를 보존하고 직접 사용 권한이 사라진 시점에 모델·추론 요청을 시작하지 않는다. 연결 해제는 기존 원격 refresh token 폐기 시도 및 로컬 자격증명 삭제를 재사용하며 원격 폐기 미확인을 별도 표시한다. 실계정 원격 철회는 NOT RUN이다. |

Windows CI와 별개인 GitHub Linux 조사 job에서 공식 문서 두 페이지의 HTTP 200과 본문을 확인했다. [공식 Cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) · [공식 모델·추론 문서](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) · [조사 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49445841505/job/152206677771)

## Windows 배포 구성

- `build-chatgpt.mjs --release`는 Windows에서 기존 인증 CLI와 별도로 `native-main` 기능만 켠 Windows x64 Rust DLL을 빌드한다. Electron Builder는 `resources/chatgpt-main/chatgpt_main.node` 한 파일을 외부 리소스에 배치한다. 합성 전송·계정 생성 기능의 빌드와 배포 경로는 분리했다.
- Source SHA와 addon SHA-256을 app ASAR의 `main/chatgpt-native-integrity.json`에 고정한다. Windows 패키징 전 검사에서 app build-meta의 Source, DLL의 PE 아키텍처, addon 해시, 합성 표식 및 builder 포함 규칙을 확인한다. Main은 운영 승인 게이트와 ASAR 안의 pin이 모두 유효할 때만 고정 경로를 로드한다. 해시 불일치 및 로드 실패 시 서비스는 기존 업무·업데이트를 계속 제공한다.
- 독립 승인 브랜치 `fix/sudari-ai-04`에서 준비했다. 최종 제품 및 기존 beta.22 RC의 Authenticode, 운영 업데이트 키·피드·저장 경로는 이 작업의 변경 범위에서 제외했다. 공개 NSIS·Portable 설치물은 만들지 않았다.

## 회귀 및 증거

- 제품 Source `033052617b320c08a87a9dd3d109b8e74e4434bf`의 Windows x64 개발용 배포 모듈 **PASS**. Electron 45.2.1에서 고정 리소스 경로 로딩, 누락·변조·손상 시 차단, 합성 기능 미포함을 확인했다. addon SHA-256은 `f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073`이다. 실제 설치와 추론은 NOT RUN이다. [Windows CI](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49446258964) · [모듈·pin·영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49446258964/artifacts/16837086155)

- 구형 테스트 4건은 방어적으로 차단된 공유 창/CLI 생성과 그 가짜 응답을 전제로 했다. 계정 교체 테스트의 가짜 생성 응답은 다음 로그인 fixture로 흘러가 실패했고, 취소 테스트는 실패한 promise에 rejection 검증을 늦게 붙였다. 현재 LOW 작성의 실제 승인 계약, 명시적 Legacy 차단, 네이티브 1회 실행, 사용량 제한·취소·계정 및 모델 교체를 직접 검증한다. 서비스 12 PASS, Rust 승인·scope 및 갱신 영향 테스트 20개 PASS(중복 제외).
- 기존 DPAPI 호환 및 수다리 UI 합성 종단 PASS는 AI-03에서 재사용했다. 원본 Artifact `16833564258`에서 추출한 [Windows 영수증](ai03-windows/RESULTS.json)과 [수다리 실제 화면](ai03-windows/assistant-result.png)을 Git에 보존했다. [추가 보존 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49445841505/artifacts/16834254196)
- Main·Renderer TypeScript PASS. 로컬 전체 Tests TypeScript는 공유 의존성 경로에 Playwright 및 app-builder-lib 타입이 없어 BLOCKED였다. 동일한 Windows 개발 빌드의 서비스 테스트와 Main TypeScript는 PASS했다.

## 승인 이후 최소 실계정 검수

1. 운영용 앱과 별도의 승인된 검수 빌드에서 기존 계정 상태를 읽는다. 로그인·플랜 권한이 유효하면 기존 등록을 재사용한다. 권한을 부여하지 않았거나 인증이 만료된 경우에만 사용자가 공식 OAuth 동의를 진행한다.
2. 사용자가 ChatGPT 제공자를 명시적으로 선택한다. 지원되는 모델이 계정 카탈로그에 나타나고 직접 사용 권한이 확인됐을 때, 사용자가 “보건실 운영시간 안내 문구를 한 문장으로 써 주세요.”를 **한 번** 직접 전송한다. 학생정보, 별도 API Key 발급, 결제 요청 없이 진행한다.
3. 검수 영수증에는 계정 식별 정보와 토큰을 제외하고 정해진 모델, 응답 완료 및 오류 분류만 남긴다. 권한이 없거나 철회됐으면 실행을 정지하고 상태를 기록한다.

beta.23 후보에는 AI-02A의 Provider 상태·선택, UX-03, AI-03 실행 구조 및 이 변경을 이어받는다. 최종 워드마크 승인 기록을 확인하지 못해 현재 Pretendard를 유지했다. [Pacifico 후보](../sudari-ux-03/screens/11-pacifico.png) · [Delius Swash Caps 후보](../sudari-ux-03/screens/12-delius-swash-caps.png)

실제 외부 추론, 운영 `LEGACY_BLOCKED` 해제, beta.23 최종 패키징, 학교 PC 업데이트, 공개 Release 및 운영 업데이트는 HOLD다.
