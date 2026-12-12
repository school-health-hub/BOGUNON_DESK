# 9월 디자인 마스터 최종 비교·승인 준비

> 이 문서는 원본 수령 전 `3310207` 시점의 이력입니다. 첨부 원본 수령·해시 확인·8장 직접 비교를 완료했습니다. 현재 판정은 **원본 검증 PASS / 디자인 NEEDS_REVISION**이며 [최신 실제 비교 보고서](master-comparison/README.md)를 우선합니다. 아래 BLOCKED 문구는 당시 이력입니다.

## 결론: 디자인 승인 BLOCKED

기준 브랜치와 원격 HEAD `feature/newsletter-final-integration` / `7c9ceb7308716c7daf701a34ff1eecf237c73953`가 일치했습니다. 기존 12월 PNG 8개를 다시 열어 확인하고 기존 receipt의 SHA-256과 실제 파일을 대조했습니다. 8/8 일치합니다. 재렌더링·전체 QA·제품 코드 수정·출판 상태 변경을 하지 않았습니다.

필수 원본 5개가 Cloud에 없어 **9월 원본을 직접 열어 비교하는 작업은 BLOCKED**입니다. 기존 후보끼리의 비교 이미지를 9월 원본 비교로 바꾸어 부르지 않으며, 원본을 재구성하지 않았습니다.

## 1. 원본 접근과 버전

Windows 참고 경로:
`C:\Users\sehwa\Documents\Codex\ns3e-reference-readonly-20261029\monthly-school-health-newsletter`

Cloud는 Linux이며 해당 Windows 폴더는 마운트되어 있지 않습니다. `/workspace`, `/tmp`의 파일명 검색과 현재 제공된 Cloud/Executor Skill 목록에서 필수 원본 또는 `monthly-school-health-newsletter` Skill을 찾지 못했습니다. 이전 연결 Drive 원본 검색 결과도 재사용했으며 불필요한 추가 검색·업체 조사는 하지 않았습니다.

| 필수 파일 | 실제 원본 접근 | 실제 해시 재검증 | 9월 대비 시각 비교 |
|---|---|---|---|
| `assets/a4-style-master.png` | BLOCKED | NOT RUN | BLOCKED |
| `assets/style-cover.jpg` | BLOCKED | NOT RUN | BLOCKED |
| `assets/style-inner.jpg` | BLOCKED | NOT RUN | BLOCKED |
| `references/design-contract.md` | BLOCKED | NOT RUN | 해당 없음 |
| `references/bogunon-desk-contract.md` | BLOCKED | NOT RUN | 해당 없음 |

기존 출처 원장은 이미지 경로를 `references/...`로 기록하고 있지만 이번 요청의 원본 경로는 `assets/...`입니다. 경로만으로 같은 버전이라고 가정하지 않습니다. 기존 기록값은 [september-master-status.json](september-master-status.json)에 있습니다. 파일을 받으면 경로·실제 크기·SHA와 계약 문서를 함께 확인합니다. 해시가 다르면 버전 차이를 보고하고 임의로 마스터를 교체하지 않습니다.

현재 사용한 실제 Renderer Source는 `88b731900133c55d54dbfc132ae0cf236023b21f`, 출력 manifest의 템플릿은 `school-health-classic`, **templateVersion 2**, 디자인 스키마 V2입니다. 이전 README의 templateVersion 1 표기는 실제 receipt 2에 맞춰 정정했습니다. 재제작이나 템플릿 변경이 아니라 문서 오류 정정입니다.

## 2. 원본을 안전하게 전달하는 방법

원본 5개를 ZIP으로 이 대화에 첨부하면 됩니다. 가능하면 원본 `SKILL.md`도 함께 전달해 주세요. 공개 GitHub 저장소에 원본을 올릴 필요는 없습니다. 전달받은 자료는 먼저 크기·SHA·개인정보 포함 여부를 확인하고, 검토용 비교 이미지의 공개 적합성을 확인합니다. 원본 자체는 자동 커밋하지 않습니다.

Windows PowerShell 예시(원본을 읽기만 하며 수정·덮어쓰기하지 않음):

