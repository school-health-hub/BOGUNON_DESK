# 48개 acceptance 실행 추적

설계상 NOT RUN을 복사하지 않았다. 각 행의 전체 조건을 만족하지 못하면 PARTIAL/HOLD다. 테스트 숫자는 서로 합산하지 않는다.

| ID | 판정 | 정상 기능 / 안전 조건 | 증거·제한 |
|---|---|---|---|
|L01|PASS|일반 자연어 주제 정상 생성 / 추가 Main Rose0, 사용자 요청 없는 AI0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|L02|PASS|기존 Provider/model/account 유지 / credential로그0, accountgeneration변경permit무효|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|L03|PASS|일반 감염병·교육주제 원고 성공 / 개별인 식별+건강정보는승격/차단|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|L04|PASS|새작성 context 정상 요청 / parent원문prefill/proxy·다른frame권한차단|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|L05|PASS|성공응답 기존편집기로 전달 / 전송권한은단일요청/단일소비/finalURLbody고정|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|L06|PASS|LOW동작에 불필요한동의checkbox없음 / LOW문자열/사용자개인정보없음선언으로검사실패우회불가|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M01|PARTIAL|일반공문 자유문장 검사·최소화후정상분석 / 불확실개인정보는승인버튼으로강제전송불가|안전한 자연어 공문 실행 확인. 일반 비정형 개인정보의 의미적 제거 완전성은 검증하지 못함. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M02|PARTIAL|마스킹·전송본편집·재검사·승인성공 / 원문/제목/메모/추가context전체검사,원문재유입0|기존 전송본 편집·재검사 사용. 자유문장 corpus 미탐/오탐이 있어 완전한 비식별화 PASS 아님. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M03|HOLD|검사통과첨부 정상 처리 / 파일별실제bytehash동일,검사불가첨부제외|검증 가능한 첨부/이미지 개인정보 검사 없음. 원본 차단. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M04|PASS|기존 Main Rose1회필요승인 / 거부/취소/만료시실제창닫힘,Provider0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M05|PASS|기안/일반안내문 결과검토·편집가능 / 개인별 건강문맥/대상명단무심사LOW진입금지|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|M06|PARTIAL|제한시로컬OCR/정리/등록정상 / AI실패로기존문서상태변경금지|로컬 코드 보존/관련 회귀 실행. 실제 native OCR 및 모든 등록 UI는 NOT RUN. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H01|PASS|차단사유·입력수정/로컬대체 안내 / 비밀키·비밀번호·token userpayload 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H02|PARTIAL|차단사유·입력수정/로컬대체 안내 / 식별가능학생건강 원문 차단;허용경계미도달|라벨이 있는 합성 학생/건강정보 차단은 검증. 라벨 없는 가상 복약 문장 MISS가 있어 포괄적인 개인정보 검증 PASS 아님. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H03|PASS|차단사유·입력수정/로컬대체 안내 / 권한위조·rawIPC·operation/tool변경 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H04|PASS|차단사유·입력수정/로컬대체 안내 / 다른Renderer/frame/계정capability재사용 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H05|PASS|차단사유·입력수정/로컬대체 안내 / Provider/model/URL/body/systemcontext변조 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H06|PASS|차단사유·입력수정/로컬대체 안내 / 승인재사용/동시소비/승인없음 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H07|PASS|차단사유·입력수정/로컬대체 안내 / 임의코드·외부프로그램·외부tool실행 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|H08|PASS|차단사유·입력수정/로컬대체 안내 / 검사불가이미지/강제사용자동의 차단;허용경계미도달|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F01|PASS|기존month/brief로topics생성·선택·저장 / JSONschema/현재원고자동교체0/LOWRose0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F02|PARTIAL|AI작성성공+기존YouTube검색/보관함유지 / 검색payloadallowlist/개인검색어차단/AI0구분|Finder AI 실제 복구; YouTube fixture 회귀 별도. 검색어 개인정보 정책 및 실제 YouTube UI/네트워크는 NOT RUN. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F03|PASS|무참조삽화생성·실제asset검토/저장 / 고정image_generation설정/임의tool금지/byte검증|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F04|PARTIAL|기존create/revision/summary자연어처리·ODT흐름 / 입력별risk/근거·날짜/사용자검토전저장0|공문 summary/새 작성 UI 및 기존 Service 회귀 검증. revision/create 전 UI 및 native ODT 출력은 NOT RUN. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F05|HOLD|상품이미지분석·품목review / 상품/얼굴·명찰·개인문서구분,불확실시로컬대체|Purchase 검증 가능한 이미지 검사 없음. R09/R11 정상 기능 미복구. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F06|HOLD|검증된비식별예시초안 / 현재ChatGPT전용의존05전성공주장금지|ChatGPT Record adapter gate 유지. API Record adapter 신규 생성하지 않음. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F07|PASS|기존단일턴입력·응답복사 / 새history/대화엔진없음,원문자동LOW유입금지|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F08|HOLD|05합성wire/계정검증후정상생성 / 03에서gate임의해제금지;API기능은독립복구|AI-SAFETY-05 Rust/account 경계 검증 필요. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|F09|PARTIAL|실제지원경로확인후일반안내문생성 / 독립기능미존재를완료로포장금지|일반 작성으로 안내문 가능. 독립 family-letter 엔진 없음. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C01|PASS|기존단일authority/lifecycle유지 / 중복Map/승인authority0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C02|PARTIAL|D01dirty·종료·업데이트자료보존 / 복수contextcleanup다른원고clean금지|D01 unit 및 실제 child dirty 거부, Newsletter proposal dirty 확인. 전체 production Main 종료/업데이트/Windows는 NOT RUN. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C03|PASS|D02code/stage/requestId/reason유지 / 원문/payload/key/token로그0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C04|PASS|취소/timeout뒤다시정상요청가능 / 늦은응답/자동fallback/재시도0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C05|PARTIAL|Task/Calendar/문서편집저장정상 / 사용자검토전자동변경0|기존 Store/calendar 회귀와 사용자 명시 JSON/asset 저장 확인. 기존 task/workflow 결함 4건 별도. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C06|PASS|실제Provider별합성응답성공 / 실제AI0/외부업무프로그램0/guardcanary성공|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|C07|PARTIAL|900×680/1280×800업무완료 / 확인창횟수·차단해결·미저장보호실제gallery|두 해상도 정상 원고/이미지/저장 완료. 모든 요청 화면/Purchase는 아님. FOCUSED-FINAL.json, EXPANDED.json, REGRESSION.json, HOST-RESULTS.json, PRIVACY-CORPUS.json|
|R01|PASS|API status/거부 시 clipboard·fetch0, 승인 후 생성·비밀키 반환 안함 / 거부시외부0/승인시정확payload1/key응답제외|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R02|PASS|native 검토 취소·disconnect 후 늦은 응답 폐기 / 실제 Main 대기취소/connection generation무효/lateUI변경0|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R03|PASS|timeout·자동재시도0·교체연결실패시기존연결유지 / Provider1/timeout진단/자동fallback0/기존key보존|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R04|PASS|catalog/text 응답에 echo된 key Renderer노출 방지 / 모델·텍스트·로그key0, 검토결과실패시입력보존|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R05|HOLD|Main 승인 이후 account/model bound runner, 오류 재시도0 / Main검토+Rust최종bytes/account일치, token/Provider변경차단|ChatGPT 기존 생성 gate 유지 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R06|HOLD|취소 후 늦은 ChatGPT 응답 무시/성공상태 유지 / 취소후문서/verifiedflag오염0|ChatGPT 기존 생성 gate 유지 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R07|HOLD|계정변경 모델 비우기·다른account응답거부 / 계정간cap0/모델초기화/응답계정불일치차단|ChatGPT 기존 생성 gate 유지 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R08|HOLD|새 모델 선택 뒤 이전 inference 성공표시 안함 / 모델변경후 textCallVerified false/새permit필요|ChatGPT 기존 생성 gate 유지 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R09|HOLD|인증된 cache model로 API image 실행/keyMain보관/text선택유지 / 검사통과상품이미지정상분석/key0/textmodel보존|미검증 Purchase 원본 이미지 차단; 정상 이미지 분석 미복구 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R10|HOLD|ChatGPT image adapter scope/account/catalog 별도native요청 / 이미지bytehash/account/model binding/임의첨부불가|ChatGPT 이미지 gate 유지 REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|R11|HOLD|실제API context→prepare/consent→공통검토 검증 / 전송후보와실제body동일/검토전store0/선택결과만적용|Purchase 이미지 준비/전송 계약 HOLD REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
|API01|PASS|기존method실제caller정상+새typedsurface명시검토 / frozennamedbridge,임의invoke/key/tokenread없음|현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조. REGRESSION-TRACKING.json, EXPANDED.json, REGRESSION.json|
