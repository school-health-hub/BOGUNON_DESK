# BETA18-STABILIZATION-01 — D01/D02 제품 안정화 및 Electron 집중 검수

2026-12-13 KST. **판정: 승인된 TaskEditor·공문 AI 수정 및 집중 검수 PASS / 제품 전체 출시 CONDITIONAL·HOLD**.

## 기준과 보존

| 구분 | SHA / 상태 |
|---|---|
| 기존 설치 후보 제품 | `954eb97338592e19b6d301166fe7d3fb05a1fe5c` — 기존 EXE/Artifact 보존 |
| 안정화 분기 기준 | `9a2654921c6a383b72addf2b55be6b31b1326534` |
| 기존 개발 Host | `aaad1cf8564c84814824198ca6a8c4e255f77312` |
| 신규 브랜치 | `fix/beta18-stabilization` |
| 수정 제품 Source | `99ed065f0c10de6381968906ed9be42034d18681` |
| 1차 수정·검증 Source | `1575d39a31d8c16c2df3e698730333762cf9d837` |
| 증거 보존 | 이 보고서 및 `beta18-stabilization/<Source>/` — 보고서/증거 커밋과 제품 Source 구분 |

작업 시작 시 integration 브랜치가 정확히 9a265492임을 확인했다. 954eb973→9a265492는 후손 관계이며 제품 디렉터리 변경은 없었다. 신규 브랜치는 9a265492에서 생성했다. 최종 수정 Source의 merge-base도 9a265492다. 두 독립 기능 브랜치를 merge/cherry-pick하지 않았다.

integration `9a265492`, beta.17 `cce545a9`, main `b44c6c64`, SUDARI `100a20d5`, NEWSLETTER `59560772` 원격 유지 확인. 독립 SUDARI Skill Engine을 포함하여 다른 브랜치에 쓰기 작업을 하지 않았다.

## D01 — 미저장 할 일 보호

원인: LocalTasksPanel의 TaskEditor가 편집 값을 React state에만 보관하고 UpdateWorkGuard에 등록하지 않았다. 동일 Renderer의 기존 종료 승인 경로가 registry가 비었다고 판단했다.

수정:

- 기존 업무와 새 업무의 편집 기준값을 메모리에만 보관한다. 제목·날짜·기한·분류·중요도·D-Day·상세 정보 등의 변경을 판별한다.
- 미저장 또는 저장 진행 상태를 기존 `useUpdateWorkGuard`에 등록한다. 저장 성공 시 기준값을 갱신하고 차단을 해제한다.
- 실패 시 기준값을 바꾸지 않아 입력과 기존 업무를 유지한다. 실제 저장 결과 전에는 종료 승인을 차단한다.
- 입력 취소, 새 업무 전환, 다른 업무 수정, 대화상자 닫기에서 기존 WorkConfirmation을 사용한다. 취소하면 입력을 그대로 유지한다.
- `입력 취소`는 저장된 업무를 삭제하지 않는다. 기존 업무는 마지막 저장값으로 돌아가며, 새 업무는 입력 전 상태로 돌아간다.
- 기존 NativeWorkspace close hook도 같은 닫기 확인에 연결했다. 실제 OS 닫기 버튼 검증은 NOT RUN이다.
- Task schema·저장 파일·revision/백업 계약은 변경하지 않았다. 완료 상태 즉시 저장은 기존 경로를 사용한다.

**종료 정책:** 동일 Renderer의 앱/업데이트 종료 요청은 미저장 registry가 있으면 기존 정책대로 거부한다. 사용자가 저장하거나 명시적으로 입력을 취소한 후 재시도하면 승인된다. 종료 요청을 이유로 자동 저장·자동 폐기하지 않는다. 전체 production Main/다른 Renderer까지 안전하다고 판정하지 않는다(아래 C01).

[수정 전 FAIL 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075435355): 기대 false / 실제 true.
[동일 기존 테스트의 수정 후 PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49079190600):
[실제 응답 approved=false](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/last-c7fcd1b6b3.json). 기대값을 성공하도록 바꾸지 않았다.

## D02 — 안전한 오류 계약과 사용자 안내

기존 API Key/ChatGPT 공급자, 인증, 모델 선택, 전송 승인 구조를 재사용한다. 공통 IPC error에 선택적인 `diagnostic={code,stage,requestId}`를 추가했다. 기존 `IpcErrorCode` 및 정상 data 형식은 유지한다. 기존 Preload invoke는 이 정보를 그대로 전달하며 새 전용 제어 IPC를 제품에 추가하지 않았다.