```powershell
$referenceRoot = 'C:\Users\sehwa\Documents\Codex\ns3e-reference-readonly-20261029\monthly-school-health-newsletter'
$referenceFiles = @(
  (Join-Path $referenceRoot 'assets\a4-style-master.png'),
  (Join-Path $referenceRoot 'assets\style-cover.jpg'),
  (Join-Path $referenceRoot 'assets\style-inner.jpg'),
  (Join-Path $referenceRoot 'references\design-contract.md'),
  (Join-Path $referenceRoot 'references\bogunon-desk-contract.md')
)
foreach ($referenceFile in $referenceFiles) {
  if (-not (Test-Path -LiteralPath $referenceFile -PathType Leaf)) {
    throw "원본 파일 없음: $referenceFile"
  }
}
$skillFile = Join-Path $referenceRoot 'SKILL.md'
if (Test-Path -LiteralPath $skillFile -PathType Leaf) { $referenceFiles += $skillFile }
Get-FileHash -LiteralPath $referenceFiles -Algorithm SHA256 | Select-Object Path, Hash
$referenceZip = Join-Path ([Environment]::GetFolderPath('Desktop')) ('newsletter-design-masters-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.zip')
Compress-Archive -LiteralPath $referenceFiles -DestinationPath $referenceZip
$referenceZip
```

이 ZIP은 파일명이 중복되지 않는 5~6개 파일만 담습니다. 전체 사용자 폴더·인증정보·프로젝트 개인 자료는 필요하지 않습니다. 대체 방법은 동일 ZIP을 사용자 본인의 비공개 Drive 폴더에 올리고 이 대화에서 접근 가능한 링크를 전달하는 것입니다. 학교 자료를 공개 공유로 바꾸지 마세요.

## 3. 기존 실제 출력 증거

[12월 8장 모아보기](december-contact-sheet.png), [출력 8개 파일·전체 SHA](12-rules/receipt.json), [실제 디코딩·PDF 검사 결과](output-validation.json)를 재사용합니다.

- [A4](12-rules/newsletter-a4.png): 2480×3508, 6개 주제.
- [표지](12-rules/01-card-cover.png): 1800×1800, 미리보기 주제 4개.
- 본문 6장: [1](12-rules/02-card-topic-1.png), [2](12-rules/03-card-topic-2.png), [3](12-rules/04-card-topic-3.png), [4](12-rules/05-card-topic-4.png), [5](12-rules/06-card-topic-5.png), [6](12-rules/07-card-topic-6.png).

A4↔9월 A4, 표지↔9월 표지, 본문 6장↔9월 본문의 **8개 원본 대조 비교 이미지는 미생성(BLOCKED)**입니다. 원본 없이 모형·대체 이미지·가짜 전후 이미지를 만들지 않았습니다. 기존 `comparisons/`는 21fb635와 후보 Renderer 비교일 뿐, 9월 마스터 비교가 아닙니다.

## 4. 규칙 대조

아래는 **이번 사용자가 제시한 규칙**과 현재 증거의 대조입니다. 확보되지 않은 원본 Skill의 계약서를 읽었다는 의미가 아닙니다.

| 규칙 | 판정 | 확인 내용 |
|---|---|---|
| A4 1장에 건강 주제 6개 | PASS | 기존 실제 A4에 2열×3행. |
| 표지 1장 + 본문 6장 | PASS | 기존 PNG 7장과 manifest 일치. |
| 학교명·학교 유형 표시 없음 | **수정 필요** | A4 발행 정보에 `2026년 12월 · 합성고등학교` 표시. 학교명은 이번 규칙과 명백히 충돌. 별도 학교 유형 필드는 출력에서 보이지 않음. |
| 카드 페이지 번호 없음 | PASS(현재 7장 범위) | 이미지 및 Scene에 카드 페이지 번호 없음. 수칙 1~4 표시는 페이지 번호와 구분. 파일명 앞의 01~07도 이미지 안 페이지 번호가 아님. |
| 올바른 학년도·월 | PASS(2026년 12월 fixture 범위) / CONDITIONAL | 2026년 12월, A4 하단 12월 일치. 1~2월의 학년도 경계는 이번에 새로 검증하지 않음. |
| 디자인 마스터 자동 변경 금지 | 이번 작업 변경 없음 / CONDITIONAL | 마스터 원본이 없어 원본 대비 변경 여부 전체를 보증할 수 없음. 제품 소스나 preset을 추가 수정하지 않음. |
| 승인된 이미지 원본 보존 | 내장 자산 변경 없음 / 원본 BLOCKED | 제품 기준 21fb635 대비 assets·fonts 변경 없음. 9월 파일 자체 보존·해시는 파일 수령 후 확인 필요. |
| 수정한 페이지만 다시 제작 | CONDITIONAL | 기존 테스트는 한 카드 수정 시 나머지 카드 결과 해시 보존을 검증하지만 mock rasterizer 기반임. **부분 재렌더 생략을 검증한 테스트가 아님.** 현재 outputEngine은 출력 호출마다 A4와 카드 7장을 모두 rasterize함. 내용 보존과 부분 출력 실행은 구분해야 함. |

