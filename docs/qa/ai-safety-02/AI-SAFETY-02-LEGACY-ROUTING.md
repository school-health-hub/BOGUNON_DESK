# 기존 진입점과 legacy 우회 차단

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

## 확인된 차이

A는 기존 official-document API/ChatGPT generate에 gate를 적용하지만 자유 prompt와 최종 payload 부족이 있다. B는 새 safety channel과 별도 operation을 적용하며 generic generate는 예약 marker만 거부한다. marker 제거 요청은 여전히 legacy로 실행된다. 이 방식은 통합 대표 경로의 우회 방지로 인정하지 않는다.

## 제안 경계

Main operation registry가 신뢰 가능한 정책 선택의 기준이다. UI 버튼·marker·Renderer의 `approved:true` 또는 operation 문자열은 권한이 아니다. 보호 operation에는 typed candidate prepare/review/execute만 제공하고 임의 prompt를 실행하는 별도 branch를 만들지 않는다. 기존 `official-document` generic generate 호출은 Main에서 모두 명시 operation dispatch로 옮긴다. 요약은 제한 정책만, 아직 정책이 없는 기안/수정 등은 해당 **안전 경로** HOLD 및 기존 로컬 편집 유지로 처리한다. 이 공식 문서 AI 영향 범위는 02B 승인 시 명시적으로 검토해야 한다.

legacy official-document entry는 marker 유무와 관계없이 같은 정책 검증을 통과하거나 거부한다. 같은 tool을 ChatGPT로 바꿔 우회하는 경로도 거부/HOLD한다. Renderer가 raw prompt를 전달해 Main이 업무 목적을 의미 분류하는 방식은 사용하지 않는다. 신규 AI 자동 선택 엔진도 만들지 않는다.

## 공유 Renderer의 근본 한계

공문 UI와 뉴스레터/Finder가 같은 Renderer 권한에서 raw generic AI API를 호출할 수 있으면 tool 이름을 바꾸어 공문 내용을 보내는 우회가 남는다. 창 route나 Main이 발급한 feature capability만으로 동일 악성 Renderer가 임의 본문을 다른 기능에 넣는 것을 방지할 수 없다. capability는 feature/owner 제약에는 유용하지만 내용의 목적을 증명하지 않는다.

따라서 protected workflow에 접근 가능한 bridge에는 검증되지 않은 raw generation primitive가 없어야 한다. 권장 구조는 공문 전용 Main 소유 context/WebContents의 최소 typed bridge와 generic legacy 권한 분리, 그리고 공문 snapshot이 legacy context로 자동 전달되지 않는 경계다. 기존 shared renderer를 그대로 쓸 경우에는 그 renderer에서 접근 가능한 generation 모두에 operation 정책을 적용해야 우회 차단을 주장할 수 있다. 이는 뉴스레터 등 운영 영향이 크므로 02B에서 별도 범위 결정을 받아야 한다.

02A 추천은 기존 화면 안의 업무 흐름을 유지하되 공문 실행 bridge의 권한을 분리하는 방안의 feasibility 검토다. 새 대형 앱/보안 대시보드는 만들지 않는다. 권한 분리로 dirty/문서 snapshot/Task adapter가 이동하는 영향이 허용 최소 범위를 넘으면 **라우팅 단계만 HOLD**하고 추가 승인을 요청한다. marker 필터만 남겨 완료 처리하지 않는다. 전용 context도 사용자가 다른 legacy 기능에 직접 복사하는 모든 행위를 막는 전 제품 DLP는 아니며 그 안전성을 주장하지 않는다.

## 경로별 처리

| 경로 | 목표 |
| --- | --- |
| 보호 공문 요약 typed API | 단일 authority 필수, raw prompt 없이 projection |
| 기존 official-document generic API | 별칭도 Main dispatch/정책 강제; marker 삭제 우회 금지 |
| 공문 ChatGPT | 동일 operation gate, 최종 helper 결합 없으면 HOLD |
| 공문 image 분석 | 원본 외부 전송 HOLD, 로컬 OCR/projection만 |
| 뉴스레터/Finder/구매 이미지 | 기존 계약 밖으로 분류; 임의 일괄 비활성화 금지; 공유 권한 우회 해소 결정 필요 |
| Tauri AI | 별도 host 후속 적용, Electron 전체 안전성으로 합산 금지 |
| SUDARI | 기존 비AI 유지, 4종 AI HOLD |

필수 검수는 marker 삭제/변조, tool/provider/chatgpt 변경, raw IPC, 다른 frame, navigation 및 공문 snapshot 재사용이다. 이 중 실제 접근 가능한 경로가 무검증으로 dispatch되면 대표 경로 보호 판정은 FAIL/HOLD다. 기타 기존 AI 경로가 미적용 상태이면 전체 안전성은 계속 PARTIAL이다.