| 오류 코드 | 구분 / 안내 |
|---|---|
| NOT_CONFIGURED | 공급자·계정·모델 연결 설정 확인 |
| AUTH | 인증·사용 권한 확인 |
| LIMIT | 공급자 사용량·요금 한도 확인 |
| NETWORK | 연결 상태 확인 후 수동 재시도 |
| TIMEOUT | 시간 초과, 자동 재전송하지 않음 |
| RESPONSE_FORMAT | 공급자 envelope/잘못된 JSON/분석 구조 검증 실패, 입력 유지 후 재분석 |
| EVIDENCE_MISMATCH | 분석된 업무의 원문 근거 불일치, 원문·OCR 확인 |
| TASK_REGISTRATION | 업무 등록/충돌/저장 단계 실패, 기존 업무·후보 유지 |
| INVALID_REQUEST / CANCELLED / BUSY / UNKNOWN | 입력·취소·진행 중·미분류 상태별 안내 |

Main은 안전한 요청 UUID를 생성하고 API 및 ChatGPT 서비스의 정규화된 오류를 분류한다. 특히 잘못된 JSON을 네트워크 장애로 오분류하던 경로를 응답 형식 오류로 구분했다. Renderer는 허용된 코드·단계·UUID만 사용하며 원시 예외 메시지를 사용자 안내에 노출하지 않는다. 이미지 분석 JSON 구조 오류와 원문 근거 검증 실패를 분리했다.

Main에서 반환된 오류의 요청 ID는 IPC→Renderer 오류 정보에 유지된다. Main 응답 성공 이후 Renderer의 분석 검증/업무 등록에서 발생한 오류는 Renderer에서 별도의 안전한 UUID와 실패 단계를 생성한다. 전 과정을 하나의 request ID로 추적하는 production tracing 시스템을 새로 만든 것은 아니다.

오류 확인 정보는 접을 수 있는 상세 영역에만 코드·단계·UUID를 표시한다. 문서·OCR·prompt·응답 원문·API Key·토큰·개인정보를 진단 로그에 추가하지 않았다. 기존 이미지/OCR/결과와 명시적 전송 승인·마스킹 검토를 유지한다.

업무 등록은 기본 미선택→사용자 선택→최종 확인→기존 LocalWorkspaceProvider/LocalTaskStore 저장 경로다. 같은 ID의 동일 업무 재등록은 기존 멱등 성공을 유지하며 한 건만 남는다. 저장 실패 후에는 후보를 유지하고 명시적 승인 후 재시도한다. 저장 후 Calendar 단계 실패를 전체 미저장으로 잘못 안내하지 않도록 이미 저장된 업무와 후속 연동을 구분했다. 새 외부 Calendar 호출이나 동기화 시스템은 추가하지 않았다.

**실제 현장 AI 실패 원인은 미확정**이다. 이번 합성 오류 재현을 실제 계정/공급자 장애 원인으로 바꾸어 기록하지 않는다.

## 수정된 모듈로 검증했는지

- 원본 승인 Artifact의 무결성·2-pass 복호화 검사를 유지하고 native CLI 리소스만 재사용한다.
- 현재 checkout의 Main/Preload를 TypeScript로 새로 emit한다. 기존 PDF·Zod 번들 경로를 그대로 재사용한다.
- QA runtime의 이전 Main/Preload/루트 JS를 제거한 후 새 emit 결과로 대체한다. 이전 ASAR JS fallback이 없다.
- 운영 Main entry와 계정/OAuth/업데이트 설정은 QA runtime에서 제외한다. stock Electron 개발 창과 현재 실제 React 컴포넌트를 사용한다.
- Host는 현재 Source marker를 확인하고, 소스/emit SHA-256을 [CURRENT-MODULE-PROVENANCE.json](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/CURRENT-MODULE-PROVENANCE.json)에 기록한다.
- 1차 PASS를 재사용한 제품 소스 8개 및 emit 5개의 해시가 최종 Source에서도 모두 동일함을 확인했다. 최종 제품 변경은 D02 helper의 패키징 선택 목록 추가이며 기능/디자인 로직의 추가 변경은 없다.
- `ai-failure.js`를 기존 명시적 패키징 목록에 추가했다. 실제 electron-builder matcher로 포함을 확인했고, 파일 목록 외 builder 설정·appId·NSIS 옵션·설치/사용자 경로는 기존과 동일함을 검사했다. 설치본 생성은 하지 않았다.

외부 네트워크 차단·sandbox·contextIsolation·sender 검증·격리 profile을 유지한다. AI fetch/OCR/클립보드/파일 선택 port는 합성이며, 실제 IPC·컴포넌트·저장소를 실행했다. 저장 실패/지연은 기존 LocalTaskStore의 writePrimary 주입 port에 합성 fault를 주고 실제 SettingsStore 쓰기를 사용한다. 제품에 테스트 fault 인터페이스를 넣지 않았다.

