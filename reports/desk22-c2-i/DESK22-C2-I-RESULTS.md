# DESK22-C2-I 공문 작업실 독립 UX 연결 결과

## 판정

**PASS — 독립 C2-I 후보**. 공문 작업실의 HWP/HWPX 사용자 흐름과 실제 Windows Electron 검증을 완료했다. 공식 beta.25 통합, 패키징, 출시 및 DESK22-D는 계속 HOLD한다.

- 기준: C1 최종 `830c31976ff62da84b5c461d423d38552efb38e9`
- 제품 Source: `d3c3c1ff8fb79317a54f4fb252824c3aeacbb381`, 안전 오류 보강 `9baaca56da0f5b0653371aab2fa4f22dbd368b03`
- Windows 검증 Source: `eee028f65dbcc7aca95ecde909b18b0f8a26afd4`
- 브랜치: `feature/desk22-c2-official-document`
- Windows Run: [49736412020](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49736412020) — SUCCESS
- Artifact: `16971356554`, SHA-256 `896ae1805f061137a3c9327356fcbc9b9d437d56db6b645ac9224c841f075e60`, 272,755 bytes, 만료 2027-01-15 06:56:02 UTC

## 구현

- 기존 공문 작업실 구조와 `OfficialDocumentService`를 유지하고 `ProductDocumentAdapter` 기반 HWP/HWPX 진입점을 추가했다.
- Main 소유 open/save dialog와 불투명 grant만 사용한다. renderer는 파일 경로, 명령, argv 또는 환경변수를 전달하지 못한다.
- 가져온 문서는 받은 공문 검토 영역에 먼저 표시하고, 별도 확인 대화상자의 `원고에 적용` 이후에만 기존 원고를 바꾼다. 취소 시 편집 상태를 보존한다.
- 구조화 원고는 HWPX 새 사본으로만 저장한다. 원본 직접 편집과 기존 결과 덮어쓰기는 거부한다.
- 처리 중 중복 실행을 막고 취소, 진행/성공/실패 상태와 focus 복귀를 제공한다.
- feature flag는 기본 false이며 격리 QA profile의 고정값에서만 켜진다. 엔진 unavailable은 기존 ODT 흐름과 앱 부팅에 영향을 주지 않는다.
- 출력 충돌의 내부 오류를 사용자 경로를 노출하지 않는 정제된 `CONFLICT` 안내로 변환했다.

## 검증 결과

| 항목 | 결과 |
|---|---:|
| C1 27 + C2 신규 6 focused 계약 | PASS, 33/33 |
| Main/Test TypeScript | PASS |
| Electron production build | PASS |
| 실제 Electron Main/preload/제한 IPC/UI | PASS |
| HWP/HWPX 가져오기 및 검토 후 적용 | PASS |
| HWPX 사본 저장·재열기, no-clobber | PASS |
| 한글·공백 경로, 원본 SHA-256 | PASS |
| flag off / unavailable / 기존 ODT 동작 | PASS |
| cancellation·임시 폴더·잔여 Electron 정리 | PASS, 잔여 0 |
| outbound 차단 runner에서 로컬 처리 | PASS |
| beta.24 대비 신규 회귀 | PASS, 0 |

기존 ODT 회귀 대상 8건 중 7건은 통과했다. 나머지 1건은 C1 기준선에도 동일한 오래된 UI 문구 기대값(`이 PC에서 작성`)으로, 현재 제품 문구(`이 PC에서 편집 · AI 전송은 별도 확인`)와 어긋난 `BASELINE_EXISTING`이다. C2 범위에서 테스트 기대값이나 관련 제품 기능을 변경하지 않았다.

## 변경 범위와 충돌 후보

제품 변경은 공문 renderer helper/workspace, 제한 IPC의 정제 오류 매핑과 신규 계약 테스트에 한정했다. QA 변경은 C2 전용 Windows workflow와 실제 Electron UI harness다. `builder.json`, updater, Release, AI 동의 계약, main, beta.25 후보를 변경하지 않았다. 향후 beta.25 통합 시 공문 workspace와 Main bootstrap/preload 주변의 병렬 변경만 충돌 재검토가 필요하다.

## 증거와 제한

모든 fixture는 합성 정보다. 구조화 JSON과 원본/결과/manifest/CLI SHA, 환경, focused JSON, 회귀 JSON, process cleanup을 Artifact에 저장했다. Run upload log와 GitHub API metadata의 digest·크기·ID가 일치한다. 현재 Cloud의 시간 제한 blob URL은 HTTP 403을 반환해 zip 로컬 재다운로드 검증은 BLOCKED다. 초기 Windows 실행의 실패는 시작 안내, selector 및 screenshot 수집 timeout 등 QA harness 결함이며 실제 보호 계약을 완화하지 않고 수정했다.

재배포 라이선스 검토, OS Job Object, 모든 Windows reparse tag의 handle 기반 검사, 제품 자체 네트워크 강제 차단은 미해결 위험이다. 이번 offline PASS는 폐기 가능한 runner에서 Electron outbound firewall을 적용한 결과이지 제품 자체 방화벽 보장을 뜻하지 않는다.

추가 엔진 리소스는 없다. C1의 고정 엔진 83,108,165 bytes와 승인 manifest SHA-256 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`를 그대로 사용했다.
