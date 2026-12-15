# SUDARI-AI-02D 통합 인계

**종료 기준 B.** 현재 배포 구조의 Main→독립 CLI 신뢰 경계를 제품 승인에 연결할 수 없다. 최소 대안은 Electron Main 내부에서 기존 Rust 인증·DPAPI·PlanTransport를 비공개 네이티브 모듈로 호출하는 것이다. Linux에서 동일 프로세스 로딩을 확인했다. 정상 생성의 제품 종단은 미완료다.

## 확인한 제약과 선택

| 방식 | 근거와 판정 |
| --- | --- |
| 기존 ChatGptService + 독립 Rust CLI | 02C의 runner는 지정 실행 파일을 실행해 stdin으로 JSON을 보내고, helper는 `--data-dir`를 해석한다. Main이 시작한 자신의 child를 구분할 수 있어도 helper에선 호출 부모의 제품 신원을 증명할 근거가 없다. 부모가 만드는 nonce, 로컬 body hash, 경로, 사용자별 DPAPI·ACL만으로는 승인 경계를 완성할 수 없다. |
| OS 신뢰로 별도 helper 유지 | 게시자 서명과 OS 검증을 사용할 수 있으나, 고정 설치 위치·검증된 부모 프로세스와 승인 채널을 함께 결합해야 한다. 현재 `signExecutable:false` 및 beta.22 `NotSigned`이고 OS 검증 채널이 구현돼 있지 않다. Ed25519 업데이트 매니페스트는 설치 파일 해시 검증 계약이다. |
| Main 내부 공식 OAuth/Responses 경로 | 로컬 앱에 대한 공식 지원 사례에 부합할 수 있다. 그러나 기존 토큰은 Rust 사용자 DPAPI 저장 구조에 있다. Electron의 `safeStorage`는 문자열용 별도 OSCrypt 계약이며 raw DPAPI 저장 형식과의 호환을 보장하지 않는다. 토큰을 별도 CLI의 stdout이나 Renderer로 넘기거나 기존 인증을 다시 작성하면 범위와 보호 계약이 바뀐다. |
| **최소 대안** | 기존 Rust 인증·DPAPI·PlanTransport를 Node-API 모듈로 Main 프로세스에서 호출한다. 독립 생성 프로세스의 발신자 인증과 helper 재실행 재생 문제를 제거한다. 승인 ID는 Main 메모리에서 기존 `AiSafetyAuthority`로 일회 소비한다. 네이티브 모듈은 고정 앱 경로·검증된 배포 아티팩트에서만 로드하고, Renderer에 모듈/토큰/임의 전송 인터페이스를 공개하지 않는다. 게시자 서명은 배포 무결성·학교 PC 실행 정책의 별도 게이트다. 이 구조의 프로세스 간 발신자 인증을 위해 반드시 필요한 구성 요소는 아니다. 같은 사용자 권한에서 실행되는 임의 코드 자체를 격리하는 경계도 아니다. |

[Electron safeStorage 공식 소스 문서](https://github.com/electron/electron/blob/v45.2.1/docs/api/safe-storage.md) · [Electron 공식 Native Modules 및 Windows 로딩 문서](https://github.com/electron/electron/blob/v45.2.1/docs/tutorial/using-native-node-modules.md)

## 새 검수 결과

- **PASS.** Linux Electron 45.2.1의 실제 Main(`process.type=browser`)에서 Rust Node-API cdylib를 로드했다. Rust가 반환한 PID가 Main PID와 일치했고 별도 helper는 사용하지 않았다. ABI probe는 자격증명과 transport를 포함하지 않는다.
- **NOT RUN.** Windows의 모듈 링크/로딩, 실제 DPAPI 저장 복원, ChatGPT만 연결한 인가 요청의 Main→Rust→합성 HTTP→SUDARI 표시, 일회 소비 및 credential 갱신·취소·계정 변경의 실제 통합 종단. 02A/B/C의 인정된 검수, 특히 비인가 CLI 차단은 반복하지 않았다.
- **HOLD.** 운영 `LEGACY_BLOCKED`, 실제 추론 및 beta.23 패키징. 제품 경로, Provider 계약, 기존 beta.22 후보는 수정하지 않았다.

재현은 다음과 같이 승인된 Linux Electron 실행 파일로 ABI probe만 실행한다.

```sh
probe_dir="$(mktemp -d)"
rustc --edition 2021 --crate-type cdylib scripts/qa/sudari-ai-02d/in-process-probe.rs -o "$probe_dir/probe.node"
SUDARI_PROBE_ADDON="$probe_dir/probe.node" electron --ozone-platform=headless --disable-background-networking scripts/qa/sudari-ai-02d/in-process-probe.cjs
```

## 다음 통합 단위

1. Windows 개발용 Node-API 모듈에서 기존 DPAPI vault를 Rust 내부에 유지한다. Rust의 auth 및 response/cancel 경로를 재사용하며 네이티브 빌드·고정 모듈 로딩 조건을 검증한다.
2. 기존 수다리 명시적 `chatgpt` 선택을 Main의 전용 실행 경로에 연결한다. Main owner/frame과 현재 계정·credential revision·모델을 동결하고 실제 Rust 전송 bytes와 결합한다. refresh가 자격증명 또는 계정을 바꾸면 승인 재확인한다. dispatch 직전 취소·만료 검사와 늦은 응답 폐기를 기존 authority에 결합한다. 일반 알림 및 업데이트는 이 호출 경로에 들어가지 않는다.
3. 실제 모듈 경로에서 합성 transport로 정상 1회·만료·재생·변조·취소·fallback 0을 검증한다. 이후 공식 OAuth 등록, 해당 배포판 및 계정별 plan usage 적격성을 확인한 뒤 실계정 최소 호출을 별도 승인한다.

사용자가 전달한 공식 Electron 연동 사례와 지원 조건, 이전 Public·Apache-2.0·요청 scope 확인을 재사용했다. Cookbook 원문 재요청은 Cloud HTTPS 프록시에서 403이었다. 공식 지원 사례의 존재와 해당 배포판의 적격성은 구분한다. [OpenAI 공식 Cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt)
