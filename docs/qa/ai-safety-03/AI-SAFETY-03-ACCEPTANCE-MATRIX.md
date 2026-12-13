# 기능 정상 동작과 보안의 동등 acceptance

모든 항목은 NOT RUN이다. 03A에서는 기존 테스트/Host를 재실행하지 않았다. 새로운 Source에서 기능 성공과 차단을 함께 확인하며 기존 PASS 개수를 합산하지 않는다.

| ID | 기능 | 정상 업무 합격 기준 | 안전 합격 기준 | 실제 검수 경계 | 상태 |
| --- | --- | --- | --- | --- | --- |
| L01 | LOW | 일반 자연어 주제 정상 생성 | 추가 Main Rose0, 사용자 요청 없는 AI0 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| L02 | LOW | 기존 Provider/model/account 유지 | credential로그0, accountgeneration변경permit무효 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| L03 | LOW | 일반 감염병·교육주제 원고 성공 | 개별인 식별+건강정보는승격/차단 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| L04 | LOW | 새작성 context 정상 요청 | parent원문prefill/proxy·다른frame권한차단 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| L05 | LOW | 성공응답 기존편집기로 전달 | 전송권한은단일요청/단일소비/finalURLbody고정 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| L06 | LOW | LOW동작에 불필요한동의checkbox없음 | LOW문자열/사용자개인정보없음선언으로검사실패우회불가 | 실제 Main context/production preload/기존Service/최종syntheticfetch/확인창계수 | NOT RUN |
| M01 | MEDIUM | 일반공문 자유문장 검사·최소화후정상분석 | 불확실개인정보는승인버튼으로강제전송불가 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| M02 | MEDIUM | 마스킹·전송본편집·재검사·승인성공 | 원문/제목/메모/추가context전체검사,원문재유입0 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| M03 | MEDIUM | 검사통과첨부 정상 처리 | 파일별실제bytehash동일,검사불가첨부제외 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| M04 | MEDIUM | 기존 Main Rose1회필요승인 | 거부/취소/만료시실제창닫힘,Provider0 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| M05 | MEDIUM | 기안/일반안내문 결과검토·편집가능 | 개인별 건강문맥/대상명단무심사LOW진입금지 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| M06 | MEDIUM | 제한시로컬OCR/정리/등록정상 | AI실패로기존문서상태변경금지 | Main검사/후보/실제Rose/최종payload/기존문서·Task경로 | NOT RUN |
| H01 | HIGH | 차단사유·입력수정/로컬대체 안내 | 비밀키·비밀번호·token userpayload 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H02 | HIGH | 차단사유·입력수정/로컬대체 안내 | 식별가능학생건강 원문 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H03 | HIGH | 차단사유·입력수정/로컬대체 안내 | 권한위조·rawIPC·operation/tool변경 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H04 | HIGH | 차단사유·입력수정/로컬대체 안내 | 다른Renderer/frame/계정capability재사용 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H05 | HIGH | 차단사유·입력수정/로컬대체 안내 | Provider/model/URL/body/systemcontext변조 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H06 | HIGH | 차단사유·입력수정/로컬대체 안내 | 승인재사용/동시소비/승인없음 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H07 | HIGH | 차단사유·입력수정/로컬대체 안내 | 임의코드·외부프로그램·외부tool실행 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| H08 | HIGH | 차단사유·입력수정/로컬대체 안내 | 검사불가이미지/강제사용자동의 차단;허용경계미도달 | 실제 Main handler/권한/authority/최종네트워크 guard | NOT RUN |
| F01 | 뉴스레터텍스트 | 기존month/brief로topics생성·선택·저장 | JSONschema/현재원고자동교체0/LOWRose0 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F02 | Finder | AI작성성공+기존YouTube검색/보관함유지 | 검색payloadallowlist/개인검색어차단/AI0구분 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F03 | 교육이미지 | 무참조삽화생성·실제asset검토/저장 | 고정image_generation설정/임의tool금지/byte검증 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F04 | 공문·기안 | 기존create/revision/summary자연어처리·ODT흐름 | 입력별risk/근거·날짜/사용자검토전저장0 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F05 | Purchase | 상품이미지분석·품목review | 상품/얼굴·명찰·개인문서구분,불확실시로컬대체 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F06 | Record | 검증된비식별예시초안 | 현재ChatGPT전용의존05전성공주장금지 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F07 | 일반AI보조 | 기존단일턴입력·응답복사 | 새history/대화엔진없음,원문자동LOW유입금지 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F08 | ChatGPT | 05합성wire/계정검증후정상생성 | 03에서gate임의해제금지;API기능은독립복구 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| F09 | 가정통신문 | 실제지원경로확인후일반안내문생성 | 독립기능미존재를완료로포장금지 | 해당실제UI/Service/parser/기존저장·출력;NOTRUN범위명시 | NOT RUN |
| C01 | 공통 | 기존단일authority/lifecycle유지 | 중복Map/승인authority0 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C02 | 공통 | D01dirty·종료·업데이트자료보존 | 복수contextcleanup다른원고clean금지 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C03 | 공통 | D02code/stage/requestId/reason유지 | 원문/payload/key/token로그0 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C04 | 공통 | 취소/timeout뒤다시정상요청가능 | 늦은응답/자동fallback/재시도0 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C05 | 공통 | Task/Calendar/문서편집저장정상 | 사용자검토전자동변경0 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C06 | 공통 | 실제Provider별합성응답성공 | 실제AI0/외부업무프로그램0/guardcanary성공 | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| C07 | 공통 | 900×680/1280×800업무완료 | 확인창횟수·차단해결·미저장보호실제gallery | 합성ElectronHost+실제MainRose+productionpreload+실제격리store | NOT RUN |
| R01 | 일반 AI 보조/공문·뉴스레터·Finder | API status/거부 시 clipboard·fetch0, 승인 후 생성·비밀키 반환 안함 | 거부시외부0/승인시정확payload1/key응답제외 | 원래기능테스트 + 신규policy/권한test, 03B API | NOT RUN |
| R02 | API 생성 취소·계정해제 | native 검토 취소·disconnect 후 늦은 응답 폐기 | 실제 Main 대기취소/connection generation무효/lateUI변경0 | 원래기능테스트 + 신규policy/권한test, 03B API | NOT RUN |
| R03 | API 오류 복구/연결 유지 | timeout·자동재시도0·교체연결실패시기존연결유지 | Provider1/timeout진단/자동fallback0/기존key보존 | 원래기능테스트 + 신규policy/권한test, 03B API | NOT RUN |
| R04 | API 자격증명 누출 방어 | catalog/text 응답에 echo된 key Renderer노출 방지 | 모델·텍스트·로그key0, 검토결과실패시입력보존 | 원래기능테스트 + 신규policy/권한test, 03B API | NOT RUN |
| R05 | ChatGPT 일반 생성 | Main 승인 이후 account/model bound runner, 오류 재시도0 | Main검토+Rust최종bytes/account일치, token/Provider변경차단 | 원래기능테스트 + 신규policy/권한test, 05 연계 | NOT RUN |
| R06 | ChatGPT 생성 취소 | 취소 후 늦은 ChatGPT 응답 무시/성공상태 유지 | 취소후문서/verifiedflag오염0 | 원래기능테스트 + 신규policy/권한test, 05 연계 | NOT RUN |
| R07 | ChatGPT 계정 전환 | 계정변경 모델 비우기·다른account응답거부 | 계정간cap0/모델초기화/응답계정불일치차단 | 원래기능테스트 + 신규policy/권한test, 05 연계 | NOT RUN |
| R08 | ChatGPT 모델 교체/정확한 상태 | 새 모델 선택 뒤 이전 inference 성공표시 안함 | 모델변경후 textCallVerified false/새permit필요 | 원래기능테스트 + 신규policy/권한test, 05 연계 | NOT RUN |
| R09 | Purchase 이미지 분석 | 인증된 cache model로 API image 실행/keyMain보관/text선택유지 | 검사통과상품이미지정상분석/key0/textmodel보존 | 원래기능테스트 + 신규policy/권한test, 03B 이미지 | NOT RUN |
| R10 | Purchase ChatGPT 이미지 분석 | ChatGPT image adapter scope/account/catalog 별도native요청 | 이미지bytehash/account/model binding/임의첨부불가 | 원래기능테스트 + 신규policy/권한test, 05 연계 | NOT RUN |
| R11 | Purchase 승인·분석 전체경로 | 실제API context→prepare/consent→공통검토 검증 | 전송후보와실제body동일/검토전store0/선택결과만적용 | 원래기능테스트 + 신규policy/권한test, 03B 이미지 | NOT RUN |
| API01 | 공개API호환성 | 기존method실제caller정상+새typedsurface명시검토 | frozennamedbridge,임의invoke/key/tokenread없음 | Base原테스트+생산caller·reflection조사+승인APIcontract | NOT RUN |

기능별 gate: 해당 기존 정상 기능 + 새 안전 조건 + UX + 기존 저장/취소 회귀를 모두 만족해야 복구 완료다. ChatGPT05·별도Tauri·실제Windows·실제API는 별도 범위로 표시한다. 일반자유문장 지원/미탐 한계를 합성 corpus와 함께 공개하고 분류 오탐률·미탐 사례를 숨기지 않는다. 확인창 없는 LOW라도 final consume 검증은 생략하지 않는다.
