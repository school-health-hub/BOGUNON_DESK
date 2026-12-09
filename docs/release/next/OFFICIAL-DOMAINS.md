# 독립 도메인 전환 · 다음 출시 인계

## 기준 및 적용 범위

후속 소스의 기준은 일반판 동결 HEAD `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`이며 작업 브랜치는 `codex/official-domains-next-release`다. 기존 실행본·beta.16 FINAL-04·Draft·업데이트 피드·main·OAuth 심사 후보를 수정하거나 재빌드하지 않았다. 이 문서는 최신 통합/출시/OAuth 인계에 덧붙이는 현행 주소 부록이며 과거 심사 기록을 대체하지 않는다.

공식 주소 목록은 루트 README의 ‘최신 공식 사용자 안내 주소’ 및 `electron-p0/official-links.ts` 참조. 향후 Release Notes·설치 안내서·사용자 매뉴얼은 해당 주소를 사용한다. 기존 beta.16 후보 파일·Manifest·해시·과거 QA·심사 제출 기록은 당시 상태 그대로 유지한다.

## 제품 변경

- Main의 `openBogunon` 사용자 WEB 열기 목적지만 https://app.bogunon.com 으로 변경한다.
- About에 통합/DESK/다운로드/가이드/개인정보/약관/지원 안내를 제공한다. 기존 URL 검증·외부 브라우저 열기 IPC를 재사용하고 범용 IPC나 권한을 추가하지 않는다.
- 버전 변경·패키징·업데이터 발행·배포 없음. 다음 출시 담당자는 해당 커밋의 제한 변경만 통합하고 Windows에서 공식 링크 외부 브라우저 열기를 확인한다. 기존 실행본 QA PASS를 새 바이너리에 자동 승계하지 않는다.

## 인증 주소 보호

app.bogunon.com → bogunon.vercel.app HTTP 307은 사용자 제공 운영 정보이며 이 작업에서 Vercel/Supabase를 변경하지 않는다. `src-tauri/src/launcher.rs`의 인증 Origin, API Base, Supabase 프로젝트/redirect, Electron PKCE/loopback/deep link, BFF Origin, Google Calendar Client/Scope는 변경하지 않는다. 기존 vercel.app 주소는 유지한다. 사용자용 링크 상수는 인증 설정으로 재사용하지 않는다.

## OAuth 심사 현황 및 확인

사용자 지시에 따라 **2026-12-10 최종 보완 영상 제출 완료 / Google 승인 PENDING**을 운영자 보고 상태로 기록한다. Cloud 작업 시각(2026-12-09)과 보고 날짜가 다르므로 실제 콘솔 제출 시각 또는 승인 결과를 독립 검증했다고 주장하지 않는다.

Google Cloud 콘솔 직접 접근 도구/인증이 없어 Branding readback은 NOT VERIFIED다. 운영자는 Google Cloud → 프로젝트 `bogunon-desk` → Google Auth Platform → Branding에서 다음 비밀이 아닌 항목만 확인한다. 이미 일치하면 변경하지 않는다.

| 항목 | 최신 공식 값 |
|---|---|
| Application home page | https://desk.bogunon.com |
| Privacy policy | https://desk.bogunon.com/privacy |
| Terms of service | https://desk.bogunon.com/terms |
| Authorized domains | bogunon.com 포함 여부 |

현재 심사 중 변경이 필요하면 ChatGPT 담당자가 심사 상태와 기존 제출 증거를 함께 확인한다. 신청 취소·Scope·OAuth Client·Publishing/Production 상태 변경·영상 재촬영·심사 후보 재빌드는 수행하지 않는다. 도메인 구매·연결·Search Console 인증 완료는 사용자 보고이며 직접 콘솔 확인과 구별한다.

## 다음 출시 확인 항목

1. 제품 공식 링크를 실제 브라우저에서 열고 다운로드/가이드/법적 문서/지원 대상이 맞는지 확인.
2. 사용자 WEB 링크는 app.bogunon.com으로 안내하되 기존 인증·API Origin은 그대로인지 diff 확인.
3. README 최신 주소 부록을 사용자 매뉴얼·설치 안내·새 Release Notes에 재사용. 과거 QA/제출 파일에는 소급 치환하지 않음.
4. ChatGPT 담당자의 Branding readback을 첨부. 운영 Vercel/Supabase 변경은 이 소스 작업과 분리.
