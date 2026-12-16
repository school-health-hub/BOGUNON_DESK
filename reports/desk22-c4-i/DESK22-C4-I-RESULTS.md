# DESK22-C4-I 일반 문서 작성 HWPX 연계 결과

## 판정

**PASS — 독립 C4-I 후보**. 공식 beta.25 통합, 제품 패키징·출시·updater는 계속 HOLD한다.

- C3 기준: `fe2ea077fea15f3f42f4c0a76d2c1eaac0a9c634`
- 제품 Source: `2253e095e90fc2006d7fe0fa8ed4be242b8b985b`
- Windows QA Source: `c317947142a1ffaa19dc86e452c1ead59df71347`
- 브랜치: `feature/desk22-c4-general-writer`
- Windows Run: [49754259041](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49754259041) — SUCCESS
- Artifact: `16979922328`, SHA-256 `3719fb129b029a318ea4a5c49f4448a106aedbf1e91faf841335caa91a36581a`, 276,309 bytes, 만료 2027-01-15 08:52:52 UTC

## 일반 문서 작성 조사와 구현

실제 제품에는 별도 React 편집기가 아니라 sandboxed BrowserWindow인 `low-writer.ts`의 “일반 AI 작성” 흐름이 존재한다. 기존 흐름은 AI 요청 결과를 검토해 부모 화면으로 전달하며, 부모 문서나 학생자료를 자동으로 가져오지 않는다. C4는 이 화면에 AI 요청 입력과 분리된 수동 편집 가능한 “검토한 일반 문서” 영역을 추가했다. AI 호출 없이도 제목과 검토 원고를 작성할 수 있고, AI 결과가 있더라도 사용자가 명시적으로 HWPX 저장을 선택할 때만 변환한다. 기존 결과 전달과 AI 동의·개인정보 경고 계약은 변경하지 않았다.

지원 입력은 제목, 문단, 목록, 빈 줄·줄바꿈, Markdown 표, 한글·숫자·특수문자다. 병합 셀, 원본 서식·배치와 엔진 미지원 구조는 완전 보존한다고 안내하지 않는다. 기존 공문 ODT와 HWP/HWPX 흐름은 그대로 유지한다.

## Adapter와 권한 경계

- `general-writer` consumer는 `create-hwpx` 출력 grant만 허용한다. HWP/HWPX 읽기와 copy-edit는 거부한다.
- grant는 sender/frame에서 파생된 owner, consumer, operation에 동시에 결속한다.
- 입력·출력 grant는 분리되고 60초 TTL, 1회 소비, canonical path·identity 재검증과 no-clobber를 유지한다.
- low-writer preload는 capability, 출력 선택, HWPX 생성, 상태, 취소만 노출한다. 범용 IPC, 경로, 실행파일, argv, 환경변수는 노출하지 않는다.
- `kind: text`인 실제 general writer main frame만 문서 IPC를 사용할 수 있다. newsletter/image writer와 다른 renderer/frame은 거부한다.
- 기본 false flag와 unavailable 장애 격리를 유지하며 flag off에서는 probe·child 실행·다운로드가 발생하지 않는다.

## UX와 접근성

저장 중 중복 실행을 막고 `aria-busy`, polite live status, 취소 버튼, 성공·실패 메시지, 저장 버튼 focus 복귀를 구현했다. 오류는 파일 전체 경로를 노출하지 않는다. 반응형 좁은 화면 규칙과 Windows `forced-colors` 경계를 추가했다.

- axe-core serious/critical violation: 0 — PASS
- Windows 실제 키보드 저장 및 focus 복귀: PASS
- 200% 확대에서 저장 버튼·원고 접근: PASS
- Windows forced-colors emulation: PASS
- 실제 화면읽기 프로그램: **NOT RUN** (runner에 승인된 화면읽기 환경 없음)

자동 검사와 forced-colors emulation은 실제 보조기기 검증을 대체하지 않는다.

## 검증과 회귀

| 항목 | 결과 |
|---|---:|
| C3 상속 focused 41 + C4 신규 7 | PASS, 48/48 |
| ODT 핵심 저장 계약 | PASS, 2/2 |
| Main/Test TypeScript | PASS |
| Electron production build | PASS |
| C2/C3/C4 실제 Windows UI | PASS, 3/3 |
| HWPX 새 파일 저장·Main 서비스 재열기 | PASS |
| 한글·표·공백 경로·no-clobber | PASS |
| 실제 process cancel/timeout 및 잔여 process | PASS, 0개 |
| beta.24 대비 신규 회귀 | PASS, 0 |

동일 runner 비교 결과는 beta.24와 C4 모두 기존 실패 77건을 유지했고, `BASELINE_EXISTING=77`, `DESK22_NEW_REGRESSION=0`, `RESOLVED=0`이다. Pending 5건을 별도 유지했다. 테스트 삭제·skip·기대값 완화는 하지 않았다.

첫 Windows Run `49752854634`는 제품 저장이 아니라 QA 재열기 보조 명령이 `node.exe`를 선택한 harness 결함으로 실패했다. 실제 Main 서비스의 공식 읽기 grant를 경유하도록 고쳐 Run `49754259041`에서 PASS했다.

## 증거 보존

B2 `16959216535`와 C1 `16966613516`은 2026-12-30, C2 `16971356554`와 C3 `16975056615`는 2027-01-15 만료이며 GitHub API에서 모두 `expired=false`를 재확인했다. C4 Artifact도 API metadata와 upload log의 ID·크기·digest가 일치한다. 인증된 `gh run download`도 현재 Cloud에서 서명된 Azure blob URL HTTP 403을 반환했다. 승인된 비공개 장기 저장소가 없어 외부 업로드나 공개 Release는 생성하지 않았다.

## 잔여 위험

OS Job Object memory hard cap, 모든 Windows reparse tag의 handle 기반 검사, 제품 자체 네트워크 강제 차단, 실제 화면읽기 프로그램 검증과 재배포 라이선스 검토는 미해결이다. offline PASS는 폐기 가능한 runner에서 Electron outbound firewall을 적용한 결과이며 제품 자체 방화벽 보장을 의미하지 않는다. 엔진 리소스 83,108,165 bytes와 승인 manifest digest는 유지했고 builder/패키지 구성은 변경하지 않았다.

