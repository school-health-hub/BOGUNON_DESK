# AI-SAFETY-01 설계 checkpoint — 제품 코드 변경 전 보존

승인 Base 99ed065f0c10de6381968906ed9be42034d18681. branch feature/common-ai-safety. 이 문서와 AI-CALL-PATHS.md는 신규 제품 코드를 수정하기 전에 작성한다. checkpoint SHA는 Git log 및 최종 Source manifest에서 확인한다.

## 적용 선택

기존 공문작업실의 텍스트 summary 문맥에 '안전 텍스트 요약'을 제공한다. 기존 AI 문서 요약/이미지 분석/create/revision의 모든 자유 텍스트 기능을 재설계하지 않는다. 새 operation ID common.official-summary-v1는 전용 IPC만 사용하고 legacy generate tool로 등록하지 않는다. 기존 AiService/Provider/Vault/net.fetch를 재사용한다. ChatGPT 새 경로·이미지 원본·첨부는 HOLD. 다른 기존 AI 경로의 안전성은 후속 적용 필요로 명시한다.

## 개인정보 정책 및 한계

정규식 미탐 한계 때문에 임의 자연어·파일에 대한 완전 익명화를 보증할 수 없다. 허용된 비식별 업무 라벨과 제한된 공용 업무 어휘(보건교육 자료 제출/연수 결과 보고/교육 일정 안내 등), 명시된 절대 날짜, 일반 제출방법·준비자료로 이루어진 작은 텍스트 문법만 지원한다. 이름/식별/건강정보 라벨은 해당 값 전체를 로컬 제거한다. 지원하지 않는 라인/자유문장/코드/URL/제어문자/중복필드/잘못된 날짜/첨부는 fail-closed. unknown을 조용히 생략해 성공 처리하지 않는다.

원본 검사→라벨 기반 로컬 마스킹→기존 ai-privacy와 확장 신호 재검사→전송 필드의 정적 공용 어휘/엄격한 날짜 문법 검증→최소 투영→최종 Provider body 구성→사용자 전체 전송본 검토. 입력 원본은 IPC 처리 지역 변수 이후 보유하지 않는다. Main에는 검증된 최소 후보만 짧게 보관. 자유 텍스트 업무 요약의 일반적 지원은 PARTIAL/HOLD이며 검증된 부분집합만 PASS 가능. 이미지 보호 PASS 주장 금지.

## 승인 계약

Main AiService 인스턴스의 공통 AiSafetyRequests가 prepare→approve(native reviewSend)→execute를 관리한다. owner는 handler에서 검증한 WebContents 객체+mainFrame scope를 사용하고 Renderer가 owner/계정 값을 보내지 못한다. account scope는 기존 서비스의 connection generation(키 비노출)으로 구분한다. Provider/모델/요청ID/기능ID/목적/첨부[]/개인정보 정책 버전/실제 URL과 Provider body의 SHA256/owner/frame/시각/만료를 결합. 단일 토큰은 Main randomUUID, 메모리 한정. 준비/승인 유효기간 120초 기본값(검토 UX); 실제 승인시각 별도 기록. 최대 보유량 제한, 만료 timer(unref)와 완료/실패/취소/계정·모델 변경/Renderer 종료 시 파기.

Renderer는 requestId 또는 token만 전달, payload 수정은 원본을 다시 prepare하여 재검사·재승인. native review 중 dispose/새 prepare/계정 변경은 결과 폐기. execute는 현재 connection과 최종 body를 다시 만들고, 동기적으로 승인 검증·소비한 뒤 즉시 동일 body를 기존 generateAiText/aiJson으로 보낸다. JS await 경계 전에 소비하여 중복 경쟁 방지. generateAiText에 선택적 최종 body 검증 callback을 두어 실제 조립된 payload와 승인 payload를 대조, 기존 네트워크 스택 복제 없음. safe execute는 callback 필수. 자동 retry/Provider failover 없음.

## 응답 계약

기존 imageAnalysis의 JSON parser를 electron-p0 공통 pure module로 이동·재수출하여 기존 import 계약과 테스트를 유지한다. 새 공통 safety 응답 검증은 그 parser를 재사용한다. summary는 AI 요약·미검증, checks는 AI 제안/확인 필요. task의 title/evidence는 최소 전송 source의 실제 인용과 공용 업무 항목에 일치해야 후보로 표시. 제출처·방법·자료는 source 근거 없으면 사실에서 제외. 날짜는 명시된 절대 유효 날짜가 source와 evidence에 있을 때만 명시됨, 상대/연도없음/불가능/불일치는 확인 필요로 표시하고 후보의 date/due에 자동 주입하지 않음. 명령/URL/코드는 plain text 데이터로만 처리하며 실행 capability 없음. 응답 근거는 '원본 전체'가 아니라 검토·전송한 최소 텍스트임을 명시한다. 별도 분석 엔진을 만들지 않는다.

## Renderer/저장

기존 OfficialDocumentAiConfirmation UI의 전체 전송문 textarea를 안전 경로에서는 읽기 전용으로 재사용하고 변경 시 후보 파기/재준비. Provider/model/첨부없음/마스킹 검토/차단/만료/실행/응답 검토 상태 표시. 결과 검토는 기존 OfficialAiWorkflow result 및 SummaryTaskReview/기존 업무 Store 사용. 자동 문서 apply/업무 저장 없음. D01 UpdateWorkGuard/dirty와 D02 diagnostic을 재사용. 결과 stale 및 epoch 취소 검증 유지.

## QA

기존 Cloud Host의 sandbox/production preload/Main factory/실제 Store 구성을 참고한 개발 전용 Host. 실제 AiService는 합성 credential 연결을 기존 connectFromClipboard 경로로 하고 카탈로그/응답은 deps.fetch 최종 경계에서만 주입. global fetch/HTTP(S)/Electron session 등 실제 outbound 경계는 차단·계수. 테스트 switch나 auth bypass를 운영 코드에 추가하지 않는다. native confirmation은 Host에서 승인·거부로 주입했음을 보고한다. 원문/토큰/자격증명은 구조화 증거에서 제외. Main/Renderer/Tests 타입→집중 테스트/필요 회귀→최소 Host build→실제 Electron 두 해상도 검증. Source와 QA/report commit 분리, 일반 push만.

## 자원 preflight

Cloud Linux 가용 disk 약29GiB/RAM 약16GiB, swap0. 기존 /workspace/scratch/sudari-skill05-tools 의존성 및 공식 Electron45.2.1 SHA256 검증 runtime 재사용. 출력 artifacts/common-ai-safety, 격리 데이터 /workspace/scratch/common-ai-safety-qa. 기존 QA 증거/소스/캐시 삭제 없음. Windows F: 규칙 N/A. local baseline 별도 git archive(업무 소스 보호), merge/이식 없음.
