# NEWSLETTER beta.17 실제 Renderer 검수 및 최소 수정 후보

> 승인 계획의 실제 구현: [AI 완성 이미지 관리·승인·출력 및 네이티브 검증](../newsletter-finished-images/README.md). 아래 문서는 당시 계획·검수 이력입니다.

> **현재 제품 방향:** 마스터 프레임·삽화 슬롯 중심의 추가 수정은 HOLD. [AI 완성 이미지 중심 최소 구현 계획](AI-FINISHED-IMAGE-PLAN.md)을 우선합니다. 기존 검수와 출력 증거는 보존하며, 아래 수정 권고는 현재 실행 계획이 아닙니다.

최신: [실제 9월 원본 ↔ 12월 8장 비교·승인 판정](master-comparison/README.md). 원본 검증 PASS, 디자인 NEEDS_REVISION입니다. 원본 수령 전 이력은 [MASTER-APPROVAL-READINESS.md](MASTER-APPROVAL-READINESS.md)에 보존합니다.

현재 beta.17과 main을 변경하지 않은 독립 검토 후보입니다. PR·merge·패키징·배포를 하지 않았습니다.

- 작업 브랜치: `feature/newsletter-final-integration`
- 제품 기준: `21fb635f935bc839cfe7ee2cd85c068bed624f2c`
- 시작 시 확인한 원격 보호 브랜치 HEAD: `cce545a90c75c54891f8ed285b129ceb4c7df174`
- 두 기준 사이 차이: `docs/qa/BETA17-UPDATE-READINESS.md` 1개 문서뿐. 제품 코드는 동일합니다. 전체 브랜치 병합 없이 제품 기준에서 worktree를 만들었습니다.
- 실제 최종 출력 Renderer Source: **`88b731900133c55d54dbfc132ae0cf236023b21f`**. 이후 증거 커밋은 제품 코드를 변경하지 않습니다.
- 원격 `main`: `b44c6c64995738af13a969352b4ccdac87af16e9` (작업 전후 동일).

## 판정

| 대상 | 판정 | 근거·한계 |
|---|---|---|
| A. 12월 A4에 고정 11월 문구 | IMPLEMENTED / PASS | 실제 수정 전 PNG에서 재현. 발행 메타의 월을 사용하며 월이 없으면 월 없는 문구 사용. 11·12월 테스트 및 실제 출력 확인. |
| B. 수칙 형식 불일치 시 일반 A4 전환 | IMPLEMENTED / PASS | 수정 전 실제 Scene 미리보기에서 일반 A4로 전환되고 캐릭터 clip 오류 발생. 수정 후 마스터 카드 6칸 유지, 해당 칸에 수칙 확인 안내. A4 전용 오류로 PNG/PDF 출력 계속 차단. |
| C. 표지 주제 미리보기 | IMPLEMENTED / PASS | 마스터 설정 4개를 컴파일러가 6개로 강제하고 후속 Scene도 6개 표시. 4개·2열로 일치시킴. 주제 본문 카드 6장은 보존. |
| D. 선택 계절 적용 | IMPLEMENTED / PASS | 겨울을 명시했는데 기존 표지·본문 7장에 가을 장식 각각 16개가 남는 Scene 재현. 가을 선택에만 가을 장식을 사용. 새 계절 삽화 제작 없음. 이미지 자체에 그려진 단풍은 원본 자산이므로 수정하지 않음. |
| D. 9월 승인 원본과 시각적 충실도 | **NEEDS_REVISION** | 후속 첨부의 원본 3개 해시 일치·직접 열람·8장 비교 완료. 표지 구조·본문 마무리/삽화 누락 등으로 디자인 승인 불가. 최신 master-comparison 보고서 참조. |
| E. 이미지 저장·복구 | CONDITIONAL | 새 브라우저 페이지에서 실제 저장 JSON 재로드·원본 재연결·변조 거부 확인. 프로젝트별 Main 저장/권한 테스트 PASS. 설치된 beta.17 앱 자체의 종료·재실행은 NOT RUN. 아래 범위 참조. Issue #37 수정 안 함. |
| F. 승인·자산 검증 | PASS / CONDITIONAL | 실제 QA PNG/PDF는 생성되나 `reviewOnly=true`. 동일 입력의 일반 출판 요청은 출판 승인 대기로 차단. SHA·승인·다른 프로젝트 접근 테스트 PASS. native 파일 대화상자·설치 앱 출판 실행은 NOT RUN. |

