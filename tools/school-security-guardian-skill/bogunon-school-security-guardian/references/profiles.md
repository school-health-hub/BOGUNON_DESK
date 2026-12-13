# 제품과 기술의 선택

제품 ID는 CLI 첫 인자다. 제품명만으로 기술을 추정하지 마라. 아래는 변경에서 확인할 항목이다.

제품 | ID | 확인 범위
---|---|---
BOGUNON DESK | desk | 개인 생산성, Electron 호출 창과 입력, 공문·첨부, 파일·로컬 저장, Google OAuth·계정, AI 전송, 설치본 서명
SUDARI | sudari | Registry·Manifest 권한, 사용자 승인, 외부 도구와 파일 범위, 선택형 AI
BOGUNON 모바일 | mobile | 계정별 일정·업무, 양방향 동기화 충돌·중복, API 접근, 사용 중인 RLS
BOGUNON SIGNAGE | signage | 관리자와 장치 인증, 학교별 콘텐츠, 이미지·파일 송출 및 공개 범위
온라인 보건실 | clinic | 교직원·관리자·학교 경계와 확인된 민감정보 처리 흐름
교직원 교육센터 | education | 교직원·전자서명·연수·출석·제출물·학교별 관리자 권한
공식 홈페이지 | website | 관리자, 다운로드·업데이트 경로, 배포물 무결성, 지원 정보와 외부 연결

- 변경이 실제로 거치는 기술만 `tech`에 넣어라. Electron은 `ipc`, Firebase Auth·Firestore Rules는 `firebase`, Supabase Auth·RLS는 `supabase`, 웹 클라이언트와 서버는 `web`, 설치·서명은 `update`다. 전용 확장이 없는 기술은 UNSUPPORTED로 설명하고 관련 공통 규칙만 검토하라.
- 배열은 검토 단위에서 확정한 적용 목록이다. 생략은 미확인, 빈 배열은 적용 대상 없음이다. 일부만 확인했다면 확인된 단위를 분리하라. 목록에 없는 미확정 기술을 결과에서 N/A로 단정하지 마라.
- Health Data Guard는 `clinic` 전용이다. 확인된 항목만 `features`에 지정하라. 방문 visit, 검사 exam, 질환 diagnosis, 투약 medication, 요보호 protection, 감염병 infection, 상담·응급 care, 결합 식별 linkage다. 실제 운영 자료를 가져오지 마라. 다른 제품은 전용 규칙 N/A다. 건강 관련 용어나 링크로 학생 건강기록 관리 기능을 추정하지 마라.
- DESK와 SUDARI의 공문·첨부·이미지에는 민감정보가 섞일 수 있다. AI When Needed, 마스킹, 전송 전 승인과 최종 범위, 응답 검증, 업무 실행 승인 및 로그 제외가 연결되는지 확인하라. 공급자 설정이나 정상 콘텐츠 생성만으로 위험을 단정하지 마라. `connections.seen`은 인접한 호출명 단서다. 런타임 통제의 실제 작동은 미검증이다.
- 신규 제품은 임의로 유사 제품 ID에 매핑하지 마라. 기능·처리 항목과 필요한 확장을 정리하고 프로파일 확정 전 실행은 NOT RUN으로 두어라.
