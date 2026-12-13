# Legacy 차단·기존 기능 영향과 복구 조건

2026-12-13 UTC · AI-SAFETY-02 통합 독립 구현 · 합성 검수만 수행.

공유 Renderer의 문서 자료가 다른 raw prompt endpoint로 전송될 수 있는 문제를 확인했다. UI route/tool/marker는 신뢰하지 않는다. 다음 Main Service entry에서 생성 직전에 LEGACY_BLOCKED로 차단한다. 임의 tool/operation/marker 제거로 복구되지 않는다.

| 제한 기능 | Main 경계 | 영향·로컬 대안 |
| --- | --- | --- |
| 기존 공문/뉴스레터/Finder generic 생성·AI 연결 텍스트 시험 | AiService.generate, ChatGptService.generate | 기존 자유 생성 HOLD; 제한 공문 safety API와 로컬 편집/핵심정리 사용 |
| 뉴스레터 구조화 생성·이미지 | AiService.proposeNewsletterText / generateNewsletterImageCandidate | AI 생성 HOLD; 프로젝트·로컬 편집·저장·출력 코드 유지 |
| 구매 이미지 분석용 외부 생성 | AiService.generateImages / ChatGptService.generateImages | 외부 생성 HOLD; 기존 로컬 OCR·파일 처리 유지 |
| 생활기록부 외부 초안 | ChatGptService.generateRecord | 공유 Renderer bridge 우회 방지 위해 외부 실행 HOLD; 로컬 추출/검토 유지 |
| 안전 공문 ChatGPT | 동일 ChatGptService gate | helper 최종 wire 검증 전 HOLD, API fallback 자동 없음 |

이 제한은 user 02B §9에서 승인한 공유 자유 prompt 경로 HOLD를 적용한 것이다. 기존 모든 AI를 전역 off하는 환경설정은 추가하지 않았고 제한 공문 OpenAI/Gemini 경로·인증/모델 조회는 유지했다. 다만 기존 외부 생성 업무에 상당한 기능 제약이 있으므로 제품 전체 회귀 보호는 PARTIAL이다.

복구 조건: 별도 신뢰 context/최소 bridge 또는 각 endpoint에 승인된 bounded operation 정책을 적용하고 동일 Renderer가 원문을 우회 전송할 권한을 공유하지 않음을 검증한다. capability 문자열이나 UI 표시만으로 해제하지 않는다. 대규모 Renderer 재설계·Tauri 전체 적용·일반 free prose 지원은 이번에 하지 않았다.

실제 createAiHandlers/production preload/ChatGPT handler와 Main service 단위 검수에서 차단을 확인했다. 다른 WebContents/frame은 handler에서 거부하며 Main 승인 state는 sender/frame과 결합된다. 기존 Tauri 별도 host 및 전체 제품 DLP 안전성은 적용 밖이다. 보안 제한을 위 테스트 기대값에 맞춰 해제하지 않았다.