NS-06, NS-11, NS-13 확인 결과는 재사용했습니다. 편집기·AI 엔진·저장 구조·공식 수달쌤·Skill 원본을 수정하지 않았고 외부 유료 AI 호출은 하지 않았습니다.

## 재현과 최소 변경 파일

제품 코드 6개:

- `src/newsletter/rendering/skillMasterA4.ts`: 발행월 문구, 형식 오류 시 마스터 틀과 수정 안내 유지.
- `src/newsletter/rendering/renderScene.ts`: 선택한 마스터를 일반 A4로 자동 전환하지 않음.
- `src/newsletter/rendering/renderDocument.ts`: 마스터 표지 4개, A4 수칙 구조 오류를 출력 전 확인에 전달.
- `src/newsletter/rendering/skillMasterCompiler.ts`: 표지 미리보기 4개 텍스트 배치.
- `src/newsletter/rendering/skillMasterCoverScene.ts`: 대응하는 4칸 표면, 선택 계절 반영.
- `src/newsletter/rendering/skillMasterScene.ts`: 본문 선택 계절 반영.

회귀 테스트 2개: `skillMasterA4.test.ts`, `skillMasterCoverScene.test.ts`.
QA 전용 재현 도구: `scripts/qa/newsletter-final/` (제품 진입점이나 배포 설정에 연결하지 않음).

## 실제 출력 및 시각 확인

`createNewsletterProject` → 기존 마스터 preset / 기존 삽화 선택 / 공식 수달쌤 → `compileRenderDocument` → 실제 Scene → 실제 `renderA4Svg` / `renderCardSvg` → `BrowserSvgRasterizer` → 실제 Canvas PNG → `PdfLibImageComposer` 경로입니다. 가짜 PNG 헤더나 mock rasterizer를 사용하지 않았습니다. 11·12월의 성명·개인정보 없는 합성 원고와 합성 학교만 사용했습니다. 11월은 가을, 12월은 겨울을 **명시적으로 선택한 fixture**이며 월에 따른 계절 자동 선택 기능을 추가하지 않았습니다.

| 실제 PNG | 11월 | 12월 |
|---|---|---|
| A4 · 2480×3508 | [보기](11-rules/newsletter-a4.png) | [보기](12-rules/newsletter-a4.png) |
| 표지 · 1800×1800 | [보기](11-rules/01-card-cover.png) | [보기](12-rules/01-card-cover.png) |
| 주제 1 · 1800×1800 | [보기](11-rules/02-card-topic-1.png) | [보기](12-rules/02-card-topic-1.png) |
| 주제 2 | [보기](11-rules/03-card-topic-2.png) | [보기](12-rules/03-card-topic-2.png) |
| 주제 3 | [보기](11-rules/04-card-topic-3.png) | [보기](12-rules/04-card-topic-3.png) |
| 주제 4 | [보기](11-rules/05-card-topic-4.png) | [보기](12-rules/05-card-topic-4.png) |
| 주제 5 | [보기](11-rules/06-card-topic-5.png) | [보기](12-rules/06-card-topic-5.png) |
| 주제 6 | [보기](11-rules/07-card-topic-6.png) | [보기](12-rules/07-card-topic-6.png) |

[12월 8장 실제 출력 모아보기](december-contact-sheet.png).

실제 수정 전·후 비교: [A4](comparisons/a4.png), [표지](comparisons/cover.png), [본문](comparisons/body.png), [형식 오류 미리보기](comparisons/blocked-preview.png). 이 비교는 **제품 Source 간 비교이며 9월 마스터 비교가 아닙니다**. 오류 미리보기는 출판 결과가 아니며 해당 원고의 출력은 수정 전후 모두 차단됩니다.

시각 확인: 발행월·표지 4칸·공식 수달쌤·본문 6장 유지, 겨울 선택 시 Scene의 단풍 장식 제거를 확인했습니다. 기존 후보 삽화에 이미 그려진 가을 배경과 일부 `미니 삽화 필요` 표시가 남는 점도 확인했습니다. 이를 승인된 완성 디자인으로 간주하지 않습니다. 원본 자산이나 알 수 없는 실천 항목 삽화를 임의 제작·교체하지 않았습니다.

