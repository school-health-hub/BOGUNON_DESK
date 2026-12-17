# DESK22-LICENSE-CLOSURE-03 결과 — PARTIAL

동결 IeumOffice 0.14.2와 PDFium 유지. staged manifest 1,500개·83,108,165 bytes의 크기와 SHA-256 전수 일치. 공식 Windows 검증 기록의 CJS 해시와 동일한 로컬 CJS에서 경로 주석 2,352개 및 고유 npm 이름 111개를 다시 확인했다. 111개 모두 고정 npm lockfile에서 이름 후보를 찾았고 기존 49개 SPDX 행과 이름이 겹친 것은 6개다. 46개 고유 registry tarball SRI 확인과 staged 개별 고지 46개 경로의 원문 바이트 일치를 추가했다. 원래 NOASSERTION 48개는 유지했다.

| Gate | 확보한 증거 | 종료 조건 |
|---|---|---|
| L-01 | 고정 esbuild 구성의 cli.ts, CJS Node22, electron/jsdom/mermaid externals, 출력 주석과 lock 후보 교차표 | 공식 esbuild metafile 또는 출력 기여 입력 목록. 공개 고정 구성에서 metafile 옵션은 확인되지 않았다. |
| L-02 | staged PDFium과 기존 npm/고정 v2 바이트 증거. 공개 빌드 스크립트가 Skia/V8/XFA를 끄고 GN/ninja 및 Emscripten을 사용. 실제 WASM에서 OpenJPEG 관련 메시지 확인 | 공식 link map/object·embedded resource 목록 및 고지 범위. 문자열·DEPS는 전체 링크 증거로 사용하지 않는다. |
| L-03 | SPDX 49개 원본 유지, 46 고유 tarball·46 notice byte match | 정확한 번들 버전·경로와 법적 결론 검토. NOASSERTION 유지 |
| L-04 | hwp5 Cargo.lock 기반 wasm32-unknown-unknown feature 그래프 생성. rhwp 고정 Cargo.toml·lock과 기본 feature edge 확인, 순서가 있는 64개 patch 직접 대조에서 Cargo manifest·lock 수정 0개 | 실제 WASM 링크·내장 자료 명세와 빌드 해시 연결 |
| L-05 | staged 고지 원문과 기존 앱 폰트 근거, 갱신된 고지 초안 | 실제 설치물에서 원문/폰트·오프라인 고지 UI 검증 |
| L-06 | 한컴 공식 공개 규격 지정 문구 및 제품 UI·매뉴얼·도움말·소스 중 존재하는 위치의 적용 조건 재확인 | 제품 고지 적용 승인 및 실제 표시 확인 |
| L-07 | 이전 실제 Windows asset digest 증거 유지 | Authenticode 및 실제 제품 패키지 검증 NOT RUN |
| L-08 | 증거·설계는 독립 문서 브랜치에 보존 | 법무 권리 검토와 최종 재배포 승인. 엔진 포함 출시 HOLD |

공급자에게 필요한 항목은 정확한 배포 바이트의 빌드·링크 입력과 고지 자료로 좁혔다. 문의 초안은 미발송이다. 제품과 공식 beta.25 소스 변경, 전체 회귀, 패키징, 새 엔진 시험은 수행하지 않았다. 첨부 ZIP은 실행환경 파일 목록에서 찾지 못해 고정 원격의 원본 증거와 기존 staged 바이트를 사용했다.

[고정 IeumOffice 빌드](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/packages/cli/build.mjs) · [PDFium 빌드](https://github.com/embedpdf/embed-pdf-viewer/blob/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium/scripts/build.sh) · [한컴 HWP 공개 규격](https://online.hancom.com/support/downloadCenter/hwpOwpml) · [기존 Windows 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944700762)
