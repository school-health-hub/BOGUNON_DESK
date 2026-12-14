# Cloud DESK17 · DESK20 운영 통신 주소 계약

제품 고정 SHA `feaee2d0c38807306049f6e9d0bec21b698ad9a6`에서 DESK17 일정·할 일 동기화 설정은 공식 origin `https://app.bogunon.com`을 정확히 비교해 허용한다. 기존 `.vercel.app` 호환 규칙을 유지한다. 다른 `bogunon.com` 서브도메인, 유사 호스트, 비기본 포트를 포함한 다른 공식 origin, HTTP, 자격증명, 경로·쿼리·프래그먼트가 들어간 origin 설정은 거부한다.

| 대상 | 현재 계약 |
|---|---|
| DESK17 운영 API | 기존 `https://bogunon.vercel.app` 유지. `GET`·`POST /api/desktop/work-items`만 허용 |
| 공식 앱 origin | 설정 검증에서 허용. 제공된 운영 조사 기준 `app.bogunon.com`은 Vercel로 HTTP 307 응답 |
| 운영 전환 조건 | 비인증 경계부터 시작해 공식 호스트에서 리디렉션 없는 API 직접 응답과 올바른 권한·메서드 계약을 검증한 뒤 별도 변경 |
| 네트워크 보호 | `redirect:'error'`, `credentials:'omit'`, 선택된 origin으로만 승인된 계정 토큰 전송 |
| 활성화 | DESK17 기본 OFF. 운영 DB, 사용자 자료, 토큰 저장, outbox 및 운영 배포 설정 변경 없음 |
| BOGUNON 웹 열기 | Desktop Palette의 기존 Vercel 외부 링크 유지. shell 브라우저 탐색 링크와 DESK17 API origin을 별도 결정 |
| SCHOOL WORKSPACE | 별도 설정과 경로의 기존 Vercel origin 유지 |

Main·Renderer TypeScript와 합성 집중 검사 42개가 통과했다. 공식 origin과 Vercel origin에서 동일 경로·메서드·토큰 전달·리디렉션 거부를 확인했다. 실제 로그인과 운영 API 호출은 수행하지 않았다. [집중 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49211960251)

암호화 Windows Artifact `16716457837`의 내장 Source는 `582ffe319b3b03c6266d92c2128ec4ade6ad8f21`이며 공식 origin 허용 추가분을 포함하지 않는다. 기존 동기화 주소를 사용하는 해당 후보의 검수는 유효하다. 공식 origin 호환성이 필요한 배포본에는 새 소스의 모듈이 내장돼야 한다. 이번에는 운영 endpoint 전환을 수행하지 않으며 기존 최종 후보를 재생성하지 않았다.