월별 receipt에 모든 실제 PNG/PDF의 byte 수와 SHA-256, Renderer Source, Chromium 버전, 원고·템플릿·자산 원장, 승인 차단 결과를 기록했습니다: [11월](11-rules/receipt.json), [12월](12-rules/receipt.json).

실제 PDF도 월별 A4 1쪽(595.276×841.89pt)·카드 7쪽(432×432pt)을 생성하고 `pdf-lib` 재파싱 및 `pdfinfo`로 확인했습니다. PNG 16개 전부 디코딩, PDF 4개 파싱, 파일 20개 SHA 대조 PASS: [검증 결과](output-validation.json). PDF는 PNG와 중복되는 대용량 바이너리(카드 PDF 약 11.5MB/월)여서 Git에 중복 저장하지 않았습니다. Cloud `.omo/evidence/newsletter-final/final/{11,12}-rules/`에 실제 원본이 있고 재현 도구로 다시 생성할 수 있습니다. GitHub PNG 증거는 모두 약 3MiB 미만이며 합성 자료로 한정했습니다.

## 템플릿·자산 및 9월 원본

- 저장 스키마·템플릿: V2 / `school-health-classic` / `templateVersion: 2` 유지(실제 receipt 기준; 이전 문서의 1 표기를 정정).
- A4 렌더 구현 식별자: `september-a4-2`.
- 표지 렌더 구현 식별자: `skill-master-cover-4-topic-preview`.
- 본문 기존 `SEPTEMBER_INNER_TEMPLATE`·색상·서체 토큰 유지. 신규 폰트·공식 자산 제작 없음.
- 내장 PretendardVariable, 수달쌤 및 삽화 파일의 **실제 bytes·SHA**: [bundled-assets.json](bundled-assets.json).
- 공식 수달쌤 SHA: `fd90b63e8d78ee53eb796c130315ac71d4c5a2a8b4af92e8e03cefdccc3ce302`, 내용·승인 원장 변경 없음.
- 9월 원본의 실제 검증 기록: [september-master-status.json](september-master-status.json). 후속 첨부 파일의 실제 크기·SHA가 기존 이미지 기록 3개와 일치함을 확인했습니다. [원본/계약서 전체 해시](master-comparison/original-verification.json).

| 원본(현재 실제 검증 완료) | bytes | SHA-256 |
|---|---:|---|
| `a4-style-master.png` | 2,211,951 | `70392a60c0b2fb75e1aca3e19c4ebebb36b56ade7ca041db9c1166b47d178efb` |
| `style-cover.jpg` | 151,521 | `af9c7eca6d94fd4c2fdf71dde24bf163caae515d21dc4406e56a5a9727e655df` |
| `style-inner.jpg` | 149,795 | `ac6eb186e781ad674dc5bd6df561591add6b4f4ff721fc60b264805f7b248640` |

이 3개 원본을 후속 첨부로 확보하여 실제 비교를 완료했습니다. [8개 비교 이미지와 필수 수정/사용자 승인 분류](master-comparison/README.md)를 확인해 주세요. 시각 비교 미실시 BLOCKED는 해소됐으나 디자인 승인 판정은 NEEDS_REVISION입니다.

## 저장·이미지 복구의 실제 범위