## 5. 차이 분류 및 최소 수정 권고

### 반드시 수정할 결함 / 출판 전 충족할 항목

1. **학교명 노출**: A4 `publicationMeta`가 월과 학교명을 결합합니다. 최소 후보는 `src/newsletter/rendering/renderDocument.ts`에서 Skill 마스터 출력에 한해 발행월만 표시하고 관련 회귀 검증을 추가하는 것입니다. 개인 설정·프로젝트 저장 필드·학교명 원본을 삭제할 필요는 없습니다. 이번 승인 준비 작업에서는 코드나 기존 PNG를 바꾸지 않았습니다.
2. **미완성 삽화 표시**: 본문 카드에 `미니 삽화 필요`가 남습니다. 기존 최종 Scene 기준 주제별 미배정 슬롯은 2/2/4/2/2/3개입니다. 완료된 출판물로 승인할 수 없습니다. 기존 승인 삽화를 배정하거나 원본 계약이 허용하는 처리로 확정해야 합니다. 안내만 숨기거나 승인 상태를 true로 바꾸어 해결하면 안 됩니다. 원본을 받기 전 새 삽화를 제작하지 않습니다.
3. **출판 승인 대기**: 기존 QA 파일은 `reviewOnly=true`이며 일반 출판 경로는 자산 승인 대기로 차단됩니다. 이것은 보호 장치의 정상 동작입니다. 승인 전에는 변경하지 않습니다.

### 사용자 디자인 판단이 필요한 차이

- 학생 삽화는 상세한 이미지이고 수칙 보조 그림은 단순 벡터여서 한 카드에 두 화풍이 섞입니다. 혼합 화풍을 9월 계열이 허용하는지 원본과 사용자 판단이 필요합니다.
- 겨울 선택으로 Scene의 가을 장식은 제거됐지만 선택된 학생 이미지 안의 단풍 배경은 남아 있습니다. 이미지를 임의 편집하지 않았으며, 12월에 이 삽화를 사용할지 사용자 판단이 필요합니다.
- 본문 4번째 수칙은 캐릭터 옆 좁은 영역을 사용합니다. 현재 한글 텍스트를 읽을 수 있으나 제목·본문 크기, 행갈이, 여백이 9월 기준과 동등한지는 원본 없이 승인할 수 없습니다.
- “수정한 페이지만 다시 제작”이 AI/디자인 수정 범위를 뜻하는지, 파일 출력 단계의 부분 rasterize까지 요구하는지 계약서 확인이 필요합니다. 후자가 요구되면 부분 출력 기능은 별도 최소 설계가 필요하므로 현재를 구현 완료로 표시하지 않습니다.

### 원본 계열을 유지하는 허용 가능한 계절별 변화

원본의 허용 범위를 읽지 못했으므로 **확정된 허용 차이 없음**입니다. 월 표기 변경, 계절에 맞는 장식·삽화 교체는 후보이나, 자동으로 승인된 변형이라고 판정하지 않습니다. 확정된 원본과 템플릿 틀을 보존하는 조건으로만 승인 검토합니다.

## 6. 원본 확보 후 비교할 항목

A4·표지·본문 6장마다 실제 원본을 열어 다음을 대조합니다: 전체 레이아웃, 제목·본문 크기/위치, 삽화 크기/화풍, 배경/외곽선, 수칙 배치, 수달쌤 형태/비율/여백, 계절 장식, 한글 가독성. 기존 12월 PNG를 그대로 사용해 비교 증거를 만들고, 실제 수정이 승인된 페이지만 후속 재제작합니다. 원본을 받았다는 이유만으로 기존 출판 승인을 변경하지 않습니다.

## 7. beta.18 인계

현재 후보는 **디자인 승인 불가(BLOCKED)**입니다. 기존 beta.17·main은 그대로 유지합니다.

인계 최소 순서:

1. 원본 ZIP 수령 → 실제 bytes/SHA 및 두 계약서·Skill 버전 확인.
2. 기존 PNG 8장을 재사용한 원본 대조 → 결함/판단/계절 변형 분류 확정.
3. 학교명 출력 제거 및 미배정 삽화 해소를 필요한 페이지·파일에만 적용.
4. 부분 재제작 계약의 범위를 확정하고 필요한 경우에만 최소 후속 작업.
5. 사용자 디자인 승인 후에만 별도 출판 승인 검토.

이 작업에서는 기존 82 PASS를 재사용했고 전체 QA를 다시 실행하지 않았습니다. 제품 코드, 승인 원장, 이미지 bytes, beta.17, main, PR·merge·패키징·배포를 변경하지 않았습니다.
