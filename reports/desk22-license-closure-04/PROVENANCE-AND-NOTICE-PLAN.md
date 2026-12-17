# 재현 빌드 및 고지 반영 승인안

## 기존 결과와 새 판단

CLOSURE-03의 파일 1,500개, CJS 주석 npm 이름 111개, tarball 46개 및 SPDX 49개를 기준으로 사용했다. 공개 upstream의 고정 esbuild 구성은 CJS/Node22이고 공식 배포물에 대응하는 metafile은 확보되지 않았다. **후속 상태 WAITING_FOR_SUPPLIER**. 공급자 확인 전까지 같은 바이트 및 라이선스 검색을 반복하지 않는다. [CLOSURE-03 결과](../desk22-license-closure-03/LICENSE-CLOSURE-03-RESULTS.md)

## esbuild 증거 획득

1. 우선 공급자에게 해당 공식 CJS SHA에 결속된 원본 metafile 또는 산출물별 기여 목록, 외부 리소스 목록 및 빌드 환경을 요청한다.
2. 독립 재현이 승인되면 upstream 커밋, lockfile, Node/esbuild 정확한 버전, 빌드 OS, 버전 banner와 환경 입력, 사전에 빌드되는 workspace 자산을 고정한다. 별도 checkout에서 기존 `build({...})` 옵션에 `metafile: true`만 추가하고 반환된 metafile을 JSON으로 저장한다. 변경 전후 동일 환경의 CJS도 비교해 계측 자체의 영향 여부를 확인한다.
3. 출력별 `outputs[...].inputs`의 `bytesInOutput > 0`을 기여 입력으로 기록한다. `metafile.inputs` 전체, 외부 import, 동적 로딩, 별도 staging 자산 및 code-generated 입력 출처를 함께 보존한다. 패키지 버전은 소스 경로에 가장 가까운 고정 manifest와 lock 경로로 식별한다.
4. 공식 SHA와 비교한다. 일치 시 해당 출력과 재현 metafile을 증거로 연결하고 별도 외부 자산은 각각 대조한다. 불일치 시 `REPRODUCED_ONLY`로 표시하고 공식 입력 범위를 확정하지 않는다. 현재 독립 재현은 **NOT RUN**이며 공식 release 빌드 환경과 입력 provenance가 미확정이다.

## PDFium 및 Rust WASM

- PDFium은 고정 v2 배포와 vendor pin에서 GN args, 생성된 Ninja target graph, 최종 Emscripten link command/response file, 실제 archive/object 입력 및 link map을 함께 확보한다. embedded font·resource 원본 및 고지를 output 해시에 연결한다. 공개 DEPS, blob 일치, 특정 문자열 관측은 이전 증거로 유지한다.
- hwp5와 rhwp는 이전 고정 Cargo graph·patch 확인을 재사용한다. 공급자의 resolved target/feature와 rustc·wasm-bindgen·wasm-opt 버전, LTO 이후 실제 연결 crate·내장 자료, 산출물 해시를 얻는다. 독립 빌드가 승인되면 타깃 feature 트리·컴파일 명령·링커 증거 및 최종 WASM SHA를 함께 보존한다. 링크 최적화와 post-processing 이전의 그래프만으로 포함 코드를 확정하지 않는다.

## 제품 변경안 — 미적용

| 위치 | 승인 후 변경 |
|---|---|
| 엔진 리소스 | 원본 LICENSE, NOTICE, Unicode 고지, 공통 고지 및 각 구성의 라이선스/NOTICE 원문을 고정 manifest와 연결해 포함 |
| 제품 UI, 매뉴얼, 도움말, 소스 중 존재 위치 | 한컴 지정 문구를 원문 그대로 적용. “본 제품은 한컴의 HWP 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다.” |
| About·오픈소스 고지 | IeumOffice 0.14.2 이름과 고정 원본 출처, 실제 변경이 있는 경우 변경 고지, 제품 글꼴과 제3자 원문을 오프라인에서도 열 수 있게 표시 |
| 별도 승인 패키지 QA | 원문 포함, 자산·폰트·공지 적용 위치 및 해시를 실제 설치 후보에서 대조 |

한컴 문구 근거는 [한컴 HWP 공개 규격](https://online.hancom.com/support/downloadCenter/hwpOwpml)에 있다. 제품 파일·패키징은 이번 범위에서 수정하지 않았다.
