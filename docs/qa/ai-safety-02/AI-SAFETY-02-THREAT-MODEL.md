# 위협 모델 및 보안 경계

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

자산은 원문·개인정보·인증·승인·계정 범위·업무 데이터다. Renderer, 문서/OCR/AI 응답, IPC arguments와 파일 경로는 비신뢰 입력이다. Main authority 및 고정 Provider adapter를 신뢰 경계로 삼되 sender/frame/정책/실제 body를 매번 검사한다. 기존 자격증명 저장을 변경하지 않는다.

| 위협 | 대응 | 잔여 위험/완료 증거 |
| --- | --- | --- |
| A 패턴 미탐·자유 문장 통과 | B 유한 schema가 전송 허용 여부 결정 | 일반 익명화 보장 불가; PRIVACY-PROBES는 합성 사례만 |
| 민감 라벨 제거 후 원문 재첨부 | Main projection만 생성, 실제 URL/body 해시 | context/system/tools/attachment mutation 검수 |
| Renderer 승인 Boolean/토큰 위조 | Main 발급·owner/frame/account 결합·단일 소비 | 승인 UI 표시만으로 PASS 금지 |
| 유효 승인 다른 요청·창으로 재사용 | requestId/owner/frame/policy/envelope digest 결합 | replay/동시성/만료 테스트 |
| 승인 직후 URL/body 변경 | 실제 직렬화 bytes 하나, 최종 경계 consume | callback 이후 재구성 금지 |
| prompt injection·응답 코드·URL | 값 enum, 응답 data only, 실행 권한 없음 | 의미 왜곡은 검증 사실로 표시하지 않음 |
| cancellation race·중복 종료 | epoch/CAS/finalizer/AbortSignal, 늦은 응답 폐기 | Main 창 취소/만료 실제 검수 |
| legacy marker 삭제·tool 바꿔 우회 | 신뢰 가능한 Main 라우팅과 raw API 경계 격리 | 공유 Renderer generic prompt가 남으면 보호 완료 HOLD |
| ChatGPT DTO 뒤 Rust context 변경 | 실제 Rust ApiRequest 전송 경계 결합 | 이 경계 미구현이면 safe ChatGPT HOLD |
| 로그/진단에 원문·token 잔존 | allowlist metadata, 고정 문구, secret canary 검사 | hash도 민감 문서 재식별 가능, 일반 로그 금지 |
| 종료/업데이트 중 요청 | existing available+shutdown state gate, pending 창 abort | D01/C01 범위별 회귀 검수 |
| 추출기 오인식·허용 필드에 정보 삽입 | snapshot evidence+strict value 재검증 | 의미 추측·일반 제목/설명 확대 금지 |

과도한 claims를 방지하기 위해 세 판정을 분리한다: 제한 정책 계약, 대표 경로 적용, 전체 제품 안전성. 미적용 경로가 남으면 전체 PARTIAL이다. 실제 API/실제 개인정보/실제 Windows 검수는 이번 단계 NOT RUN이다. 네트워크 guard를 검증할 수 없는 환경에서는 기존 AI 엔진도 실행하지 않는다.
