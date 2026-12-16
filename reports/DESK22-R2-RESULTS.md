# DESK22-R2 Windows 출력 진단

## 최종 출력 검증

R2 종합 PARTIAL, 실제 PNG/PDF 출력 PASS. [Run 49818254690](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49818254690)에서 beta.24·C4·C5 온라인과 C5 오프라인의 두 포맷을 모두 독립 실행했다. Windows 검사에서 PNG signature, decode, 2480×3508, 비어 있지 않은 픽셀과 PDF signature, 파싱, 1페이지를 확인했다. 네 PNG 파일의 SHA-256이 일치했다. Poppler로 네 PDF를 열어 동일한 픽셀 결과를 확인했고 합성 제목과 본문이 표시됐다. 출력 완료 이후 종전 ‘닫기’ 초기 포커스 단언 실패가 남아 전체 job은 실패다. 제품 렌더러 변경 없이 기준선 공통으로 재현된 포커스 실패이며, 전체 신규 회귀 비교는 NOT RUN이다.

C5 온라인 PDF의 요청부터 파일 읽기까지 약 8.6초였다. JSONL에는 worker 폰트·이미지 decode·Canvas 인코딩·PDF compose·확인창·완료 응답·파일 읽기·Electron 종료 시점이 있다. Main의 개별 파일 쓰기만 따로 계측한 결과와 전체 process tree 잔여 수는 미검증이다.

최종 QA SHA `11bc344f5bd3cd03394514621610aedf7e21177b`. Artifact ID와 원격 digest

- c5-online-a4-pdf · 17010510530 · `sha256:d330c52523c37e5c770a1d81d6388e159ad27076142049c181a55ccc029616b7`
- beta24-online-a4-pdf · 17010296027 · `sha256:58d90bcf7fe82f0d7109cfebefebfc3eb30c03520ce08485c46660a4603dce4e`
- c5-online-a4-png · 17009932107 · `sha256:13c17afdf9ad41cb73813f5496ae1006f322a5a1c4e46936234646d20b2df964`
- beta24-online-a4-png · 17009139086 · `sha256:5c60e5be7ef1d90989317643b152c3f883ef1ff8a4274b196e66c5614e2a3b1d`
- c4-online-a4-png · 17008563504 · `sha256:7c00a1eaba0c9bf7cd5fa0334d712c814a5ddc14f2976ad217bb735789eae6ee`
- c5-offline-a4-pdf · 17008354453 · `sha256:f1dddac62dbf25593bb4f48ae0787ef809524fbcd3554afebdf4ae3c025b30ee`
- c5-offline-a4-png · 17007819252 · `sha256:765d4f243b500a4f8161ae5135626de3638ff5be9f483aa7bdf2861893eabf73`
- c4-online-a4-pdf · 17007619465 · `sha256:6592e158e5fca6d880e8e432edb61196e8a6fa5e6bf61976ccec50e9ed519c17`

Run 49817685459에서 학교 설정을 닫은 후 8개 작업 모두 Main 저장 확인창에 도달했다. `electron-p0/main/newsletter-export.ts`의 실행 순서상 이 시점에는 worker 생성과 Main 파일 구조 검사가 끝났다. 파일 저장 전 QA의 ‘닫기’ 초기 포커스 단언이 세 기준선에서 공통으로 실패했다. 이를 기존 출력 renderer timeout으로 분류할 근거가 없다. 실제 저장 검사를 포커스 회귀 확인 앞으로 옮기고 숨은 worker 이벤트도 수집한다. QA SHA `11bc344f5bd3cd03394514621610aedf7e21177b`. [후속 Run 49818254690](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49818254690)

Run 49817685459 Artifact

- c5-offline-a4-png · 17010555567 · `sha256:b5ede8f066d5a5e12e40ee7e5433e26faa699b6d9898ddd299c81ba4061f28ec`
- c4-online-a4-png · 17010063825 · `sha256:1443578df4ae32748d85ca8becc78ff7c92c3f41fa23ac9f9fcab4aa453461fb`
- beta24-online-a4-pdf · 17009699434 · `sha256:3a3b147bef724ff6dc1eca29a85c934bc13d3c2fa797855c483bdcb87a622c55`
- c5-offline-a4-pdf · 17009679437 · `sha256:4cdd30749396bddb180566350f97537ed57574763fbcd58fd418440b234721d6`
- c4-online-a4-pdf · 17008833725 · `sha256:77b4758340ec1564a928a023b671b5d7d8a12bd0c344d153079a9b38510c8f92`
- beta24-online-a4-png · 17007983645 · `sha256:7176262a93c18651bdef58c7c6159adbae6e94f6d7fc49fe49b11992ebfa4700`
- c5-online-a4-pdf · 17007773863 · `sha256:32ad74f8dd0cb3c68af7b7a926a1cadaa4fe76ef93d3930bb8fa265f99e93cca`
- c5-online-a4-png · 17007753772 · `sha256:0623e39f25b3dc0d9ccceed366e4e498688dc8356c153181eebe6c3f5089b986`

