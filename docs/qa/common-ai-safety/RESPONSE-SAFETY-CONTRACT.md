# 응답 안전

기존 renderer/official-document/imageAnalysis의 officialImagePrompt/parseOfficialImageAnalysis를 electron-p0/main/ai-safety/official-analysis.ts로 이동하고 원래 import에서 재수출했다. parser 자체의 schema/필수 항목/type/evidence/D02 실패 검사는 유지. 별도 분석 엔진을 만들지 않았다. 기존 Renderer 날짜 변환/업무 후보/Store 연결은 그대로 재사용.

새 main/ai-safety/response는 기존 parser 결과를 검토한 최소 전송 텍스트와 대조한다. title/evidence는 허용 업무 문자열과 실제 source/evidence를 모두 만족해야 한다. 확인되지 않은 업무는 EVIDENCE_MISMATCH. 투영 정책에 없는 공문 제목/기관/대상은 사실로 전달하지 않는다. 제출처/방법/자료는 정확한 라벨+값의 근거가 없으면 fact에서 제거하고 원문 미확인 제안으로 표시한다.

summary는 AI 요약·미검증, checks는 AI 제안·미검증. 날짜는 원문에 명시된 유효한 YYYY-MM-DD가 source/evidence에 있을 때 source-explicit. 상대·연도없음·불가능·불일치는 needs-confirmation이고 후보 deadline에서 제거한다. 수행일·긴급/우선순위 추론은 후보에 주입하지 않는다. 근거 범위는 원문 전체가 아닌 사용자 검토 후 전송한 최소 텍스트다. AI가 말하는 의미 전체를 진실로 보증하지 않는다.

응답은 JSON→plain React text/readonly textarea만. shell/code/URL/승인 우회/파일 수정 문구는 데이터이며 자동 실행·링크 열기 없음. 자동 문서 apply·업무/일정 저장 없음. 사용자 결과 검토→기존 SummaryTaskReview(기본 미선택)→선택→기존 최종 확인→LocalWorkspaceProvider/Main IPC/LocalTaskStore 저장. 기존 Calendar 계약/D01/D02 유지. 취소/문서 version 변경/epoch 불일치면 늦은 응답 폐기, 기존 원문·원고·기존 결과 유지.
