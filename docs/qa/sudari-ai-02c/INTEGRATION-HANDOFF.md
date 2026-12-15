# SUDARI-AI-02C 검수 인계

**PARTIAL.** 실제 Main runner와 컴파일된 Rust helper의 직접 실행 차단은 PASS다. 승인된 ChatGPT 플랜 생성 경로의 제품 종단과 운영 활성화는 HOLD다.

- 기준 02B HEAD `8c6d9c6ccdbb8971d8e4e433c48cbbb4adb2583f`, 변경 Source `6ea6db8129c7e301bc895aa2c7b2f23e9c961845`.
- 기존 Provider 계약 `4b3a924a16a68cb1d1b13eb70d662c43a2382246`, beta.22 RC `ac25b303908be05e7fd8f57afc20624aa3f3a393`. 두 브랜치는 보존했다.
- 공식 Cookbook의 Electron 데스크톱 사례와 적격 OSS 앱·Plus/Pro·사용자 동의 기반 사용량 공유 근거는 사용자가 전달한 공식 문서 확인 결과로 채택했다. GitHub 메타데이터에서 BOGUNON_DESK가 PUBLIC이고 Apache-2.0임을 독립 확인했다. 제품 OAuth 소스에서 `resource.invoke`, `chatgpt.tokens.use.direct`, resource `https://api.openai.com/v1`, 동적 등록 후 발급 client 사용, 계정 모델 조회와 Responses 완료 검사를 확인했다. 공개 저장소 및 요청 scope만으로 BOGUNON의 실제 배포판·OAuth 등록·계정별 권한을 확정할 수 없다. [공식 Cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt)

## 새 제품 경계와 증거

기존 helper는 `--data-dir`과 stdin JSON을 받아 실행하며 Main의 신원을 확인하지 않았다. Main이 `LEGACY_BLOCKED`를 적용해도 helper 자체에는 일반 텍스트·이미지 생성 핸들러가 있었다. 이제 Rust가 두 생성 유형을 모두 운영 자격증명 열기 전에 거부한다. 기존 로그인·상태·모델 조회 명령 및 Tauri PlanTransport는 그대로 유지한다.

실제 `ChatGptService.generate`는 HOLD, 실제 `ChatGptProcess.run`이 실행한 컴파일된 Linux Rust helper는 생성·이미지·별도 프로세스로 재실행한 요청을 `legacyBlocked`로 거부했다. 승인 필드를 첨부한 비인가 메시지는 `input`으로 거부됐다. 합성 자격증명 파일은 그대로였으며 파일 추가·브라우저 호출·실제 AI 호출은 0회다. Node 테스트에서 runner의 플랫폼만 주입해 기존 spawn·stdin·stdout 코드를 실행했다. 제품 바이너리에 시험용 활성화 옵션을 넣지 않았다.

검증은 `cargo build --locked --offline`, `SUDARI_NATIVE_HELPER=<빌드한 helper 절대 경로> vitest run electron-p0/tests/sudari-native-hold.test.ts`를 사용했다. 집중 네이티브 시험 1건 PASS. 02B의 117개와 Rust fixture 2건은 인정된 증거로 재사용했다. 기존 생성 성공 기대 4건과 비동기 rejection 1건은 02B에서 동일 기준선 재현을 확인한 HOLD 관련 증거이며, 이번에는 기대값을 변경하거나 재실행하지 않았다.

## 활성화에 남은 조건

- 제품이 Main에게만 부여하는 신뢰 증명이 필요하다. 현재 한 줄 stdin, 본문 해시, 직접 실행한 부모가 생성 가능한 nonce나 env secret으로는 승인 발신자를 인증할 수 없다. 사용할 OS 또는 배포 신뢰 경계를 승인하고 helper가 이를 직접 검증해야 한다. beta.22 Authenticode는 NotSigned다.
- 그 신뢰를 helper별 fresh session에 결합하고, 사용한 승인을 새 helper에 재생할 수 없음을 증명해야 한다. 운영 credential 갱신·계정 변경·최종 HTTP dispatch 직전 취소와 새 승인 간 경쟁을 검증해야 한다.
- 새 테스트는 실제 제품의 **거부 경로**를 검증했다. 성공 요청 1회와 최종 요청까지의 승인 결합은 아직 02B 합성 경계 증거에 한정된다. 실제 제품 성공·재생·credential 갱신·사용량 오류 종단은 NOT RUN이다.

정식 플랜 실행, 실계정·실제 AI, beta.23 패키징, 학교 PC, 공개 출시와 운영 업데이트는 HOLD다.