Main Dock 실행 Run 49817107073에서 Playwright는 첫 실행 학교 초기 설정 모달이 실제 버튼 클릭을 가로막았음을 기록했다. 동일한 사용자 동작인 ‘나중에 설정’으로 이를 닫고 숨김을 검증하도록 QA를 수정했다. 이전 Palette 방식의 studio 미표시 원인과 renderer 내부 원인은 별도 미확정이다. QA SHA `36f30ee3a623044f2fe9aab493554e703e699a9e`. [최신 Windows Run 49817685459](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49817685459)

Run 49817107073 Artifact

- c4-online-a4-png · 17010515160 · `sha256:cec74f490ee99333e28e71490ca5965eefdf5849b42106f03ed374268532fb3e`
- c4-online-a4-pdf · 17009903304 · `sha256:0b11483d2b68ac134a31b615f45b0aa70b370693ebd705ebf7e570b21d65a26b`
- beta24-online-a4-png · 17009434657 · `sha256:90cee7f3ca485a6a4cce0c95d491ed4a8d2c29e03987db80d041f04756208df0`
- beta24-online-a4-pdf · 17008707804 · `sha256:26d0f72a7992d65847b7ee5a31da5b60e45d2db368faf998b4923a725193d5ba`
- c5-online-a4-png · 17008067883 · `sha256:c6cb741802b6d5dc462a758c8ddf9af51cd2b487eb6a411e8289c66d7782ab84`
- c5-online-a4-pdf · 17007978740 · `sha256:d2855c7e6d63ae841e8cceea0425a2bdc384be86dd6c17211405032cdd81499a`
- c5-offline-a4-png · 17007968303 · `sha256:5212e75006ce65064e99d36f045ea6178cc077f34990cd2bf059b57cd3f0c6c6`

Run 49816355294의 8개 작업은 studio 준비 확인에서 동일하게 실패했다. 종료 보강 후에는 30초 스튜디오 실패가 Actions 로그에 직접 나타났다. 후속 QA는 C5 실제 UI 검증에서 사용한 Main Dock 진입, `[data-workspace="newsletter"]` 준비 확인 및 템플릿 직접 편집 단계를 적용했다. QA SHA `08435281435c01553b6e0882369bc407873769aa`. [Windows Run 49817107073](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49817107073)

Run 49816355294 Artifact

- c4-online-a4-png · 17009960705 · `sha256:4eca0f6e91e53e7f16097d7301e0415503954f3d8d04f0b3ecbf8b8ed704037e`
- c5-online-a4-pdf · 17009847706 · `sha256:041f99409c2c249f851db0f9f04c7d84d2528f73f916e326354f3828ed45146f`
- c4-online-a4-pdf · 17009818043 · `sha256:27eaf2dda40fba84ad30dddd9ff922b63a3515a1dc3cb1369a6f18ac4c71e0e9`
- c5-online-a4-png · 17009563516 · `sha256:01f41802bf3cd9c9e81da53b7b48cabe2f0d59ae1a31bdb6484da1f8c2c31f3c`
- c5-offline-a4-png · 17009027396 · `sha256:06d315ee5a750688457e98af25779669b3ba74e769f6b81fb87f70aa8846d219`
- beta24-online-a4-png · 17008442406 · `sha256:635e2b2cdb3b6913d52e94b8e6a585dfba32501157f867f4a5e42b6d07f04205`
- beta24-online-a4-pdf · 17008302756 · `sha256:622256e81be2bce6b78f152e02093f2706bb7e0a39f19d3e6a41aaf1ab9722c3`
- c5-offline-a4-pdf · 17008282231 · `sha256:4981011e9fb867a3e41d5bb968b6a183ae917f26b19127af8087e742873b5c58`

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
