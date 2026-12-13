# 기능별 복구 계획

단일 authority를 유지하고 feature status와 실제 정상 생성/저장 검수를 함께 완료한다. 전체 기능을 같은 schema로 바꾸지 않는다.

| 기능 | 실제 제한 | 입력별 정책·복구 범위 | 완료 증거 |
| --- | --- | --- | --- |
| F01 공문 요약 | legacy generate 차단, bounded common.official-summary-v1만 실행 | 일반 문서 MEDIUM; 새 비개인 일반 작성 LOW 가능 · official.summary 정책: 최소화·근거·Main 검토, bounded정책은 별도로 유지 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F02 공문 AI 분석/이미지 | OCR/로컬 분석은 유지, legacy AI generate는 HOLD | OCR 추출 텍스트 MEDIUM, 이미지 원본은 별도 검증 · official.analysis typed 정책, OCR snapshot·전송본 분리; 심화04 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F03 공문 업무 추출 | bounded 결과와 로컬 전달 유지; 일반 AI 부모 경로 차단 영향 | 부모 입력별 위험; 저장은 사용자 확인 · 03 응답·저장 계약 유지, 자동 후보화 개선04 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F04 공문 기안/수정 | legacy API/ChatGPT 생성 모두 Main gate HOLD | 실제 개인 없는 새 문서 LOW, 내부 원문/개인 문맥 MEDIUM · official.draft/revision 정책; 단어만으로 건강정보 차단 금지 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F05 가정통신문 | 전용 기능을 삭제한 것이 아님. 범용 AI 생성 HOLD의 영향 | 일반 집단 안내 LOW 가능, 개인 건강/대상명단 HIGH/차단 · 실제 지원 범위 확인 후 안내문 policy 또는 전용 operation 별도 검증 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F06 보건소식지 원고·재생성 | API Main blanket gate, ChatGPT generate gate 모두 HOLD | 일반 건강교육 LOW, 개인 사례/참조 내부문서 MEDIUM/HIGH · newsletter.text typed, 일반 주제 무추가Rose; 기존 parser/selection 유지 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F07 보건소식지 이미지 생성·편집 | API image gate HOLD. ChatGPT newsletter adapter의 이미지 지원은 원래 미지원 | 무참조 일반 삽화 LOW; reference 원본 MEDIUM/불명확 차단 · newsletter.image 별도 policy·기존 고정 image tool allowlist, byte hash와body 결합 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F08 Finder AI와 공개 검색 | AI generate만 HOLD; 비AI YouTube 검색·library는 02차단 대상 아님 | 공개 교육 검색 LOW, 검색어 개인정보는 차단/재분류 · finder.assist 정책 복구. 기존 검색을 B문법으로 바꾸거나 AI호출로 집계하지 않음 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F09 Purchase 이미지 AI 분석 | 실제 최종 API/ChatGPT service gate HOLD; 로컬 OCR/이미지 도구 유지 | 상품사진도 MEDIUM 기본, 얼굴/문서·개인정보 불확실 시 차단 · purchase.image 검사·crop·byte 결합·검토 복구, 못검사하면텍스트대체 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F10 생활기록부 AI 초안 | generateRecord gate HOLD; report import/local deidentification 유지 | 일반 예시/비식별 메모 MEDIUM, 식별 학생건강 원문 HIGH · record.draft 정책, 실제 현재 transport복구는05. API adapter 추가는 별도 연결승인 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F11 일반 자연어 AI 보조 | AiService.generate/ChatGptService.generate gate HOLD | 새 일반 작성 LOW, 작업 원문 가져오면 MEDIUM · 기존 UX의 단일턴 작성 복구. 새 대형챗봇·자유대화 엔진 신설 아님 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F12 기존 ChatGPT 생성 | 02 generate·Record·image gate. 인증·모델·disconnect 코드 유지 | 내용별 LOW/MEDIUM/HIGH와 별개로 final wire gate 미검증 · 03 연결/UI 보존 및 API독립복구, 최종계정·payload attestation05 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F13 연결·모델 및 text 시험 | API/ChatGPT 인증·모델 설정 유지; generate를 쓰는 text시험만 HOLD | 인증정보는 credential 전용경로, prompt에 넣으면HIGH · 기존credential보존, 시험도 정책하에 명시사용자요청/합성검증 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |
| F14 Tauri 별도 host AI | 02 Electron gate가 자동 적용된 경로 아님 | 입력별 정책 필요, 전제품적용완료 아님 · 초기03 Electron기능복구 범위와 구분; 별도host적용은후속승인 | 실제 typed IPC/최종 payload 합성 생성·기존 결과검토·취소·해당 저장 경로 + 우회 차단. 미존재/별도host/05 대상은 범위별 NOT RUN/HOLD 구분 |

건강교육 원고는 일반 주제를 허용하고 개인의 실제 건강상태와 구분한다. 무참조 이미지 생성과 사진 원본 전송은 별도 정책이다. Finder 비AI 검색은 복구할 차단 기능으로 잘못 세지 않고 회귀 보호한다. 공문/기안은 필요한 문장·필드만 전송하며 불확실한 개인정보가 남으면 로컬 처리와 수정 가능한 후보를 제공한다. Record의 실제 외부 실행은 ChatGPT에 종속된 현재 Source 사실을 반영하고 API도 이미 지원한다고 주장하지 않는다.

복구 우선순위와 의존 관계는 IMPLEMENTATION-PLAN을 따른다. API 작업을 ChatGPT05의 선행 완료에 묶지 않는다. 반대로 ChatGPT 관련 실패5건을 API 복구 성공으로 완료 처리하지 않는다.
