# DESK22-LICENSE-CLOSURE-02 결과 — 2026-12-17 KST

**판정: PARTIAL — 기존 IeumOffice CLI subset 유지 경로의 근거 대폭 확정. 엔진 포함 RC 재배포 승인은 HOLD.**

고정 원본의 실제 lockfile·공식 release metadata·WASM source commit·고지 원문 바이트를 대조했다. 신규 비용, 제품 코드·엔진 수정, PDFium 제거, 패키징, 공급자 문의 전송, 실제 AI, 외부 업로드·원격 제품 변경은 수행하지 않았다. 최종 법률 판단이 아니다.

## 1. Gate별 결과

| Gate | 신규 근거 | 판정 |
|---|---|---|
| L-01 CLI 번들 | 원본 CLI package.json SHA-256 staged manifest 동일. esbuild source, 227 static candidate entries 확인. 실제 bundled input graph 미확정. | PARTIAL |
| L-02 PDFium | **고정 2.15.1 v2 source와 동일 WASM Git blob**, vendor submodule SHA, build script/patches, 원문 두 LICENSE의 이전 npm tarball 해시 완전 일치. 실제 linked vendor graph 및 독립 재빌드, 최종 notice 확인 남음. | PARTIAL — source provenance PASS |
| L-03 SPDX | **47/47 외부 물리 패키지 pinned lock 경로·version·license 일치**, registry URL 및 SRI 47/47 확보, 46/46 개별 고지 원장 digest와 manifest 일치. 49 records 전부 재구성. 최종 48 NOASSERTION 임의 변경 안 함. | PARTIAL — metadata PASS |
| L-04 hwp5/rhwp | hwp5 upstream sourceSha256 독립 재계산 일치, rhwp default feature 및 64 patch·핀·toolchain 확인, 두 WASM 기존 staged identity 동일. 실제 linked graph·독립 빌드 미수행. | PARTIAL |
| L-05 고지/폰트 | upstream LICENSE/NOTICE/Unicode 실제 원문 hash 3/3 staged manifest 일치. Sniglet raw bytes 공식 원본 일치 및 OFL 정규화 내용 일치, Pretendard OFL 해시 일치. 실제 포장물 미검증. | PARTIAL |
| L-06 규격/상표 | 한컴 공식 조건·IeumOffice NOTICE 확인. 제품 README/THIRD_PARTY_NOTICES.md에서 고지 확인 못 함. UI·도움말·매뉴얼·소스 반영 및 전체 경로 점검 필요. | BLOCKED — 위치별 의무 이행 미입증 |
| L-07 자산 출처/서명 | 공식 release ID, target commit, installer asset ID·digest·크기·시각 일치. upstream 미서명 제한 및 자체 서명 미확정. | PARTIAL — metadata PASS |
| L-08 포함 코드 권리 | 금지 확정 신규 항목 없음. 실제 링크 범위와 embedded materials 권리 증거·검토는 남음. | UNRESOLVED |

**S4에서 막힌 PDFium tag 문제는 v2 유지 branch와 v3 main tag가 달랐던 이유였고 정확한 v2 소스 바이너리를 찾았다.** 현 단계에서 기존 엔진과 PDFium 제거의 근거가 없으며 A를 유지한다. 출시 Gate는 아직 HOLD다.

## 2. Source, manifest 및 공식 asset

제품 Source d231581a0072cc047e156544912ccbca40f967e2, QA 2db12ff331c6d87442f9d9328e1490eb517c8559, R5 42e5a0c1e033a9ccc4daa4fd13dc3218f60042be의 [manifest](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/resources/document-engine/manifest.json) Git blob 494c376ffb4161eb0cac51442cf1ba9f5b8fad7b 모두 직접 일치. Closure-01에서 원문 SHA-256 db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5를 재계산했다. 1,500 files / 83,108,165 bytes, 47 physical package roots / 1,488 files + 12 기타 파일, 미매핑 0. 이번 L 조사에서 staged 실파일 전수 신규 다운로드는 못했다. GitHub raw binary/실물 staged 파일 취득 제한 및 npm registry 직접 web open 불가 확인. 원본 lock/source와 기존 S3/S4 실물 증거 결합.

