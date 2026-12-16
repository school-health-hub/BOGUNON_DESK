# DESK22-C3-I 공문 검토 UX·접근성·장시간 취소 결과

## 판정

**PASS — 독립 C3-I 후보**. 공식 beta.25 통합, 패키징, 출시 및 updater는 계속 HOLD한다.

- C2 기준: `bc2ef754bc4a6708805b3f570a346d55dc232c03`
- 제품 Source: `35031957b9a45c49ae04181667616b2e0d8a2215`
- Windows QA Source: `98be07e7d8b7bb2d77bc0f3511099720e99b2d4f`
- 브랜치: `feature/desk22-c3-document-review`
- Windows Run: [49743970132](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49743970132) — SUCCESS
- Artifact: `16975056615`, SHA-256 `d70d3e0f9c767222ba423635a69492d7aca6886350088171b42cb576ccfb733d`, 276,129 bytes, 만료 2027-01-15 07:51:49 UTC

## 표 구조 검토 구현과 한계

고정 IeumOffice 엔진의 실제 출력은 별도 표 AST가 아니라 단일 텍스트다. HWPX 생성·재열기 실측에서 Markdown 구분선과 후행 빈 셀, 셀 내부 `<br>`가 소실되고 `항목 | 값 | 비고` 형태가 반환됐다. C3는 이 실제 형식과 Markdown 표를 모두 행·열 검토로 표시한다.

- 본문과 표 영역을 분리하고 원문 전체는 별도 textarea에 그대로 유지한다.
- semantic `table`, `caption`, column header와 UI용 row header를 사용한다.
- 명시적으로 반환된 빈 문자열만 `빈 셀`로 표시한다.
- 열 수보다 짧은 행은 빈 셀로 추정하지 않고 `엔진 미제공`으로 표시한다.
- 병합 셀, 너비, 테두리, 글꼴, 원본 배치와 엔진이 제거한 줄바꿈은 복원·추정하지 않는다고 안내한다.
- 큰 표는 화면 검토를 200행·30열로 제한하고, 적용 원문에는 추출 텍스트 전체를 유지한다.
- 적용 전 변경 대상을 설명하고 확인 dialog 승인 후에만 편집 원고를 교체한다.

## 접근성

- `axe-core` 자동 검사: PASS, 자동 violation 0
- 실제 Windows Electron 키보드 흐름: PASS
- 적용 버튼 Enter → 확인 dialog의 취소 초기 focus → Tab → 적용 Enter → 편집 본문 focus를 확인했다.
- 표 scroll region은 이름과 keyboard focus를 제공한다.
- 진행·성공·실패 알림은 polite atomic live status이며 workspace는 `aria-busy`를 노출한다.

자동 검사 PASS는 전체 접근성 보장을 뜻하지 않는다. 화면읽기 프로그램별 읽기 방식과 고대비/확대 실사용 평가는 후속 통합 gate로 남긴다.

## 장시간 취소와 실행 안정성

실제 Windows `electron.exe`를 `ELECTRON_RUN_AS_NODE=1`로 재사용해 parent가 descendant Electron을 생성하는 합성 fixture를 실행했다. 사용자 취소, 완료 직전 취소, timeout, timeout·취소 동시 경합 네 시나리오에서 `CANCELLED` 또는 `TIMEOUT`으로 bounded 종료하고 각 parent/descendant가 모두 종료됨을 확인했다.

실제 공문 UI에서도 15,000행 합성 HWPX 읽기 중 취소를 제한 IPC로 전달했고 기존 편집 원고, 원본 SHA-256과 기존 결과를 보존했다. child launch error가 close 없이 무한 대기하던 가능성은 product process wrapper에서 즉시 tree termination 경로로 보강했다. 모든 UI와 harness 종료 뒤 4.266초의 bounded natural-drain 관찰에서 신규 `electron.exe` 잔여 프로세스는 0개다.

## 테스트와 회귀

| 항목 | 결과 |
|---|---:|
| C2 상속 focused 33 + C3 신규 7 | PASS, 40/40 |
| ODT 핵심 저장 계약 | PASS, 2/2 |
| Main/Test TypeScript | PASS |
| Electron production build | PASS |
| C2/C3 실제 Windows UI | PASS, 2/2 |
| 실제 process cancel/timeout 경합 | PASS, 4/4 |
| beta.24 대비 신규 회귀 | PASS, 0 |

기존 공문 UI 문구 기대값 1건과 준비되지 않은 Cloud native helper 실패는 C2에서도 동일한 `BASELINE_EXISTING`/환경 실패로 분리했다. 테스트 기대값을 완화하거나 skip하지 않았다.

## 범위 보호와 잔여 위험

Main 소유 dialog, opaque grant, sender/frame/operation 결속, 60초 TTL, 1회 소비, 원본 SHA, no-clobber, 기본 off, unavailable 격리와 기존 ODT/AI 계약을 유지했다. 실제 사용자 문서, 개인정보 또는 AI 호출은 사용하지 않았다.

OS Job Object memory hard cap, 모든 Windows reparse tag의 handle 기반 검사, 제품 자체 네트워크 강제 차단, 재배포 라이선스 검토는 해결된 것으로 판정하지 않는다. 이번 offline PASS는 폐기 가능한 runner의 Electron outbound firewall 적용 결과다. 엔진 리소스와 builder/package 구성은 변경하지 않았다.

Artifact upload log와 GitHub API metadata의 ID·크기·digest가 일치한다. 현재 Cloud의 시간 제한 blob URL은 HTTP 403을 반환해 zip 로컬 재다운로드 검증만 BLOCKED다.