## 집중 검증 결과

| 항목 | 결과 | 근거 Source |
|---|---|---|
| 기존 D01 실패 테스트 그대로 | PASS — approved=false | 1575d39 |
| 변경 없음 / 신규 미저장 / 저장 성공 / 기존 업무 수정 / 취소 후 입력 유지 / 명시적 폐기 후 차단 해제 | PASS | 1575d39 |
| 실제 저장 실패 시 기존 파일·입력 보존, 저장 재시도 후 차단 해제 | PASS | 1575d39 |
| 변경 없는 업무의 저장도 쓰기 완료 전 종료 차단 | PASS | 99ed065 |
| Main→Preload→실제 Electron IPC 오류 분류: 미설정·401·429·네트워크·timeout·envelope·raw JSON | PASS, 공급자 합성 | 1575d39 |
| 원인별 UI 안내, 오류 후 원문 유지, 전송 승인 전 provider 미호출 | PASS, 공급자 합성 | 1575d39 |
| 이미지 형식/근거 오류 후 이미지 유지 → 정상 분석 → 미선택 검토 → 등록 승인 → 저장 실패·재시도 → 1건 저장 → 같은 업무 재등록 1건 유지 | PASS, OCR/AI 합성 | 99ed065 |
| ChatGPT 실제 서비스·handler 오류 분류 | PASS, runner/sender 합성·Electron IPC 아님 | 99ed065 |
| 실제 matcher의 신규 helper 및 기존 Main/Preload 선택 | PASS, 설치본 아님 | 99ed065 |
| Main TypeScript / Host+imported Renderer TypeScript / Host Renderer build / module import preflight | PASS | 99ed065 |
| Electron 부팅·sandbox/IPC 보안 gate / 잔여 QA 프로세스 | PASS / 0개 | 99ed065 |

중복 실행을 합산하지 않으면 제품 집중 시나리오 **7개 PASS**, Node 계약 검사 **2개 PASS**다. 이 안에는 복수 오류 상태를 비교한 표 기반 검사가 포함된다.

[1차 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49079190600): 부팅 1 PASS, 제품 집중 6 PASS / 1 검수 기대값 FAIL. 마지막 검사가 같은 ID의 멱등 재등록을 오류로 기대한 것이 원인이었다. 제품은 이미 한 건으로 유지하고 정상 응답했다. 이 기존 계약을 바꾸지 않고 검수 기대를 수정했다.
[최종 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49079570881): Node 2 PASS, 부팅 1 PASS, 변경 영향/보완 시나리오 2 PASS. 이미 PASS한 다른 업무·설치·DB 검증은 반복하지 않았다.

[1차 캡처/원문](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/README.md) · [최종 캡처/원문](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/README.md)
· [API 오류 분류](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-MAIN-CLASSIFICATION.json)
· [ChatGPT 계약](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/D02-CHATGPT-HANDLERS.json)
· [업무 등록 결과](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/D02-TASK-FLOW.json)
· [패키징 선택 계약](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/D02-RUNTIME-CONTRACT.json)
· [타입 검사 exitCode=0](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/TYPESCRIPT-RESULT.json)
· [잔여 프로세스 0](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/PROCESS-CLEANUP.json)

## 변경 파일

제품:

- `electron-p0/renderer/local-tasks/LocalTasksPanel.tsx`
- `electron-p0/renderer/official-document/OfficialAiWorkflow.tsx`
- `electron-p0/renderer/official-document/imageAnalysis.ts`
- `electron-p0/renderer/official-document/SummaryTaskReview.tsx`
- `electron-p0/main/ai-network.ts`
- `electron-p0/main/ai-service.ts`
- `electron-p0/main/chatgpt-service.ts`
- `electron-p0/ai-failure.ts`
- `electron-p0/protocol.ts`
- `electron-p0/builder.json` — helper 한 개만 파일 목록에 추가

검수: `scripts/qa/electron-host/{main.mjs,host.spec.mjs,rebuild-runtime.mjs,stabilization.test.mjs}`, 기존 Host/evidence workflow 및 evidence publisher. 운영 EXE에 CUA를 연결하지 않았고 운영 정책 우회·파일명 변경도 하지 않았다. Cloud Windows 일회성 profile, Guardian의 개발/단일 Electron 기준을 적용했다. 학교 PC 작업·설치는 하지 않았다.

## 화면 비교

실제 개발 Electron Renderer / 합성 자료. OS 합성 화면이나 production 설치 검증으로 표시하지 않는다. runner 기본 작업영역 제한의 실제 외곽은 1024×720, 콘텐츠는 1008×681이다.

