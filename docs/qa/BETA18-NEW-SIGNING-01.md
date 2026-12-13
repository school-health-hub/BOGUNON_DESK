# BETA18 신규 업데이트 서명 체계

2026-12-13 KST · integration/beta18-sudari-newsletter

## 출시 기준과 현재 판정

beta.17은 내부 기준으로 보존하고 beta.18을 다음 공개 후보로 관리한다. 외부 기존 사용자가 없다는 사용자 확인에 따라 과거 Ed25519 개인키 확보는 새 출시의 필수 조건에서 제외한다. 기존 키·과거 Release·운영 feed는 삭제하거나 변경하지 않는다.

동결 UI Source: `28d7e77af3824d7092ca79d105958356d110544e`, 증거 HEAD: `a4dc5b0e6d4200e0d8d9243d587f7085ebb124c5`.
이번 서명 인프라 Source: `5bea71e2a095ebe0dbdb02353554c9a7c4592586`.

**서명 인프라 구현 및 합성 검증 완료 / 운영 키 생성·공개키 적용 BLOCKED.** 실제 운영 개인키·지문·암호화 백업 Artifact는 아직 없다. 임시 검증 키를 운영 키라고 보고하지 않는다. 기존 config의 공개키도 아직 변경하지 않았다.

## 구현한 경로

- `scripts/electron-p0/beta18-signing.mjs`: 기존 encryptRecoveryBackup/decryptRecoveryBackup/publicFingerprint를 재사용. Ed25519 생성 → scrypt(N=131072,r=8,p=1)+AES-256-GCM 암호화 → 복구 및 지문 대조. 평문 개인키는 디스크·stdout·Artifact에 기록하지 않는다.
- `provision`: 매번 명시적으로 새 identity를 생성하므로 최초 한 번만 실행한다. 재실행은 기존 키 복구가 아니며 키 교체 승인 없이 다시 실행하지 않는다. job attempt>1은 차단한다.
- `recover-probe`: 원래 암호화 백업과 독립적으로 확인한 공개키 지문이 모두 일치해야 복구한다. 복구한 키로 합성 manifest를 서명·검증한다.
- `recover-sign`: 승인한 NSIS SHA256과 실제 파일 해시 대조 후 기존 sign-update-manifest.mjs를 메모리 키 환경으로 호출한다. 기존 signer의 제품 버전·파일명·고정 HTTPS origin·내장 공개키 일치 검증을 그대로 유지한다. 새 updater를 만들지 않았다.
- `.github/workflows/beta18-signing.yml`: 해당 통합 브랜치/첫 실행만 허용, contents/actions read, 고정 SHA Actions, 전용 Environment, Secret 전용 step, 승인된 packaging run의 성공·Source·브랜치·저장소 대조, 명시 파일 allowlist Artifact, job 소유 임시 자료 정리. 공개 Release/설치/배포 기능 없음.
- 승인된 후보 파일을 아직 만들지 않았으므로 recover-sign의 실제 NSIS 경로는 NOT RUN이다. 이 workflow가 Authenticode나 Windows 설치 검증을 대신하지 않는다.
- 기존 integration workflow에 signing18 전용 변경 제외를 추가하여 전체 통합 QA·캡처를 반복하지 않는다.

## 남은 최초 보안 설정 — 비밀값 제출 금지

연결된 GitHub 도구에는 Secret 생성/수정이나 workflow dispatch 권한 도구가 없다. 선택 Cloud 셸도 offline/unavailable이다. 따라서 관리자 동작을 실행했다고 주장하지 않는다.

사용자는 GitHub Settings → Environments에서 `beta18-update-signing`을 만들고, 해당 통합 브랜치만 허용하며 required reviewer와 가능하면 self-review 방지를 적용한다. 이 Environment에 **BOGUNON_BETA18_KEY_RECOVERY_PASSPHRASE**를 별도 생성한 32자 이상 무작위 암호로 등록한다. 암호 관리자의 별도 복구 기록에도 보관한다. 값은 채팅·Git·workflow input·로그에 넣지 않는다. 기존 QA Artifact 암호를 재사용하지 않는다. 암호 등록 완료 여부만 전달한다.

