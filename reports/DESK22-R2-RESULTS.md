# DESK22-R2 Windows 출력 진단

판정은 PARTIAL이다. R1의 네 Windows Artifact에서 Playwright trace를 재검토했다. 네 조건 모두 e2e 46행에서 studio 준비 확인이 30초를 초과했다. 따라서 R1의 240초 표면 오류로 실제 renderer 실행을 추정했던 기존 결론을 정정한다. 기준선 공통으로 관찰한 실패는 studio 진입과 종료이며 renderer 자체의 제품 결함 여부는 미확정이다.

제품 비교 기준은 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`이다. QA Source는 `a5eca5d06815a6c97891dd249ab8f9ca0896a37a`이다. [Windows Run 49814528991](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49814528991)

각 포맷을 별도 Windows 작업으로 실행한다. 기존 출력은 SVG를 이미지로 decode한 뒤 Canvas에서 PNG를 인코딩하며 PDF composer는 PNG를 사용한다. QA overlay는 studio 준비, 요청 및 확인, 파일 선택 IPC, 폰트, asset resolve, SVG, 이미지 decode, Canvas 인코딩, PDF compose, 저장 IPC 및 응답과 파일 읽기 시점을 기록한다. 이벤트는 정해진 이름과 경과 시간만 기록한다. 파일 write는 저장 IPC 구간에 포함되며 Main 내부 쓰기 시간을 별도로 측정하지 않는다.


## Windows 첫 실행

8개 Playwright trace에서 최초 실패는 일관되게 studio 준비 확인(30초)이었다. 온라인 6개 작업은 후속 종료가 완료되지 않아 표면적으로 240초 테스트 한도와 worker teardown timeout을 보고했다. 이 실행으로 PNG·PDF renderer 결함을 판단할 수 없고 양쪽 실제 출력물 검증은 BLOCKED다. UI 진입을 기존 저장 후 재열기 QA와 같은 DOM 활성화 방식으로 맞추고 Electron 종료 요청에 제한을 추가했다. 이 변경은 QA에만 적용했다.

| 조건 | Artifact ID | digest |
|---|---:|---|
| beta24-online-a4-pdf | 17009856828 | `sha256:594d419684d5e34170b6baeda939da2d4ba15fa58b794bad6cb4b94852756b4a` |
| c5-offline-a4-pdf | 17009785913 | `sha256:4e68a228f69ce5b61e85cfc6e5f217f91a6bcf2e037d4c8999f2db8556122e96` |
| c5-offline-a4-png | 17009331365 | `sha256:0352a6ad7b6012f17e0d1d4f3c57e6c6950d362c9b0df5ad5274d1d801ebfb93` |
| c4-online-a4-png | 17009216217 | `sha256:6c7d804bdf40d9878d02ebef232e8e6f37ff72d75e599324489b73db94d88896` |
| c5-online-a4-pdf | 17009136727 | `sha256:531548c62ede9360d43be33500a65da4095ff51d30e2a3d2970d4b5a2c9107ba` |
| beta24-online-a4-png | 17008646918 | `sha256:e1e77e1164bbe7d16cba04034bab54ad59f482f1151fb30a2265f7e50b980647` |
| c4-online-a4-pdf | 17008261994 | `sha256:07a614476893bbf360570adb18eebf96be7a71a01b3801291d8cbbe158dd08a9` |
| c5-online-a4-png | 17008256792 | `sha256:42d93eb5211c9fb191d73e5b1d17ad60c65fe685e779a479d08dc1ffe23e7afe` |

단계 이벤트를 타임아웃 이전에 JSONL에 기록하는 보강 QA SHA는 `58b042ec0a98e4bdc4419090a3337a0249182709`이다. [후속 Windows Run 49816062438](undefined)

세 기준선에서 overlay 적용을 로컬 확인했다. 이미지 및 PDF 구조 검증은 R1 검사를 재사용하며, PDF content stream 존재만으로 합성 본문 가시성을 확정할 수 없다. studio UI 활성화와 종료를 조정한 QA SHA는 `46dddc50ac9477d0564eb0fdf3068303b1ace139`이다. [재검증 Run 49816355294](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49816355294)