[공식 Release REST metadata](https://api.github.com/repos/pblsketch/ieumoffice/releases/tags/v0.14.2) target bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91, ID 481609378, asset 879654545, 292,485,126 bytes, digest f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487, created 2026-12-14T12:48:05Z / updated 12:48:17Z가 고정 manifest와 일치. B2/S4의 raw installer SHA 검증 및 미서명 제약 재사용; 이번 연구의 별도 Windows QA에서 원본 asset raw hash PASS; Authenticode 재검증 NOT RUN.

## 3. L-01/L-03: 49 SPDX record 및 번들

[원본 package-lock.json](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/package-lock.json), Git blob 401d200caa3a730998e731a7f82ee8ab0c6fe969을 전체 읽고 JSON 파싱. [S3 TSV](https://github.com/school-health-hub/BOGUNON_DESK/blob/556215a5a01fc2c01b8c4d2cba737ed6e3a0a19f/reports/DESK22-S3-LICENSE-EVIDENCE.tsv)의 47 물리 경로를 CLI prefix 제외하여 lock과 비교: 47/47 version/licence, resolved URL/SRI. 46/46 개별 notice 경로·hash manifest 대조 일치. nested lru-cache 두 곳 별도 SPDX ID; saxes는 S4 원본 tarball에서 개별 LICENSE 없이 공통 고지만, undici·lru-cache는 개별 고지만 exact header 대응. 신규 tarball 전수 raw 검증 NOT RUN. FINAL-LICENSE-INVENTORY.json에 원래 49 ID, license conclusion 48 NOASSERTION, 확정 metadata 및 원문 위치/해시를 각각 연결했다. NOASSERTION 유지가 48개 라이선스 종류 자체 미확인이라는 뜻은 아니다.

[CLI package.json](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/packages/cli/package.json) raw SHA-256 68259f7847b77aad31843c5ef5737c775a88f686e5660d857b7d410241e169b0 staged manifest와 동일. @genoffice/cli 0.10.0 Apache-2.0. [esbuild build.mjs](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/packages/cli/build.mjs) single CJS, externals electron/jsdom/mermaid, metafile 출력 설정 없음. [collect-deps.mjs](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/packages/cli/collect-deps.mjs)는 jsdom runtime closure만 복사. [공지 생성기](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/gen-third-party-notices.mjs)는 entire app import scan/known embedded assets/cargo metadata 기반으로 일반 CLI exact esbuild input graph의 대체 증거 아님.

lock dependencies 및 존재하는 optional dependencies의 declared closure를 workspace link로 resolve하고 externals 3개 제외한 **정적 후보** 227 records: 172 registry 물리 패키지, 28 workspace, 27 link. 선언 dependency resolution 누락 0, registry license field 누락 0. 이 결과는 peer import, 실제 entry reachability/tree-shaking/dynamic import를 입증하지 않아 실제 CJS 목록으로 선언하지 않음. JSZip 3.10.1 (MIT OR GPL-3.0-or-later)는 MIT 선택지를 적용할 수 있고 pako 1.0.11 (MIT AND Zlib)은 두 조건 모두 적용. 실제 포함 여부는 graph 확인 필요. [upstream license check](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/check-licenses.mjs)·[allowlist](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/license-allowlist.mjs)도 OR/AND를 구별. 227 후보 목록을 JSON에 보존함.

다음 L-01: 관측 module headers/source inputs와 lock graph의 정확한 resolved path 비교, 실제 esbuild metafile/output bytesInOutput 또는 정확한 rebuild/trace, 포함 package별 원문·hash·modifications 대응. header만으로 완전성 보장 불가. 이번 연구에서 신규 CJS 빌드 및 설치 없음.

## 4. L-02: PDFium 원본 source provenance

S4에서 v2.15.1 public tag 176ec6daac51458c9e80733b9c92a66a3bc5e2d1의 packages/pdfium 부재 때문에 npm 원본 미확정. 이번 [v2 branch commit history](https://api.github.com/repos/embedpdf/embed-pdf-viewer/commits?sha=v2&path=packages/pdfium/package.json&per_page=20) 및 [v3 분리 commit](https://github.com/embedpdf/embed-pdf-viewer/commit/ef9384eb5738478c09ab4f424f739ead7ad03210) 확인 결과 v2 유지 branch를 찾음.

- [v2 2.15.1 version commit](https://github.com/embedpdf/embed-pdf-viewer/commit/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc) 2026-09-16 20:11:01 UTC, [package.json](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/package.json) version 2.15.1 MIT. [npm 공식 페이지](https://www.npmjs.com/package/%40embedpdf/pdfium?activeTab=readme)도 repo 연결 확인.
- [committed WASM tree](https://api.github.com/repos/embedpdf/embed-pdf-viewer/contents/packages/pdfium/src/vendor?ref=eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc): 4,646,932 bytes, Git blob **9af0377bd26230ec397c7e418e9a9df38eb43d8f** S3 staged Git blob과 정확히 동일. 이전 raw SHA-256 5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa, registry tarball SHA-256 658a30188b4009ac6a41585fae1c0058d7b46552d6d193d72d1ad00bb078d3f6와 pinned lock SRI 기존 tarball 동일. [rollup](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/rollup.config.js)가 src/vendor/pdfium.wasm을 그대로 dist로 copy.
- [vendor gitlink](https://api.github.com/repos/embedpdf/embed-pdf-viewer/contents/packages/pdfium/pdfium-src?ref=eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc) 73a041a5c1aaffa09ebb64f1981ff501cb91a41c; embedpdf/pdfium 저장소는 현재 embedpdf/runtime (repo ID 1016021423). [vendor commit](https://github.com/embedpdf/runtime/commit/73a041a5c1aaffa09ebb64f1981ff501cb91a41c), #822 redaction backport. [DEPS](https://github.com/embedpdf/runtime/blob/73a041a5c1aaffa09ebb64f1981ff501cb91a41c/DEPS) Git blob 30e0cf22c37d8cdb94bd64fd01aab3b0abe0eeb6.
- [LICENSE](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/LICENSE) SHA-256 f5031b66adba8ef5ef57666deff980a7f2ccff5c8a8c22a8117e854d2b8dfcd3 및 [LICENSE.pdfium](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/LICENSE.pdfium) b033ffb8fc19c23ca81f7e98019ab658cc6f4cf14587c7c6a2a67fb0f6ac0f5a 재계산, S3 tarball 원문 해시 2/2 일치. MIT wrapper와 PDFium BSD/Apache 구분.

[Dockerfile](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/Dockerfile) emsdk:3.1.70 및 Node22, [build.sh](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/scripts/build.sh) GN/Ninja pdfium static lib와 v8/xfa/skia false, wasm target. Build script 두 GN override patch (BUILDCONFIG.gn, build/toolchain/wasm/BUILD.gn), Emscripten compile.sh/compile.esm.sh export 및 link 확인. DEPS pinned upstream dependency candidate 정보 JSON 기록. DEPS 존재만으로 actual link를 판정하지 않는다. Dockerfile의 main depot_tools/apt 등 움직이는 경로와 실제 build log/toolchain digest 미확인으로 reproducible independent build PASS 아님.

IeumOffice [notice generator](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/gen-third-party-notices.mjs)는 PDFium WASM strings 근거로 FreeType, OpenJPEG, libpng 1.6.43, zlib, Little CMS, AGG 2.3 추가 고지 정의. libjpeg 메시지 표 없음 설명은 있으나 linked code 부재를 문자열만으로 증명할 수 없음. actual link graph에 따라 각 원문/notice 충족 최종 확인 필요. L-02 source→committed binary→기존 staged/npm binary 관계 강한 증거 확보, 독립 빌드 및 완결 legal scope PARTIAL. PDFium은 upstream CLI packagedResourcesDir() 공통 layout sentinel로 사용하므로 제거하지 않는다.

## 5. L-04: HWP/HWPX WASM

hwp5-wasm 0.1.0 Apache-2.0 [pkg manifest](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/packages/hwp5-wasm/pkg/manifest.json) sourceSha256 f53a63d9c9148938f11fe4a9c89ced84f2fd1ea86b06fce39351e6835c2ed129를 실제 Cargo.lock/Toml/src/lib.rs raw bytes에서 build-hwp5-wasm.mjs의 LF normalization 및 path/NUL separator 규칙 따라 재계산, 일치. upstream WASM blob 1e30169403dcdabf66cb08308a12934319b51d08, SHA-256 2a95daa80affa17557af1657cdd41c42082c19d71842530934d0ef3374c8e19c, 279,174 bytes S3와 일치. [builder](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/build-hwp5-wasm.mjs) wasm-pack web release, path remap. Cargo.lock pinned checksums 확보. Actual linked graph/rebuild NOT RUN.

rhwp 0.9.1-ieum.50 MIT [vendor package](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/vendor/rhwp-core/package.json) v0.9.1 commit 981ce66b4183b13c1a3b5907e04a8969c8c42034. 64 patches의 파일명·Git blobs를 목록화. [upstream Cargo.toml](https://github.com/edwardkim/rhwp/blob/981ce66b4183b13c1a3b5907e04a8969c8c42034/Cargo.toml) default console_error_panic_hook, pdf-import, pdf-jbig2, pdf-jpeg2000, pdf-icc, wasm-api이고 vendor package features override 없음. [toolchain](https://github.com/edwardkim/rhwp/blob/981ce66b4183b13c1a3b5907e04a8969c8c42034/rust-toolchain.toml) 1.93.1. [builder](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/build-rhwp-core.mjs) pin→patch apply→wasm-pack web release. rhwp blob 4c52c6feabae3bebe061cba836001839cd701d13, 28,187,793 bytes, SHA-256 575ed8ffc2ff2a6ecc841dfd51cf9b120eb07fad5e962ce89252968aeec1779c 동일. [vendor THIRD_PARTY_LICENSES](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/vendor/rhwp-core/THIRD_PARTY_LICENSES.md) upstream version과 같은 Git blob. IJG/Unicode/Intel/JBIG2/JPEG2000/PDFOxide/OfficeOxide 및 DejaVu embedded 후보, target별 actual linked crates/asset scope 확인 필요. 엔진 별도 폰트 0과 WASM 내부 font 미포함 혼동 금지.

## 6. L-05~L-08: notices, fonts, Hancom

IeumOffice 원본 LICENSE SHA-256 68e32334df324ef4fc79fad3a26487e5abac36055a484bb6c8d7ecf9d8350885, NOTICE 0297523d46ad5d3653164b3bd406753172dfc2a947821837dbaa14b357ce211d, LICENSE-UNICODE.txt 4f3a46c1907819c08f5c8689ac38ea5c594c602b1da71e4a43ebac40e7c9540a 직접 raw 재계산 모두 manifest 일치. 생성 aggregate THIRD-PARTY-NOTICES digest는 S4와 동일하며 이번 Windows Run 49944700762에서도 공식 asset 추출 원본 6,896,279 bytes의 해시 일치 확인. 원문 수정/축약 금지.

[d231 build script](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/scripts/electron-p0/build.mjs)에서 Sniglet/OFL 및 Pretendard/OFL 복사, Pacifico 제거 확인. Sniglet SHA-256 2856a975b9c0ac0402e8402ac4bd126cd97d6c90490435b6198d77e6384ae4f0 [Google Fonts](https://github.com/google/fonts/blob/main/ofl/sniglet/Sniglet-Regular.ttf) 동일 Git blob·raw digest. OFL [공식 원문](https://github.com/google/fonts/blob/main/ofl/sniglet/OFL.txt) 공백/개행 차이 외 정규화 텍스트 일치. Pretendard OFL SHA-256 cc2582fa6dbd72ddfd229e709c0bae635f75a151ed1787adab9729a531b48a1f 재확인, Pretendard font 자체 신규 raw 측정 NOT RUN. 제품 [THIRD_PARTY_NOTICES.md](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/THIRD_PARTY_NOTICES.md)의 Sniglet·Pretendard 고지 유지. QA 폴더에서 의도적으로 제품에 복사하는 Sniglet은 QA 전용 제외 항목이 아님. 실제 Portable/NSIS 포장물 NOT RUN.

[한컴 공식 HWP·OWPML 조건](https://online.hancom.com/support/downloadCenter/hwpOwpml)은 결과물 UI·매뉴얼·도움말·소스의 지정 참고 문구 표시 의무. IeumOffice NOTICE에는 과거 표현 있음. 제품 후보 README/THIRD_PARTY_NOTICES에는 해당 문구 없음(전체 repository/UI 전수 NOT RUN). 새 문안·위치 THIRD-PARTY-NOTICES-DRAFT에 기록. [이음오피스 공식 법적 고지](https://ieumoffice.com/legal) 및 Apache §6에 맞춰 BOGUNON 브랜드 유지, 엔진 명칭은 출처 설명 용도.

## 7. 결론 및 산출물

FINAL-LICENSE-INVENTORY.json: 49 SPDX records, 이전 48 NOASSERTION 보존, 47 lock match, 개별 notice digest, static CLI graph candidate, PDFium/Cargo/patch/provenance 및 fonts. THIRD-PARTY-NOTICES-DRAFT.md: 제품 표시용 초안, 미적용. REMAINING-LICENSE-BLOCKERS.md: Gate closure 기준 및 공급자 문의 초안, 전송 없음.

확정 라이선스 사용료 발견 없으며 추가 유료 서비스 미사용. 제품·엔진 포함 RC·main·Release/updater HOLD. 라이선스 의무가 실제로 충족된 상태 및 보안/서명/설치 검증 완료를 분리한다.

## 신규 Windows 정적 추출 증거

[Run 49944700762](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944700762) SUCCESS, QA SHA beb5da3951faf409fe136e9cf069a7ef92ee2ffc. 원본 installer 292,485,126 bytes 및 SHA-256 고정값 일치. installer 실행 없이 추출한 CLI CJS, 3 WASM, 4 고지 **8/8** byte/hash 일치. CJS module path headers 2,352개, 고유 npm 이름 111개. 헤더는 실제 bundle 관측 증거이나 path annotation이며 정확한 graph, transitive/embedded code, 버전 및 라이선스 완전성의 증명이 아니다. 원본 JSON CLI-BUNDLE-WINDOWS-EVIDENCE.run-49944700762.json 및 SHA-256 0b50bddebbe911de99d7ecea6e854690fbfab10b24519be24a570b80ef58fd5a. 첫 Run 49944218286은 checkout manifest bytes 불일치(원인 미확정), 다음 Run 49944433761은 source/staged license path 검사 결함; 두 실패를 QA 범위에 보존한다. L-01 및 L-07은 각각 exact graph 및 서명 확인 잔여로 PARTIAL. 제품/엔진 수정이나 실행은 없다.
