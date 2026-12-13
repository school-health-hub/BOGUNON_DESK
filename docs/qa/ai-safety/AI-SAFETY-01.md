# AI-SAFETY-01

조사·설계 checkpoint (01A), 2026-12-13 KST. 구현·검수 진행 중이며 이 문서는 완료 판정이 아니다.

승인 Base: `99ed065f0c10de6381968906ed9be42034d18681`.
원격 feature/common-ai-safety는 착수 당시 Base와 일치했다. 기존 checkout은 skill-engine `83d4637`, clean이었다. 기존 브랜치를 이동하지 않고 새 로컬 common-ai-safety를 승인 Base에서 생성했다. 안정화 원격은 `02c9bedc438292b8961c179c797a7d26e8f8cb87`, AI skills 원격은 `f0a084b3590e771e0e7f53a9a71c0c15a2629cb5`였다. Base는 안정화 HEAD의 조상이다.

## 결정

대표 경로는 Electron 공문작업실 OfficialAiWorkflow → production preload p2:ai:generate / p2:chatgpt:generate → assertSender → AiService / ChatGptService다. 기존 native Rose Main 확인창을 최종 전송본 검토에 재사용한다. 기존 Renderer 검토 후 Main이 재검사하며 검토 도중에는 전송하지 않는다. Renderer에 승인 토큰을 노출하지 않고 Main의 frozen 요청과 내부 단일 capability로 승인/소비한다. IPC와 Preload 표면은 확장하지 않는다.

Main common-ai-safety는 기존 Record Helper 마스킹과 identity 검사, 공문 개인정보 검사를 재사용한다. 기존 공문 검사에서 거부한 입력은 계속 거부한다. 추가로 처리 가능한 이메일·주민번호 등의 패턴은 마스킹 후 재검사하며 건강·주소·보호자 등 잔존 가능성이 있는 입력은 차단한다. 이름 없는 자유 문장의 의미상 개인정보를 완전하게 판정하는 기능은 없다. 완전한 익명화 보장이 아니다.

이미지·첨부·URL·대량 base64는 대표 text 요청에서 허용하지 않는다. 요청은 정확히 tool/prompt만 허용한다. 원본 이미지의 기존 로컬 OCR 텍스트 경로는 별도 Renderer parser를 유지하며 원본 이미지 전송 권한을 추가하지 않는다.

요청별 120초 유효기간, owner/인증 세대/provider/model/purpose/실제 prompt/첨부 없음/만료 시각을 SHA-256 canonical tuple과 결합한다. 승인 및 소비 사이 await가 없어 중복 소비를 막는다. 취소/창 종료/탐색/crash/앱 종료 때 기존 service dispose를 통해 승인 상태를 제거한다. 종료·업데이트 준비 중에는 production availability로 전송을 막는다. 실패·취소 후 재시도/다른 Provider fallback을 추가하지 않는다.

응답은 신뢰하지 않으며 기존 Provider parser/D02와 공문 image evidence parser를 유지한다. Main은 응답 형태·길이·제어문자 검증과 명시 날짜 재검사를 추가하고 전체 prose를 unverified-ai-proposal로 표시한다. 자동 업무/일정 저장은 없다. 기존 검토 UI의 비선택 업무 후보와 기존 저장 경로를 유지한다. 의미상 사실 검증은 사용자 확인 대상이다.

01B/C/D 구현 및 실제 Electron 검수 결과는 후속 checkpoint에 기록한다. 실제 AI 호출·운영 인증·Windows 운영 제품 검증은 NOT RUN이다.