### D01 — 수정 전 실패 / 수정 후 입력 유지

| 수정 전 (기존 검수 Source) | 수정 후 (1575d39) |
|---|---|
| ![기존 미저장 종료 승인 FAIL](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/last-e45e18ad81.png) | ![취소 후 미저장 입력 유지](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D01-cancel-preserves-input.png) |

![실제 저장 실패 후 입력 유지](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D01-storage-failure.png)

### D02 — 공통 오류 / 원인별 안내

| 수정 전 (일반 오류) | 수정 후 (AUTH) |
|---|---|
| ![기존 일반 오류](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/05-official-ai.png) | ![인증 권한 오류 안내](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-AUTH.png) |

[한도](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-LIMIT.png) · [네트워크](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-NETWORK.png) · [시간 초과](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-TIMEOUT.png) · [응답 형식](beta18-stabilization/1575d39a31d8c16c2df3e698730333762cf9d837/D02-RESPONSE_FORMAT.png)

![검토 후 업무 1건 저장·재등록 시 1건 유지](beta18-stabilization/99ed065f0c10de6381968906ed9be42034d18681/D02-reviewed-task-saved-once.png)

## 추가 발견·미확정 항목 및 잔여 범위

| 항목 | 분류 / 영향 | 다음 확인 |
|---|---|---|
| C01: Palette/다른 업무 진입점의 전체 종료 전달 | **정적 검토 후속 후보, 중요도 높음.** UpdateWorkRegistry는 Renderer 메모리다. production Main의 protectNewsletter는 주 업무 창으로 종료 요청을 보내며, PaletteApp도 별도 Renderer에서 LocalTasksPanel을 열 수 있다. LocalTaskComposer는 별도 진입점이고 이번 TaskEditor 검사와 동일하다고 간주할 수 없다. | 실제 다중 Renderer/각 진입점의 앱 종료·업데이트 종료·native close 검증 필요. 이번 단일 개발 Host PASS를 전체 경로 PASS로 확대하지 않는다. 자료 손실을 실제 재현한 것은 아니며 자동으로 광범위한 새 종료 시스템을 추가하지 않았다. |
| 실제 공문 AI 현장 실패 | **원인 미확정 유지** | 당시 IPC/응답/실행 근거 없음. 실제 AI·운영 계정 요청은 별도 승인 범위. |
| 로컬 핵심정리의 “할 일:” 업무 누락 | 기존 조사 결과/추출 규칙 계약 | 합성 원문의 기대가 기존 규칙과 달랐다는 기존 근거 보존. 이번 신규 회귀로 분류하지 않음. |
| Windows 계정 보안 저장소 오류 | NOT RUN / 원인 미확정 | 실제 사용자 vault/DPAPI·계정 복원은 건드리지 않음. |

실제 Windows Clipboard, native 파일 대화상자, 실제 OCR 엔진·AI 호출·BOGUNON/Google 운영 계정, 전체 production Main 종료, Palette 다중 창/모니터·DPI, 실제 설치/상위 버전 업데이트는 **NOT RUN**이다. CUA 차단된 운영 앱 접근은 **BLOCKED**로 유지한다. TaskEditor의 동일 Renderer 보호 PASS와 전체 제품의 종료 안전성은 별도다.

## Artifact와 인계

- [기존 첫 검증 Artifact 16660828934](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49079190600/artifacts/16660828934): ZIP SHA-256 `ddbdf1e23e2b150e10f2d8678aa2d27f0f8994954bc4988074f993f0c6ea0acd`. 초기 검수 기대값 실패도 보존.
- [최종 검증 Artifact 16661038171](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49079570881/artifacts/16661038171): 439532 bytes, ZIP SHA-256 `26c6543a1c0a3ef95afc85eb2b81f7d1fcb7612af2202ba5259e6ccc267a7414`, 만료 **2027-01-12 16:02:50 KST**.
- Artifact는 합성 캡처·진단·검수 결과이며 설치본/profile/키/토큰을 포함하지 않는다. 원본 기존 암호화 Windows 실행 후보는 보존한다.
- 현재 안정화 코드는 integration 브랜치에 병합하지 않았다. main·공개 Release·운영 feed·DB·OAuth·서명 정책을 변경하지 않았다.
- 다음 통합/패키징 전 C01 전체 종료 경로를 확인해야 한다. 실제 AI/운영 계정 테스트는 별도 승인 후 진행한다. 이번 작업에서 사용자에게 반복 로그인·전체 수동 클릭·로컬 빌드를 요청하지 않았다.

**안정화 코드·집중 검수·원격 증거 보존 완료. 기존 통합 브랜치 병합, 설치본 재패키징, 공개 배포 및 운영 업데이트는 HOLD.**
