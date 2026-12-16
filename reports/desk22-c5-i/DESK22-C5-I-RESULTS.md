# DESK22-C5-I 보건소식지 HWPX 원고 출력 연계 결과

## 판정

**PARTIAL — HWPX 독립 후보 기능은 PASS, 기존 PNG/PDF의 Windows 실제 렌더 완료 검증은 BLOCKED**. 공식 beta.25 통합, 제품 패키징·출시·updater는 계속 HOLD한다.

- C4 기준: `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`
- 제품 Source: `3c2ff2753d3b59de7784c4b39d32511fe0ead83f`
- Windows QA Source: `49d166ccd670063edf68d446fedc2fc5cc359cfe`
- 브랜치: `feature/desk22-c5-newsletter-hwpx`
- Windows Run: [49774409457](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49774409457)
- Artifact: `16989615519`, SHA-256 `8d5ac692607db75f86f0dbaa02380c766bf2c872814d7d9cd0c71b81f9470042`, 277,696 bytes, 만료 2027-01-15 10:49:37 UTC

## 실제 구조 조사와 구현

보건소식지는 `NewsletterProject` v1을 저장 단위로 사용한다. 프로젝트에는 제목, 6개 정규 주제, 각 주제의 `aiGenerated` 및 선택적 `userEdit`, revision/history/output history가 있다. 발행 정보는 디자인 상태의 학교명과 호수로 관리하고 이미지·레이아웃은 원고와 별도다. AI 제안은 명시적 적용 전까지 프로젝트 확정 원고가 아니며 기존 AI 동의 계약을 그대로 유지한다.

C5는 기존 PNG/PDF 출력 UI 옆에 별도 “HWPX 원고 저장” 흐름을 추가했다. 저장 버튼을 누른 순간 확정 프로젝트를 snapshot으로 만들고, 각 주제는 `userEdit ?? aiGenerated`만 사용한다. 이후 편집은 저장 snapshot을 바꾸지 않으며 hidden prompt, 시스템 메시지, asset, 디자인 데이터와 학생·교직원 자료를 자동 수집하지 않는다. 기존 프로젝트를 수정하지 않고 새 파일만 생성한다.

지원 요소는 소식지 제목, 학교명·호수, 주제 소제목, 본문, 문단·빈 줄, 목록, 엔진이 받는 Markdown 표, 한글·숫자·특수문자다. 이미지, 장식, 폰트, 복잡한 배치, 병합 셀과 원본 디자인은 재현하지 않으며 저장 전에 이 한계를 안내한다. OCR, 외부 이미지 다운로드와 PDF 변환은 추가하지 않았다.

## 권한·안전 계약

- `newsletter` consumer는 capability, `create-hwpx` 출력 grant, HWPX 생성, 자기 작업 조회·취소만 허용한다. 읽기와 copy-edit는 금지한다.
- grant는 sender/frame/consumer/operation에 결속되고 60초 TTL, 1회 소비, 입력·출력 분리, canonical path 재검증과 no-clobber를 유지한다.
- 작업도 owner와 consumer에 결속하여 다른 consumer의 job 조회·취소를 거부한다.
- renderer는 경로, 실행파일, argv, 환경변수나 범용 IPC를 전달할 수 없다.
- 기본 false flag, engine unavailable 장애 격리, 원본 SHA 보호와 경로·프로세스 보호 수준을 유지한다.

## UX와 접근성

PNG/PDF와 수정 가능한 HWPX 원고를 명확히 분리했다. 저장 중 중복 실행 차단, 취소, `aria-busy`, live status, 경로를 숨긴 오류, 완료·취소 후 focus 복귀를 구현했다. 실제 Windows 검증 중 비활성 버튼에 즉시 focus하던 결함을 발견해 busy 해제 후 focus하도록 제품 코드를 수정했다.

- axe-core serious/critical violation: 0 — PASS
- Windows 키보드 저장, focus 복귀, 200% 확대, forced-colors emulation — PASS
- 실제 화면읽기 프로그램 — **NOT RUN**

자동 검사는 실제 보조기기 검증을 대체하지 않는다.

## 검증과 회귀

| 항목 | 결과 |
|---|---:|
| C4 상속 focused 48 + C5 신규/보강 9 | PASS, 57/57 |
| ODT 핵심 저장 계약 | PASS, 2/2 |
| Main/Test/Renderer TypeScript | PASS |
| Electron production build | PASS |
| C2/C3/C4/C5 실제 Windows UI | PASS, 4/4 |
| C5 HWPX 새 파일 생성·Main 서비스 재열기 | PASS |
| snapshot·consumer 격리·no-clobber | PASS |
| cancel/timeout 및 잔여 Electron process | PASS, 0개 |
| 기존 PNG/PDF UI·component 계약 | PASS |
| 기존 PNG/PDF Windows 실제 렌더 완료 | **BLOCKED_RUNNER_RENDER_TIMEOUT** |
| beta.24 대비 신규 회귀 | PASS, 0 (`BASELINE_EXISTING=77`, Pending 5) |

Windows runner에서 기존 PNG 출력은 세 차례 각각 60초와 180초 bounded timeout 안에 renderer 응답이 끝나지 않았다. HWPX 변경이 기존 renderer를 수정하지 않았고 동일 component 회귀 및 실제 출력 UI 계약은 통과했지만, 완료 파일까지 확인하지 못했으므로 PNG/PDF 실제 출력 PASS로 올리지 않았다. 테스트를 skip하거나 기대값을 완화하지 않고 별도 제한으로 분류했다.

## 증거 보존

B2 `16959216535`와 C1 `16966613516`은 2026-12-30, C2 `16971356554`, C3 `16975056615`, C4 `16979922328`은 2027-01-15까지이며 GitHub API에서 `expired=false`를 재확인했다. 인증된 `gh run download`도 현재 Cloud에서 서명된 Azure blob URL HTTP 403을 반환한다. 승인된 비공개 장기 저장소가 없어 외부 업로드나 공개 Release는 만들지 않았다.

## 잔여 위험

OS Job Object memory hard cap, 모든 Windows reparse tag의 handle 기반 검사, 제품 자체 네트워크 강제 차단, 실제 화면읽기 프로그램, Windows runner의 기존 PNG/PDF renderer timeout 및 재배포 라이선스 검토는 미해결이다. offline 검증은 폐기 가능한 runner에서 Electron outbound firewall을 적용한 결과로 제품 자체 방화벽 보장을 의미하지 않는다. 엔진 83,108,165 bytes와 승인 manifest digest는 유지했고 builder·패키지 구성은 변경하지 않았다.
