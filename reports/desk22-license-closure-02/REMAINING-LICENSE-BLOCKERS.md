# REMAINING-LICENSE-BLOCKERS — DESK22-LICENSE-CLOSURE-02

**기존 엔진 0.14.2 및 PDFium 유지.** 원본 라이선스 의무 충족 가능성이 높아졌으나 실제 배포 권리·고지는 미완결이다. 최종 법률 판단·위험 수용 및 출시 Gate 분리.

| Gate | 구체적인 잔여 | 다음 실행 가능한 동작 / PASS |
|---|---|---|
| L-01 | 실제 CJS esbuild input graph/embedded code·원문 scope 불명 | 고정 공식 asset CLI 해시, module headers 및 actual metafile/output bytes 검증, upstream graph/lock/source 연계. 정확한 actual inputs와 license notice closure, 미분류 0. |
| L-02 | v2 원본 source/wasm identity, vendor pin, license hash 해결. Actual linked vendor/third-party notices, toolchain binary digest·독립 빌드 미확인 | source+tarball+staged 동일 WASM 근거 유지, actual link metadata 및 vendor notices 대조, 독립 빌드 신규 hash 또는 차이 사유와 검토. PDFium 삭제 금지. |
| L-03 | 47 metadata, 46 notice hashes PASS. 신규 raw staged/registry tarball 전수 원문 대조 및 최종 concluded review 미완료 | origin URI/SRI 기반 raw tarball 검증, 49 IDs 및 48 원래 NOASSERTION 보존 후 actual included code의 reviewed license conclusion 기록. UNKNOWN을 선언값으로 자동 덮어쓰기 금지. |
| L-04 | hwp5 source hash, rhwp 64 patch pin/toolchain 및 WASM blob PASS. Actual resolved target graph/linked crates/vendor/assets 및 독립 빌드 미검증 | pinned cargo metadata 및 feature graph, actual linkage, embedded assets LICENSE/NOTICE, independent build digest 확인. |
| L-05 | upstream 원문 3/3 및 앱 폰트 원본 PASS. 생성 공통 고지 raw 및 설치물 읽기·파일 scope 미확인 | manifest 4 원문, 개별 notices, 제품 fonts/오프라인 About 포함 검사. Sniglet 실제 제품 복사, QA 전용 제외/Pacifico 제거. |
| L-06 | 제품 후보 README/THIRD_PARTY_NOTICES 한컴 규격 고지 미확인, UI·도움말·매뉴얼·소스 전수 적용 NOT RUN | THIRD-PARTY-NOTICES-DRAFT 활용, 제품 변경 승인 이후 공식 지정 고지를 모든 존재 위치에 반영하고 화면 및 문서 증거 확보. |
| L-07 | 원본 공식 asset metadata PASS, 이전 미서명 upstream 제한 및 product signing/설치 검증 미완료 | 승인 환경 원본 해시·signature status·서명 정책, 제품 코드서명 실제 검사 및 실패 fail-closed. |
| L-08 | 실제 포함 code/asset의 권리 범위 잔여, 확정 금지 신규 발견 0 | L-01~L-06 actual included graph/obligations closure와 법적 판단. 별도 권리 필요시 명시 허가 확보. A 우선이고 해결 불가능한 구체 항목에서만 B/D 검토. |

## 공급자 문의 초안 — 미전송

### IeumOffice 유지 개발팀 (공식 https://ieumoffice.com/legal 문의 채널)

제목: v0.14.2 CLI subset 재배포 및 원본 dependency notices 확인 요청

안녕하세요. BOGUNON DESK의 오프라인 HWP/HWPX 문서 기능에 IeumOffice 0.14.2 CLI subset를 이용하는 개발 검토을 진행하고 있습니다. 원본 프로젝트명과 출처를 명확히 알리고 Apache-2.0 LICENSE/NOTICE 및 제3자 라이선스·수정 고지를 보존할 계획입니다. 원본 commit bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91, Windows release asset ID 879654545입니다.

1. genoffice.cjs의 정확한 esbuild input list/metafile 및 실제 번들된 runtime dependencies version/license/NOTICE 원문 대응 자료가 있는지요?
2. hwp5/rhwp의 actual target/feature 및 resolved Cargo crates, vendored patch와 linkage/embedded assets의 라이선스 원장 및 빌드 로그가 있는지요?
3. 공식 설치본 전체 공통 고지에서 CLI subset 배포 시 유지할 고지 범위, 별도로 주의할 비코드 리소스 또는 제한 조건이 있는지요?
4. 원본 파일 형식 관련 고지 및 상표 조건을 준수하고 BOGUNON을 공식 IeumOffice/GenOffice/Hancom 제품처럼 표시하지 않겠습니다. 현재 pdfium.wasm sentinel은 유지합니다.

공개 자료 URL 또는 빌드 provenance 문서를 알려주시면 감사하겠습니다. 학교 문서, 개인정보, 키, 인증정보, 제품의 내부 비공개 자료는 공유하지 않습니다.

### EmbedPDF 팀 (공식 https://github.com/embedpdf/embed-pdf-viewer/issues 또는 공개 프로젝트 연락 채널)

Subject: Provenance and embedded third-party notices for @embedpdf/pdfium 2.15.1

We mapped the 2.15.1 WASM to v2 version commit eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc, identical committed WASM Git blob 9af0377bd26230ec397c7e418e9a9df38eb43d8f, vendor submodule commit 73a041a5c1aaffa09ebb64f1981ff501cb91a41c, corresponding MIT LICENSE and LICENSE.pdfium files. The prior artifact comparison established WASM SHA-256 5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa and tarball SHA-256 658a30188b4009ac6a41585fae1c0058d7b46552d6d193d72d1ad00bb078d3f6.

Could you point us to an authoritative record of the exact linked third-party dependency/object list, embedded-resource notices, build toolchain/container/depot_tools versions and applicable additional attribution requirements for this specific artifact? We intend to retain original notices and verify the exact binary provenance, and do not use EmbedPDF branding or imply endorsement.

공급자 질의는 자료 범위를 좁힌 상태로 준비한 것으로 실제 전송하지 않았다. 공개 라이선스 의무를 직접 검증할 수 있다면 회신 자체를 보편적 추가 허가 요건으로 만들지 않되 회신 부재를 자동 권리 확인으로 대체하지 않는다. 비용 발생, 법률 자문 계약, 제품 변경, 보안 구현, 패키징 및 출시는 별도 Gate.

## 순서

A 유지 → actual CJS/WASM/notice provenance → HWP 규격과 제품 고지 적용 승인 → OS 수준 보안 구현/검증 → actual NSIS/Portable 포장·서명·고지 검증 → owner/법적 및 출시 승인. 엔진 제외 제한 내부 RC는 별도이며 개발 포기 아님. 엔진 포함·공개 Release/updater HOLD.

보강 증거: Windows Run 49944700762의 원본 installer 및 CLI·WASM·라이선스 8/8 SHA 검증 PASS. CJS 2,352 module header, 111 고유 npm 이름 관측; exact build input/link graph·권리 결론은 계속 미확정. Authenticode 재검증 NOT RUN.