repo는 public이다. Artifact 접근 제한만을 키 보호 수단으로 삼지 않으며 암호화 백업과 복구 암호를 분리한다. 전용 Environment의 보호 설정과 Secret 적용을 관리자가 확인하기 전 키 job은 실행하지 않는다. 기존 Secret의 부재를 직접 조회한 것은 아니며, 전용 경로의 설정 완료가 확인되지 않은 상태다.

현재 verify는 Secret 없이 자동 실행한다. key job은 기본 check에서 SKIPPED다. workflow_dispatch가 default branch 등록 제약으로 사용 불가하면 main을 변경하지 않고, 설정 확인 후 해당 workflow 파일에 승인된 최소 변경을 `[signing18] [beta18-provision-key]` 메시지로 commit해 일회성 provision을 실행할 수 있다. 지금은 이 marker를 사용하지 않았다. 복구/실제 서명 dispatch가 불가능하면 별도 승인된 입력 경로를 추가해야 하며 동작한다고 가정하지 않는다.

## 키 생성 후 반드시 끝낼 절차

1. 최초 provision 성공 및 암호화 Artifact upload 성공을 확인한다. upload 실패 시 일회성 runner의 키는 복구 불가능할 수 있으므로 그 공개키를 제품에 넣지 않는다.
2. 공개 PEM과 key-metadata의 `SHA256(SPKI DER)` 소문자 hex 64자 지문을 독립 대조한다. probe-manifest는 합성 검증용이며 배포 manifest가 아니다.
3. `ed25519-recovery.enc.json`, 공개 PEM, metadata, Artifact SHA256을 다운로드하여 **서로 다른 두 안전한 보관 위치**에 복사한다. Artifact 보존기간은 최대 90일이며 장기 금고가 아니다. 암호는 별도 암호 관리자에 둔다.
4. 새 일회성 runner 또는 다른 PC에서 동일 암호화 파일과 별도 보관한 암호로 recover-probe를 수행한다. DPAPI 파일 복사가 아니라 암호화 복구 파일을 사용한다. 기존 Windows provision 도구는 복구 후 해당 Windows 사용자 DPAPI 보관을 지원한다. 원래 개인키를 출력하지 않는다.
5. 복구·백업 보관 확인 후 통합 브랜치 config/production-electron-update.json의 공개키만 신규 PEM으로 교체하고 key-metadata/지문을 Git에 기록한다. 기존 public key는 Git 이력과 별도 기록으로 보존한다. URL/channel/운영 feed는 그대로 둔다. 과거 키를 nextPublicKey로 계속 신뢰할 필요는 별도 승인 없이 가정하지 않는다.
6. 새 pin으로 제품 manifest 검증기를 재검증한 뒤 단일 beta.18 통합 Windows 후보의 패키징 승인을 요청한다. 아직 그 요청 단계에 도달하지 않았다.

복구 암호를 분실하고 다른 승인된 키 보관도 없다면 백업을 복호화할 수 없다. 키 유출 시 즉시 서명 중단·Secret 접근 회수·사용 이력 조사 후 별도 교체 계획을 승인한다. 기존 설치 앱이 새 공개키를 자동 신뢰한다고 가정하지 않는다.

## 실제 검증 결과

[Actions 49064227423](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49064227423): **SUCCESS**, Ubuntu GitHub-hosted runner, Node22. Guardian RAM 확인 및 공백 검사 PASS.

- 새 node:test **2 PASS**: 전용 암호 조건, 합성 Ed25519 암호화/복구, 잘못된 암호·변조·다른 지문 거부.
- 실제 update-contract.ts 검증기로 합성 beta.18→beta.19 상위 버전 signed manifest 승인, 내용 변조·만료·다른 공개키 거부 PASS. 합성 EXE 바이트만 사용했으며 실행/다운로드/NSIS 적용은 하지 않았다.
- 첫 실행 49064052277은 shallow checkout에 HEAD^가 없어 검사 전 실패했다. fetch-depth=2로 수정 후 49064114371 성공, signer 연결 보완 후 최종 실행 성공.
- 첫 push는 기존 광범위 workflow도 시작했으나 후속 scoped 변경으로 취소되었다(49064052247). 본문 전체 회귀·빌드·캡처 단계는 실행되지 않았다. 이후 기존 통합 workflow는 SKIPPED.
- 검증 로그: [signing-verification.log](beta18-signing/signing-verification.log). 운영 Secret을 사용하지 않은 verify job 로그다.