- 내장 수달쌤·라이브러리 삽화: 같은 asset ID/SHA의 내장 bytes로 복구 가능.
- 앱 AI 후보 commit 경로: 해당 프로젝트의 별도 파일과 grant가 존재하고 Main의 현재 프로젝트 권한을 통과할 때만 자동 load. 다른 프로젝트·변조·비정상 경로 차단. 관련 기존 IPC 테스트 재사용 PASS.
- 사용자가 직접 가져온 이미지: 현재 Renderer 메모리에 bytes가 있고, 저장 JSON에는 원장·SHA·배치·승인 상태만 있습니다. `UserImageImportPanel`의 이 경로는 Main asset 저장을 하지 않습니다. 종료 뒤 원본 파일 재선택이 필요한 경우가 있습니다.
- 새 브라우저 페이지로 재로드해 메모리가 비어 있으면 원본 선택 안내, 같은 SHA 파일 재연결 성공, 다른 bytes 거부, `exportApproval=pending` 유지 확인: [image-restore.json](image-restore.json).
- 설치 앱의 실제 종료·재실행 UI: NOT RUN. Node Main 프로젝트 재생성·재로드/이미지 IPC 테스트와 브라우저 새 페이지 검증을 구분합니다.
- [Issue #37](https://github.com/school-health-hub/BOGUNON_DESK/issues/37) “프로젝트 재로드 후 이미지 재연결 안내 개선”은 OPEN이며 이번에 중복 구현하지 않았습니다.

## 검증 결과

검증 transcript는 Git 텍스트 검토를 위해 줄 끝 공백과 마지막 빈 줄만 정리했습니다.

- 집중 테스트 **13 files / 82 PASS**: [focused-tests.txt](focused-tests.txt). 월 표시·마스터 유지·겨울/none·표지 4개·원본 불변·출판 차단·SHA·JSON·프로젝트 저장·이미지 권한 범위만 실행.
- 루트 TypeScript strict 검사 PASS: [typecheck.txt](typecheck.txt).
- 실제 Electron Renderer TypeScript 검사 PASS: [product-renderer-typecheck.txt](product-renderer-typecheck.txt).
- `npm run build` PASS: [build.txt](build.txt).
- `vite build --config electron-p0/vite.config.ts` PASS: [product-renderer-build.txt](product-renderer-build.txt). 기존 큰 chunk 경고는 남음.
- 별도 `lint` 명령은 이 package.json에 없음. TypeScript의 strict/noUnused 검사 및 `git diff --check` PASS로 기록하며 `npm run lint` PASS를 꾸미지 않음.
- Cloud의 기존 공용 toolchain 사용(Vite 8.3.0, Vitest 5.0.1 등). clean `npm ci`와 Windows 패키지 재검증은 NOT RUN. 의존성 파일 변경 없음.
- 외부 AI·실제 사용자 자료·SIGNAGE 업로드·패키징·배포: NOT RUN.

재현:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5179
# 별도 셸. 기본은 /usr/bin/chromium, 로컬 환경에서는 실행 파일 경로 조정.
node scripts/qa/newsletter-final/run.mjs .omo/evidence/newsletter-final/final
node scripts/qa/newsletter-final/restore.mjs
# previews.mjs는 수정 전·후 receipt가 있을 때만 실행.
```

기존 전체 QA, NS-06/NS-11 재개발, 전체 브랜치 병합은 하지 않았습니다.

## SIGNAGE 전달·출시 판단·beta.18

SIGNAGE로는 **출판 승인된 PNG를 사용자가 Google Drive에 저장하고 기존 Picker로 명시적으로 선택**하는 방식을 사용할 수 있습니다. 현재 합성 출력 8장은 각 3MiB·전체 32MiB 제한 안에 있습니다(월별 수치는 output-validation.json). 20장·2~60초 정책에 맞춰 사용자 재생목록을 구성하면 됩니다. 이번 QA 파일은 미승인 `reviewOnly`이므로 자동 업로드·송출하지 않았습니다. PDF는 현 중앙 Player 이미지 형식으로 직접 전달하지 않습니다. 별도 SIGNAGE API나 중복 저장 경로를 추가하지 않았습니다.

**beta.17 판단:** 기존 beta.17을 변경하거나 앱 전체 출시를 차단하는 조치는 하지 않았습니다. 다만 보건소식지 제작소를 ‘승인 디자인에 충실한 출판 완료 기능’ 판정은 **NEEDS_REVISION(미승인)**입니다. 원본 비교는 후속 작업으로 완료됐지만 표지 구성 차이·학교명·본문 마무리/삽화 누락과 기존 출판 승인 대기가 남아 있습니다. 실제 일반 출판 요청도 승인 대기로 차단됨을 확인했습니다. 이 상태를 출력 완료 PASS로 표시하면 안 됩니다.

**beta.18 권장 최소 범위:** 이 후보의 제품 코드 6개와 회귀 테스트 2개를 개별 검토하고, 완료된 원본 비교의 필수 수정 항목과 사용자 승인 항목을 먼저 반영합니다. 이미지 내용·출판 승인은 별도로 결정하며 임의 true 처리하지 않습니다. 사용자 이미지 재연결 UX는 #37 트랙에서만 후속 처리합니다. 편집기·AI 엔진·저장 구조·공식 자산 재개발은 권장하지 않습니다.
