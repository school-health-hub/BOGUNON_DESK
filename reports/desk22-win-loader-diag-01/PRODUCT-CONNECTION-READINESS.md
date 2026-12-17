# PRODUCT-CONNECTION-READINESS — DESK22-LICENSE-CLOSURE-05 + WIN-LOADER-DIAG-01

**판정: NOT READY / HOLD (제품 연결 구현·엔진 포함 RC).** 본 TRACK P는 연결 설계와 승인 조건을 작성하는 범위다. 제품 수정, 패키징, 운영 엔진 활성화, 새 제품 실행·회귀 검증은 모두 NOT RUN. 이음오피스 0.14.2를 유지한다.

## 1. 기준과 선행 Gate 해석

- 제품: `d231581a0072cc047e156544912ccbca40f967e2`; R5 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`; 전체 통합 참조 QA `2db12ff331c6d87442f9d9328e1490eb517c8559`.
- 이전 L04 [PROVENANCE-AND-NOTICE-PLAN](https://github.com/school-health-hub/BOGUNON_DESK/blob/af986423054f12a86fbee98f4c979fb607c13670/reports/desk22-license-closure-04/PROVENANCE-AND-NOTICE-PLAN.md)·[SUPPLIER-RECEIPT-RECORD](https://github.com/school-health-hub/BOGUNON_DESK/blob/af986423054f12a86fbee98f4c979fb607c13670/reports/desk22-license-closure-04/SUPPLIER-RECEIPT-RECORD.json) 상태는 WAITING_FOR_SUPPLIER, 당시 발송/회신 기록 없음. 이후 사용자가 확인한 공급자의 코드 사용 동의는 보고된 동의(사용자 확인)로 보존하며 같은 코드 사용 허락을 반복 요청하는 Gate로 만들지 않는다. 동의 범위를 제3자 구성의 개별 의무, 실제 링크/빌드 범위, 재배포 조건 또는 최종 출시 승인까지 확대 해석하지 않는다. 이미 확보한 1,500파일·SPDX 49개·tarball 증거의 반복 수집은 불필요. 공식 CJS metafile/actual included dependency·PDFium actual link/notice·hwp5/rhwp resolved linkage·라이선스/한컴 고지의 실제 배포 적용과 최종 재배포 판단은 별개다. L05가 새로운 근거를 확보하면 해당 최종 gate 원장 기준으로 갱신하며 여기서 승인을 대신하지 않는다.
- [POC04 결과](https://github.com/school-health-hub/BOGUNON_DESK/blob/209dd1c92cb8659f1ea3539cc3eac74c38c375e4/reports/desk22-win-isolation-poc-04/WIN-ISOLATION-POC-04-RESULTS.md): [Run 49949315455](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949315455) 및 [49949478371](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949478371)에서 합성 suspended token/zero capability·DACL differential·Job readback의 좁은 PASS, resume 후 두 차례 `0xC0000142` DLL 초기화 실패. Child file/network 단계 실제 미도달; 표준 사용자 NOT RUN·S07 BLOCKED, S01 종전 strict FAIL 유지. Loader-DIAG-01이 원인을 분리하거나 최소 child 시작 문제를 해결하더라도 실제 Electron run-as-node/IeumOffice, ACL·egress·Job memory cap·handle 경합 및 실제 표준 사용자로 확대 판정하지 않는다.
- 기능을 다시 검증한 것으로 표기하지 않는다. 고정 제품 QA [Regression02](https://github.com/school-health-hub/BOGUNON_DESK/blob/2db12ff331c6d87442f9d9328e1490eb517c8559/docs/qa/BETA25-FINAL-REGRESSION-02/BETA25-FINAL-REGRESSION-02.md) 1,965 PASS / 66 FAIL / 5 Pending / 신규 0, [GUI RECOVERY01](https://github.com/school-health-hub/BOGUNON_DESK/blob/2db12ff331c6d87442f9d9328e1490eb517c8559/docs/qa/BETA25-FINAL-GUI-RECOVERY-01/BETA25-FINAL-GUI-RECOVERY-01.md) 합성 소식지 출력·저장·재실행 PASS를 참조한다. 엔진 실제 UI 5건은 [R5 기능 보고서](https://github.com/school-health-hub/BOGUNON_DESK/blob/d62110a70a91e50f6bbe7b61d9f367d929a5b821/reports/DESK22-R5-RESULTS.md) 및 이전 통합 후보 [Run 49901793370](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49901793370)의 승인 범위다. 기존 failure 전체를 출시 적합으로 간주하지 않는다.

## 2. 현재 제품의 실제 연결 경계와 최소 변경 후보

고정 제품의 파일을 GitHub에서 읽기 전용으로 확인했다. 아래 파일군은 **추후 구현 승인 후 diff 허용 후보**이며 현재 변경하지 않는다. Full ref: `https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/`.

| 위치 | 현재 계약 | 연결 시 변경 최소 범위 |
|---|---|---|
| [feature-config.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/feature-config.ts) | `!packaged && qaProfile && optIn==='c1-local-qa'`. 패키지에서는 항상 false | 기본 off 계속 유지; 승인된 profile과 서명·무결성·broker preflight를 모두 갖춘 QA/RC에서만 별도 activation. Renderer, 일반 환경변수, 임의 경로 override로 packaged activation 못 함. |
| [main.mts:661–675](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/main.mts#L661-L675) | lazy factory; dev/QA root; `process.execPath`, `allowedRoots:[qaPaths.root??userData]`, `document-engine-tmp`. Main 전용 native dialog, IPC 등록 및 dispose | 기존 IPC/권한 검사/대화상자를 그대로 두고 factory에서 고정 packaged resource resolver와 검증된 native broker 객체 연결. 기존 root를 C:\ 또는 사용자 전체 폴더로 넓히지 않는다. |
| [process.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/process.ts) | Node 모드 Electron 자식, 환경 최소화, 30초 timeout·출력 제한 및 taskkill | 승인된 Windows broker launch port로만 대체. 서명된 helper, suspended Job/token/ACL/환경 검증, cancel/exit/parent death 확인, no fallback. LPAC/DLL 미해결 상태이면 절대로 spawn으로 되돌리지 않는다. |
| [grant-store.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/grant-store.ts)·[path-policy.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/path-policy.ts) | opaque 60s 1회 grant, owner/frame/consumer/op 및 path/sha/identity 결속, Node lstat·realpath 및 root 경계 | Main 선택 직후 native handle 권한 발급. parent/leaf 식별·tag·local volume·no replacement 조건의 지속 pin, handle이 grant TTL과 revoke에 맞추어 닫힘. `consume` 반환은 broker ticket(내부 전용)으로 연결. Existing exact validation을 제거하지 않음. |
| [service.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/service.ts) | snapshot, original SHA 재검증, staging+readback+hardlink no-clobber, 결과 일회 소비·60s TTL, 1 job/30s/25MiB I/O/2MiB text | Broker-backed file/scratch/launch ports 주입, 동일 handle에서 snapshot·source recheck·no-replace publish·cleanup. 일반 Windows path 재열기/unchecked unlink fallback 금지. Capabilities true는 현재 manifest만 통과하는 계약이 아니라 실제 broker readiness까지 추가하고, 모든 job 전에도 검증. |
| [product-adapter.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/product-adapter.ts) | consumer별 select, read/create/edit/cancel/status; full path 제거한 응답만 반환 | 공개 method/schema 동일. 필요 시 내부 grant→broker ticket 전달만 수정. Engine unavailable 상태에서 새 대화상자, grant 발급, 작업 개시가 일어나지 않도록 Main에서 차단. |
| [product-ipc.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/main/document-engine/product-ipc.ts) | enabled=false에서 lazy adapter factory/engine probe 미호출, sender lifecycle revoke; unavailable shape 이미 구현됨 | 새 channel 없이 기존 capabilities false, `ENGINE_UNAVAILABLE` 및 sanitized message 재사용. factory 최초 실패/권한 소멸/종료 경합 처리만 보강 가능. |
| 새 native broker 파일군(예정, 경로 미확정) | 현재 제품에는 없음 | Job/LPAC 또는 동등 승인 격리, safe handle & workspace ops, typed internal request-response, bounded diagnostics. Standalone POC를 그대로 배포용 helper로 넣지 말 것. helper resource·실행 파일·signer·version pin 및 source 승인 별도. |
| manifest.ts / builder / staging / notice | v0.14.2와 manifest digest 고정; package-contract HOLD; resource 미포함 | 라이선스 승인 후 실제 distribution set과 고지 정합성, broker 별도 signer/digest 및 Windows resources mapping 검토. 엔진 resource의 기존 digest/파일 전체를 승인 없이 재생성하지 않음. |

### 유지할 파일·계약 (변경 금지 기본값)

`electron-p0/document-engine-protocol.ts`, `electron-p0/product-document-protocol.ts`, `preload/preload.cts`, `preload/low-writer-preload.cts`, `preload/sudari-writer-preload.cts`의 공개 bridge와 채널 그대로 유지. 두 작성기 preload에는 create-only 메서드만 있다. Renderer, 공문 ODT의 별도 CLI, 보건소식지 PNG/PDF export, 수다리의 native hide/reopen·설정 handoff, R4 lifecycle 및 existing updater/AI consent를 기본 변경 범위에서 제외한다.

현 Main의 `documentConsumerForWriterSender`는 `low-writer.ts`에서 기록된 text window/URL/frame과 sender를 검증하여 general-writer/sudari만 정한다. 이 승인 경계를 generic channel로 교체하지 않는다. Main 일반 renderer는 `assertSender` 및 adapter의 exact consumer/operation 검증을 유지. 비인가 renderer가 capability, dialog, 파일, runtime, executable/argv/environment를 구성할 권한은 없다.

## 3. 권한과 실행 계약 (제품 연결 이후의 제안)

```
동일 renderer / preload → 기존 Main IPC + ProductDocumentAdapter
 → Main이 고정한 사용자 선택 권한 → 검증된 Windows broker
 → 승인된 engine/runtime (격리된 child, private job workspace만)
 → 검증된 결과 → broker handle 기반 no-replace publish
 → 기존 renderer 결과/status