| 항목 | 상태 |
|---|---|
| 기존 암호화/서명 구현 재사용 및 CI 코드 | 완료 |
| 임시 키 기반 신규 서명·복구·위조 거부 | PASS |
| 전용 Environment/Secret 보안 설정 확인 | BLOCKED: 사용자 관리 설정 필요 |
| 운영 신규 키 생성·백업 Artifact·실제 지문 | NOT RUN |
| 운영 신규 공개키 제품 적용 | NOT RUN: 위 절차 이후 |
| 실제 NSIS manifest 서명 및 외부 PC 운영 키 복구 | NOT RUN |
| 실제 Windows beta.18→beta.19 업데이트 | NOT RUN |
| Windows 패키징·설치·공개 Release·운영 feed 변경 | HOLD |

## Windows 게시자 신뢰·비용 정책

Ed25519는 manifest 출처/버전/URL/바이트/유효기간을 검증하며 라이선스/인증서 구매 없이 생성·사용할 수 있다. Windows Authenticode 게시자 신뢰와 SmartScreen 평판을 제공하지 않는다.

기존 verifyWindowsUpdateSignature는 Windows 신뢰 결과 Valid 및 정확한 publisherSubject 일치를 확인한다. 현재 설정에는 publisherSubject가 없으며 실행 파일 서명 정책을 변경하지 않았다. QA 자체 서명은 일반 Windows 사용자에게 신뢰되는 배포 인증서가 아니며 일반 사용자 자동 업데이트 승인 근거로 쓰지 않는다.

일반 사용자 자동 송출 전에는 신뢰되는 Authenticode 발급/서명 서비스의 개인 개발자 자격, 게시자 이름, 보관 방식, 타임스탬프·갱신·회수와 실제 견적을 별도로 확인·승인해야 한다. 이번 연결에서 최신 비용/신청 자격의 실시간 공식 조회는 수행하지 못했으므로 고정 금액·무료 발급을 약속하지 않는다. 유료 계약·인증서 구매·자체 인증서 신뢰 등록은 수행하지 않았다.

확인할 공식 자료: [SignTool](https://learn.microsoft.com/windows/win32/seccrypto/signtool), [Artifact Signing](https://learn.microsoft.com/azure/artifact-signing/overview), [가격](https://azure.microsoft.com/pricing/details/artifact-signing/). 비용·자격 확정 전 자동 배포는 HOLD한다.

## 출시·업데이트 및 보호

NSIS를 최초 설치 기본으로, Portable을 검수·복구용으로 유지한다. beta.18 설치 시 신규 pin을 포함하고 beta.19부터 엄격한 상위 버전 업데이트를 검증한다. beta.15 이전 trust 호환을 위해 키 복구를 강제하지 않는다. 현재 사용자 Portable→NSIS 전환은 기존 userData/QA wrapper/Windows 사용자/DPAPI 경계를 지키며 실환경에서 확인한다. 자료나 계정을 초기화하지 않는다.

미저장 작업·안전 종료·실패 복구의 기존 계약을 재사용한다. beta.17의 Windows 미검증(DPAPI 원인, 실제 계정 복원, 파일 대화상자, 실제 NSIS 상위 업데이트·재실행·데이터 보존·실패 복구)은 beta.18 통합 QA에 승계한다. 완전한 binary rollback이나 자동 세션 자료 복원을 보장하지 않는다.

이번 변경은 workflow 2개와 서명 script/test 2개뿐이다. UI·Main/Renderer·캐릭터9종·Google OAuth·BOGUNON·학교 주소·저장계약·버전·builder·업데이트 URL은 그대로다. beta.17·두 독립 브랜치·main 변경 없음. 이전 24/173/7 PASS·17장 증거는 원래 Source와 범위를 유지하며 재실행하지 않았다.
