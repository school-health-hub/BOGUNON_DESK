# DESK22-LICENSE-CLOSURE-02 + DESK22-WIN-ISOLATION-POC-01 통합 인계
2026-12-17 KST

**L: PARTIAL. S: BLOCKED. 엔진 포함 RC: HOLD.** 기존 IeumOffice 0.14.2 CLI subset 유지 권고, 기존 승인 기능 PASS 범위 보존. 제품 자체의 신규 보안 구현/검증을 완료한 것은 아니다.

## Source 및 작업 경계
제품 d231581a0072cc047e156544912ccbca40f967e2, R5 42e5a0c1e033a9ccc4daa4fd13dc3218f60042be, 기존 통합 QA 2db12ff331c6d87442f9d9328e1490eb517c8559를 고정했다. 기존 CLOSURE-01 handoff ZIP SHA-256 db3dd12d28f0a2e134e0287d02d8c4142052f15763a8bbae788cae54d87284f2, 문서 전용 SHA 35dc15e68f1a7b6b8826eeb1b03abbbc961cdd37 (제품 SHA 아님) 확인 및 재사용. 연결된 GitHub Git Data API로 제품 SHA에서 별도 두 개발 ref 생성; Cloud scratch에 분리된 working directories 사용, 로컬 제품 worktree 생성/checkout은 이 환경의 직접 Git 인증/접속 제약으로 수행하지 않음. 기존 제품 영역 diff를 금지했다. branch-scoped Windows workflows/POC only; 기존 다른 workflow 자동 실행 조건 사전 조사 보존. 보고서와 POC 이외의 변경, main merge, force push, 외부 문의, AI, 패키징, 제품 설치·운영 변경 없음. Public repo 표준 Windows runner 사용; 유료 서비스/스토리지 추가 없음. 실제 법적 승인 또는 서명 비용 미확정.

## L — 실물 증거 및 남은 의무
- 47/47 physical dependencies와 upstream lock의 version/licence metadata 및 SRI 일치. 49 SPDX record 개별 증거 연결. 48 NOASSERTION 보존(47 metadata 일치와 최종 권리 종결은 별개).
- 실제 공식 asset 292,485,126 bytes SHA-256 및 8개 CLI/WASM/고지 hash 대조 PASS. installer 실행하지 않음. 2,352 모듈 경로 표식에서 111 node package 이름 식별: 완전한 esbuild input graph 아님.
- PDFium 2.15.1의 v2 source commit eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc, vendor 73a041a5c1aaffa09ebb64f1981ff501cb91a41c 및 committed WASM 동일성의 추가 근거. 실제 linked component notices 및 빌드 증명 필요.
- hwp5/rhwp 원본/patch/feature 증거 보강. 폰트 및 한컴 규격 표시 의무·배포 고지 초안. 설치본 미검증, 공급자 문의 초안 미전송, LICENSE 원문 교체/적용 없음.
- [이음오피스 공식 고지](https://ieumoffice.com/legal), 고정 원본과 raw Windows 증거는 L 보고서 참조. 법률 판단/재배포 허가 아님.
- [Windows Run 49944700762](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944700762) SUCCESS; 검증 Source beb5da3951faf409fe136e9cf069a7ef92ee2ffc. 최초 두 QA 실패 49944218286/49944433761 보존. 공식 raw asset와 subset의 8 파일 검증의 의미로 한정; 1,500 전체 재해시 아님.

## S — 실제 Windows standalone synthetic POC
- [R1 Run 49944611179](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944611179) Source 9dd0fa80d2b18e99d20d0437e1df3efac8d65e1d.
- [R2 Run 49945290011](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49945290011) Source a78bbc1b9ecafc6afe6675c6130a2228a8d41675. 두 Run FAILURE, native build와 실행 자체는 성공. 원본 JSON 두 개 SHA 검증 완료, 파일 변조 없음.
- R2 S01 strict FAIL(설정 100,663,296; peak 103,268,352) 유지; 실제 private commit 93,663,232에서 추가 할당 거부, 거부 전후 동일. Active cap/process cap 좁은 PASS.
- S02 stable handles narrow PASS. S03 R1 실패한 no-clobber가 R2 native relative no-replace rename에서 collision 거부 및 새 이름 생성/identity·hash·기존 파일 보존 PASS; 모든 reparse와 전체 경합은 미검증.
- S04/S05 R1 LPAC launch BLOCKED, R2 launch 이후 suspended token 검사 FAIL 87. 보안 조건 충족 전 resume 금지, IPv4/IPv6/DNS/SMB 및 filesystem isolation proof 미완료. S06 제한된 synthetic cleanup PASS, crash/restart 미검증. S07 admin runner로 BLOCKED. S08~S10 NOT RUN(실제 Electron/engine 미실행).
- 제품 보안 정책이나 firewall 변경하지 않음. 일반 프로세스 fallback 없음. 시스템·학교망을 대상으로 접속 시험 없음.

## 다음 작업(승인 요청의 범위)
1. L: 공급자 자료 요청 초안 검토/외부 발송 승인; exact esbuild metafile 또는 검증 가능 재빌드, PDFium/rhwp/hwp5 linked graph/고지 완결. 실제 Hancom 고지 적용은 제품 변경 승인 이후. 공급자 반환 증거가 없으면 component-scoped rebuild 검토. 엔진 전체 교체는 최후 수단.
2. S: POC-02 독립 구현: aggregated job memory peak semantics 분리, LPAC 토큰 필드별 검증과 standard-user 환경 확보, 합성 loopback 및 격리 DNS/SMB 검증, 동일 handle 및 tag/race corpus, 정상 engine 전용 QA. 기존 strict gate/zero cap/no fallback 유지. 이 단계도 제품 연결과 구분한다.
3. **제품 연결 구현 승인 요청은 현재 NOT READY.** 위 권리·격리 필수 조건 충족 및 제품 구현 범위·비용·잔여위험 검토 후 다음 승인 요청 제출. S POC PASS 자체로 제품 보안을 승인하지 않는다. 엔진 포함 RC/패키징/main/Release/updater/활성화 HOLD.
4. 기존 승인된 engine-excluded 제한적 내부 RC 트랙과 혼동하지 않음. 이번 작업은 RC 생성/설치/전체 회귀를 실행하지 않았다.

각 branch 실제 실행 Source와 run 원본 증거는 RELEASE-GATE-MATRIX.json, SHA256SUMS 및 각 결과 보고서 참조. 보고서 최종 Git HEAD는 해당 원격 commit 및 최종 인계 메시지로 전달한다(자기 참조 SHA를 문서 내에 넣지 않음).

Windows POC 결과·증거 보존 HEAD: `8ccabaea3b370596c183f9afe729180d535b830f`.