```

1. Flag off / B 내부 RC: adapter factory 및 broker preflight까지 0회; 기존 UI가 capability unavailable를 받는다. A 승인 전에는 설치본 엔진 활성화를 하지 않는다.
2. A 제한 QA 활성화: 신뢰된 제품과 엔진·broker hash/signature/version/ABI, 승인된 OS/SKU·filesystem, 표준 사용자 권한 및 격리 readback 확인. Child launch마다 검증 반복한다. S의 합성 POC PASS만으로 실제 engine ready를 만들지 않는다.
3. OS file dialog 결과를 무조건 허용하지 않는다. 내부 broker가 실제 승인된 local 파일/출력 parent handle 하나와 작업 종류를 결속해 준다. Input/output grant 분리, 일회·60s TTL, owner/frame/consumer 검사를 유지하고 revoked/navigated/destroyed frame의 handle과 job 즉시 종료한다. 보호 root 외 path 스캔, 다른 user workspace, network/UNC, ADS, reparse 경합, 일반 folder 권한 확대 금지.
4. Child가 읽을 수 있는 것은 정확한 승인 engine/runtime resource와 해당 job snapshot, 쓸 수 있는 것은 특정 workspace뿐이다. 지원 filesystem/경로를 만족하지 못하면 기능 unavailable/PATH_FORBIDDEN 등 기존 제한 반환값으로 거부한다. 선택된 원본이나 output destination을 engine process에 직접 넘기지 않는다.
5. Engine이 반환한 HWPX 결과를 기존 ZIP 검증·파일 size·재열기·hash 기준으로 broker staging에서 다시 검증한다. 기존 출력 collision, rename 경합, 취소·검증 실패에는 생성하지 않고 원본 보존. Main crash 시 broker+child Job lifetime 및 private scratch 정리, 재부팅 cleanup까지 검증. 기존 path 기반 실패 cleanup의 unlink fallback 금지.
6. Loader, token, DLL, privilege, resource validator, signature, cap, policy 및 broker protocol 어느 하나 실패 시 unsafe child 실행 금지, state unavailable. 일반 child/AC-only/no capability verification 제거/권한 상승/방화벽·loopback 예외/fallback/upstream 실행을 자동 복구라 부르지 않는다. 앱 부팅과 기존 원고, ODT, 뉴스레터 PNG/PDF, 수다리 native UX 등 비엔진 작업에는 영향 없어야 한다. 사용자는 안전한 오류 안내만; diagnostics에는 문서 내용/절대 경로/PII/토큰 없음.

## 4. 기존 기능 보존/검증 범위

| 기능 | 구현안의 보존 경계 | 승인 후 실제 검증 |
|---|---|---|
| HWP/HWPX read, 공문 작업실 | 공식 문서 consumer, 읽기 전용 snapshot·검토 후 사용자 원고 적용 | 한글·표·공백경로, 원본 SHA, malformed/oversize, 취소, 경로/권한 부정 검증 |
| HWPX create 및 copy-edit | create/replace_text 제한, 입력·출력 별도 grant; 공문만 edit/read 가능 | 새 결과 실제 재열기·내용·hash, 기존 대상 collision 성공적으로 거부, 원본 불변 |
| 일반 작성 | create-only, 사용자가 검토한 Markdown | 동일 검토 UX 및 no-clobber, 입력 유지, 취소·focus 복귀 |
| 소식지 | create-only, 확정 publication snapshot; 기존 PNG/PDF 별도 유지 | HWPX 실제 생성/재열기 + 기존 PNG/PDF 실제 출력/저장/정상 종료 |
| 수다리 | create-only reviewed draft, hidden prompt/대화 자동 저장 없음; AI consent 변경 금지 | HWPX actual save/readback, keyboard/focus, assistant hide/reopen/설정 handoff; 실제 AI 호출 안 함 |
| lifecycle | 30s/limit, safe cleanup, owner revoke, original hash 및 no-clobber, 60s TTL 유지 | cancel/timeout/race/force terminate, Job counts 0, no leak, 기존 파일/원고 보호 |
| feature off/unavailable | 기존 ODT/PNG/PDF/AI UI 등 독립 기능 | engine/broker missing, corrupt, 격리 실패, loader crash, OS 미지원에서 spawn 0 및 정상 다른 기능 |

원본 서식/병합표 완전 복원, HWP 직접 편집/생성, PDF/DOCX 변환, 실제 클라우드 AI, 화면읽기 실기/한컴 교차 호환 등 기존 미검증·미지원 항목을 범위 확대하지 않는다.

## 5. 연결 승인·엔진 포함 RC의 절차와 통과 조건

| 순서 | 선행 조건 | 이번 상태 |
|---|---|---|
| P0 | L05에서 사용자 확인 공급자 코드 사용 동의를 인정(중복 허락 요청 금지)하고, 제3자 실제 포함 대상의 provenance·고지/개별 재배포 의무를 별도로 종결하거나 명시적 미결로 관리. OS loader diagnostic 결과의 정확한 범위 구분 | 공급자 코드 사용 동의 사용자 확인됨; 제3자 의무 종결 및 새 L/S 결과는 별도, 이전 POC04 BLOCKED |
| P1 | 실제 Windows 11 표준 사용자(non-admin/non-elevated)에서 정상 isolated child start; token/Job/DACL differential·actual file/IPv4/IPv6/기타 승인 egress denial, no child escape. Job strict memory 문제의 근거와 승인된 hard cap, 지원 handle/reparse 경합, forced exit/cleanup | BLOCKED/NOT RUN 항목 다수. Admin runner의 좁은 PASS를 대체 증거로 못 씀 |
| P2 | 독립 synthetic Electron 45.2.1 Node mode + 동일 승인된 IeumOffice v0.14.2 runtime actual HWP/HWPX read/create/edit/readback과 취소·자원 한도. OS policy 및 표준 사용자 확인. 안전 파일 input/output 및 confinement·child lifetime 실증 | NOT RUN |
| P3 | P0~P2의 기록을 근거로 제품 연결 후보의 좁은 diff 범위(위 파일군), 보안 helper 서명·cost·잔여 위험 승인 요청 | **제품 연결 NOT READY.** P0~P2가 미완료이면 코드 구현/기능 activation을 우선하지 않음 |
| P4 | 승인된 별도 source/worktree에서 제품 adapter/port 통합 및 flag-off; focused unit/IPC/Windows actual GUI regression. 기존 `document-engine.test.ts`, `product-adapter.test.ts`, `staging.test.ts`, 공문·소식지·general/sudari UI, output/quit tests 보존. 변경 scope와 기존 source 깨끗함 확인 | NOT RUN |
| P5 | 기존 1,500개/83,108,165 bytes 및 pinned manifest `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`(구성 불변일 때) 또는 새 승인 manifest, exact notices 포함, broker/runtime/version digest 및 서명, ASAR/extraResources matcher 확인. A/B 분리, NSIS x64 먼저 standard-user 설치·repair·uninstall·crash/rollback 확인, portable 별도 | NOT RUN/HOLD; 실제 제품 signing·라이선스·OS 보안 검증 전에 엔진 포함 RC 생성 금지 |
| P6 | 실제 설치 후보에서 focused 및 지정 전체 회귀 identity 비교 신규 0, 기존 66 FAIL/5 Pending 출시 영향 개별 분리, physical Windows/DPI/dual monitor/real OS file dialog 범위 통과, 원본·사용자 데이터 안전 및 증거 고정 | NOT RUN/HOLD. 전역 출시·Release/updater 승인 별도 |

기존 로컬 CLOSURE-01 제출물 `DESK22-DISTRIBUTION-CLOSURE-01-HANDOFF.zip`의 `ENGINE-PACKAGING-DESIGN.md` A/B profile 원칙을 재사용한다. 당시 문서 전용 local Git SHA를 제품 SHA 또는 원격 HEAD라고 주장하지 않는다. 패키지 CWD root 기준 extraResources mapping, `process.resourcesPath`, 기존 RunAsNode fuse/ABI 영향, offline 고지 및 기존 앱 Pretendard·Sniglet 실제 staging(제품 build.mjs는 QA 폴더의 Sniglet을 명시 복사), 설치본 signing과 추가 비용 미확인 상태를 별도 Gate로 남긴다. 새 결제·관리자 권한·보안 예외 없이 추진한다.

**결론:** L05 및 WIN-LOADER-DIAG-01 결과가 진전되어도 선행 안전성·재배포 Gate가 모두 충족되기 전 Adapter/Main 연결을 승인 요청할 준비가 되었다고 표시하지 않는다. 기존 승인 기능과 R5/beta.25 동결 Source를 계속 보존한다. 엔진 제외 제한 내부 RC와 A 엔진 포함 목표를 분리한다. 이 작업은 설계만 작성했으며 제품/원격 수정이나 패키징·빌드·실제 엔진 시험은 수행하지 않았다.
