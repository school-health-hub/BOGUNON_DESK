# DESK22-C1 독립 제품 연결 후보 결과

## 판정

**PASS — 독립 C1 후보**. 공식 제품 통합, beta.25 반영, 패키징 및 출시는 계속 HOLD한다.

- 기준: B2 제품 checkpoint `66c685086f74a0587381ed43c60a66ca835d6006`
- 제품 Source checkpoint: `2e063df` (`feat(document-engine): add gated product adapter`)
- 검증 Source: `773fe3f6552bba88e5d58ee8b5cd512a7b06fa91`
- 브랜치: `feature/desk22-c1-product-adapter`
- Windows Run: [49726273997](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49726273997) — SUCCESS
- Artifact: `16966613516`, SHA-256 `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470`, 271,170 bytes, 만료 2026-12-30 05:37:15 UTC

## 구현

- Main 소유 `ProductDocumentAdapter`, grant store와 제한 IPC를 추가했다.
- grant는 UUID, sender/frame/operation/consumer에 결속되고 60초 TTL, 1회 소비, 입력·출력 분리 정책을 적용한다.
- 입력은 canonical path, 파일 identity(dev/ino/size/mtime), SHA-256을 job 직전에 재검증한다.
- 출력은 Main dialog가 결정하며 부모 identity 재검증과 no-clobber를 적용한다.
- preload는 여덟 개 typed 문서 method만 노출한다. renderer는 path, 실행파일, argv, env를 전달할 수 없다.
- feature flag는 기본 false다. 비패키징 격리 QA profile에서만 고정값 `c1-local-qa`로 활성화된다.
- 서비스는 lazy 생성되며 off 상태에서는 probe, 초기화, child 실행, 다운로드를 하지 않는다.
- 엔진 누락·변조·실행 실패는 문서 기능만 unavailable로 만들고 기존 앱 부팅을 보호한다.
- 기존 `OfficialDocumentService`와 ODT 저장은 교체하거나 변경하지 않았다.

## 검증 결과

| 항목 | 결과 | 증거 |
|---|---:|---|
| B2 focused 17 + C1 신규 10 | PASS, 27/27 | Windows workflow focused JSON |
| Main/Test TypeScript | PASS | Run step 6 |
| Electron production build | PASS | Run step 6 |
| 실제 Electron Main/preload/제한 IPC | PASS | Playwright 1/1, 14.1초 |
| flag off / unavailable 격리 | PASS | 실제 Electron harness |
| HWP 읽기, HWPX 읽기·생성·편집·재열기 | PASS | 합성 fixture, 실제 엔진 |
| 한글·공백 경로, 한글 본문·표 | PASS | 실제 Windows harness |
| 원본 SHA, no-clobber, grant/frame 격리 | PASS | 실제 harness + 단위 계약 |
| timeout/cancel/cleanup | PASS | B2 focused + C1 harness, 잔여 Electron 0 |
| offline runner | PASS | Electron outbound firewall rule 적용 중 정상 처리 |
| beta.24 대비 신규 회귀 | PASS, 0 | 기존 77 / 신규 0 / 해결 0 |
| 공식 asset/manifest | PASS | installer/manifest 고정 digest 확인 |

Cloud 전체 회귀는 알려진 환경/기준선 결과인 75 test FAIL, 1 suite FAIL, unhandled 9를 재현했다. Windows 동일 조건 비교에서는 파일 경로와 test identity를 정규화하여 `BASELINE_EXISTING 77`, `DESK22_NEW_REGRESSION 0`, `RESOLVED 0`으로 판정했다.

## QA 결함 수정 이력

첫 실행은 고정 installer 내부의 중첩 NSIS `app-64.7z`를 staging하지 못해 실패했다. B2 QA의 검증된 추출 방식을 선택 적용했다. 다음 실행에서는 QA profile이 승인 임시 root 밖에 있어 제품 경로 보호가 차단했고, 하네스만 수정했다. 실제 계약 통과 뒤 Windows Chromium 파일 handle 정리 경합을 제한 재시도로 해결했다. 마지막으로 서로 다른 worktree 절대 경로를 동일 테스트의 identity로 사용한 분류기 결함을 저장소 상대 경로 정규화로 해결했다. 보안 정책이나 테스트 기대값은 완화하지 않았다.

## 증거 보존

Artifact API metadata와 workflow upload log의 digest가 일치한다. 현재 Cloud에서 GitHub blob의 시간 제한 URL이 HTTP 403을 반환하여 최종 zip의 로컬 재다운로드 검사는 BLOCKED다. Run 내부 생성·업로드 및 digest 검증은 성공했다. B2 Artifact `16959216535`는 2026-12-30까지 유지된다. 승인된 장기 비공개 저장소가 없으므로 공개 Release나 임의 외부 업로드는 만들지 않았다.

## 범위 보호

beta.25, B2 동결 branch, main, 기존 UI/AI 계약, updater, builder extraResources, NSIS/Portable, 운영 환경과 Release를 변경하지 않았다. 실제 사용자 문서나 개인정보는 사용하지 않았다.
