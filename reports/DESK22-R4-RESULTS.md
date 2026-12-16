# DESK22-R4 네이티브 창 닫기 증거

## 최종 판정 PASS

독립 R4의 Windows UI 및 출력 8/8, 동일 조건 신규 회귀 0을 확인했다. [C5 전체 동일 SHA 재시도](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49827224835/attempts/2)의 원본 JSON에서 beta.24 1,890 PASS / 77 FAIL / 5 Pending, C5 overlay 1,910 PASS / 77 FAIL / 5 Pending, 신규 0을 확인했다. Artifact `17017522482`, `sha256:25d16d3cf3bfd7da9f2995ca5d15d87aa61850f42d3ad48487ab85d7882f4135`는 다운로드 ZIP과 digest가 일치했다. 최초 C5 계정 대기 실패는 집중 반복과 전체 재시도에서 재현되지 않았다. 최초 결과와 원인 미확정 상태를 별도로 보존한다. Windows 비교 범위는 기존 C6 Vitest 명령과 동일하다.

## Windows UI와 회귀 증거

C4 Windows 전체 비교 PASS. beta.24 1,890 PASS / 77 FAIL / 5 pending, C4 overlay 1,908 PASS / 77 FAIL / 5 pending, 신규 0. Artifact `17016390748`, `sha256:979b7fdc60edeb3d1d0b518ff59c3fe416d0f2c2a81c2d56cf89a15c698263ef`. C5 계정 집중 비교는 원본/overlay 각각 3회 PASS (각 실행 21개). Artifact `17016600530`, `sha256:12ed4dc463aa08339a0832e90ef302fda1cc94b06ec0bd25b2e00e08c90d032c`. Cloud Linux 계정·정책·경합 28/28 PASS. Main 및 Test TypeScript 검사 PASS. 첫 전체 회귀에서 관측된 C5 계정 실패의 원인 미확정으로 기존 전체 실행의 실패 기록은 유지한다. [전체 비교 동일 SHA 재시도](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49827224835/attempts/2)

**Windows UI 8/8 PASS**. Run 49828642615의 동일 SHA 재시도에서 C5 온라인 PNG도 PASS였다. beta.24·C4·C5에서 네이티브 dirty 경고, 취소 후 원고 보존, clean 도구 닫기 후 Palette 복귀, clean 제품 메뉴 종료 코드 0, in-app 나가기, 모달 키보드 및 포커스 복귀, 실제 PNG/PDF 검증과 임시 프로필 제거를 통과했다. Windows CIM 잔여 Electron은 0개다. 최초 C5 PNG 타임아웃 증거는 별도 보존했다. PNG 바이트 해시와 PDF의 Poppler 렌더 픽셀 해시는 R3 합성 결과와 일치했다.

- c5-online-a4-png · 17016405549 · `sha256:045712921b8e6b62613db5d69e841dc50c84dc738fd240fd07f559d237f0764e`
- beta24-online-a4-png · 17016020170 · `sha256:862de56c5b9afe8f35a4790fb411d7105f91ed6b9c9003a24ab16e7b54673764`
- c4-online-a4-pdf · 17015462352 · `sha256:088cbf8a6a050c6cc9743b5a9062159cb967e80c77752527d2cb18a3c00e5f67`
- c5-online-a4-pdf · 17015322395 · `sha256:14f7155edc9a0fa2eafe4543158668d0e01bcbf44a0ec2bed93fb00fe587ee88`
- c5-offline-a4-png · 17015011313 · `sha256:a14f020bc0aab45f730dbc16179663266d9813ea5aad414b5bae0e34eaa41437`
- beta24-online-a4-pdf · 17014763393 · `sha256:49cb4f36842a36dc722dfea9d730a5859f0497d8fea292fca28a9d8c7ea2bd00`
- c5-offline-a4-pdf · 17014493756 · `sha256:0cc5e9bece5791ef0e787673fce622760ddea1607b2dff1ccf8813f00dc20555`
- c4-online-a4-png · 17013967714 · `sha256:1a90cb6c843e94bbbfc97fe57ff85d24fced819a8cf7f8273ae8844cb66b8440`

전체 회귀 Run 49827224835의 첫 C5 비교는 기존 77, pending 5, 신규 관측 1이었다. `account.test.ts`의 합성 PKCE 로그인 준비 대기가 `schoolStatus=none` 상태에서 완료되지 않았다. controller만 변경했으며 계정 파일에는 제품 변경이 없다. 이 사실만으로 해당 실패를 제외하지 않는다. C5 증거 Artifact 17014323252, `sha256:3bcecb4c536d7ee7e5885ddd15bc58aaff9efad6beb69d79c6d4150d0dfb7d21`. 동일 Windows runner에서 C5 원본/overlay를 번갈아 반복하는 QA `7ab11954fe6c715818f40d9233824de2fbc557de`, [Run 49831127275](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49831127275)로 재현성을 확인한다.

최종 UI QA `d0ef5616536906b82ee11a15703037178f6b1411` 첫 실행의 결과는 실제 저장 8/8, dirty native close 경고 및 취소 보존 8/8, 전체 7/8이다. C5 온라인 PNG는 재시작한 clean in-app leave 후 Playwright 숨김 단언에서 전체 timeout이 발생해 동일 SHA의 실패 job만 재실행했다. 통과한 UI 작업은 clean native close, 제품 정상 종료와 임시 프로필 정리까지 확인했다. PNG 해시 및 Poppler PDF 렌더 픽셀 해시는 R3와 동일함을 확인했다. 로컬 회귀는 기존 정책 3개와 Palette startup 경합 4개를 합쳐 7/7 PASS다.

Run 49828642615 최초 시도 증거

- beta24-online-a4-png · 17016020170 · `sha256:862de56c5b9afe8f35a4790fb411d7105f91ed6b9c9003a24ab16e7b54673764`
- c4-online-a4-pdf · 17015462352 · `sha256:088cbf8a6a050c6cc9743b5a9062159cb967e80c77752527d2cb18a3c00e5f67`
- c5-online-a4-pdf · 17015322395 · `sha256:14f7155edc9a0fa2eafe4543158668d0e01bcbf44a0ec2bed93fb00fe587ee88`
- c5-offline-a4-png · 17015011313 · `sha256:a14f020bc0aab45f730dbc16179663266d9813ea5aad414b5bae0e34eaa41437`
- beta24-online-a4-pdf · 17014763393 · `sha256:49cb4f36842a36dc722dfea9d730a5859f0497d8fea292fca28a9d8c7ea2bd00`
- c5-online-a4-png · 17014494802 · `sha256:cfc2096c2c1bd44fc48f5d1cdeb6658b6d3e26f5d1490925d62a6983d8533860`
- c5-offline-a4-pdf · 17014493756 · `sha256:0cc5e9bece5791ef0e787673fce622760ddea1607b2dff1ccf8813f00dc20555`
- c4-online-a4-png · 17013967714 · `sha256:1a90cb6c843e94bbbfc97fe57ff85d24fced819a8cf7f8273ae8844cb66b8440`

## 제품 후보와 검증 기준

제품 수정 SHA `7ac4c42aad340a97aaa39146f93d4b2baf349102`. Windows trace `17013491593`는 renderer의 `returnToPalette=true`, Main의 `show-called → shown → hide-called → hidden`, ready 거부 없음과 일반 창 제목으로 복귀를 기록했다. Palette startup readiness가 끝날 때 진행 중인 tool/settings handoff의 창을 숨기지 않도록 조건을 추가했다. beta.24·C4·C5의 원본 controller blob은 모두 `e01254529e0c3353ac3167f1aee78ff579e8b968`이다. Windows는 각 고정 제품 checkout에 확인된 후보 controller blob만 격리 적용한다.

기존 정상 진입 사례에서 dirty native close 경고와 계속 편집 후 원고 보존을 확인했다. 일부 확인에서는 Escape 직후 닫히는 다른 창의 webContents를 QA가 조회해 예외가 났다. 해당 조회에서 파괴된 객체를 제외한다. 저장 후 정상 in-app 나가기는 창 숨김이 물리 포인터 응답을 끊어, 제품 버튼을 DOM에서 활성화하고 동일한 숨김/경고 단언을 검증한다. 하네스 종료용 `app.exit`는 실제 quit 승인과 구분한다. Main의 완전 종료는 quit coordinator에서 별도로 newsletter pending을 소비하며, tool-presented clean close의 정상 동작은 Palette로 복귀하는 것이다.

중간 UI QA `83be8f2189fa1a98d3dd8c196006233a6e5c33e8` [Run 49828019447](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49828019447). 독립 전체 비교 QA `62457fb628b93c022302c6a298c8f28677042aa1` [Run 49827224835](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49827224835). 로컬 workspace 정책 테스트 3/3 PASS.

Handoff 관측 Run 49825785687 Artifact

- beta24-online-a4-pdf · 17015555015 · `sha256:ddc95c57967b98bc8871536af466ff09a2082d9c3d96176744c8197ea8e9f2ee`
- c5-online-a4-pdf · 17015515034 · `sha256:5335b0172b7ae2c99a12907c5409d7a07e6605b26ea5ebc6b3bd5f7b2feccb74`
- c4-online-a4-pdf · 17014776048 · `sha256:966d4441822565ab39e115d18d0e90e11d5524cbc840622e6e7b42fd6f1b0eda`
- c4-online-a4-png · 17013516877 · `sha256:1cdadb30acc189d8baee63391eb042f0adafe799222f7b40851bc3346fee2fcd`
- beta24-online-a4-png · 17013137055 · `sha256:64da217b3505c68121a7e44bb6213450bf24efdd84a2d4e076c8324754f7beac`
- c5-offline-a4-pdf · 17013093005 · `sha256:9e2e67752226ed6f70829ad7ce29a5f24eba6ca89e36cec8d88c13e1eb50ab01`
- c5-online-a4-png · 17012707672 · `sha256:a3f6b6d0ec0440e7caa633cefeff72b5d5ff2fcc282021f92e840c621fda93b0`
- c5-offline-a4-png · 17012388834 · `sha256:9ab5771afec890102faa5936293e09b21386949ad87b2da014c1f4f8a2e16afc`

네이티브 show/hide 관측 Run 49826334770 Artifact (기록 시점)

- c4-online-a4-png · 17015755164 · `sha256:b4d4d1f15c0d857d5741a9f7c43dfb9a8bb65bb60ad1a0f750fee30a88832296`
- beta24-online-a4-pdf · 17013875995 · `sha256:c9095cf66a903540a2f78c29d250f3b30904e455755ab9c8ee2a7fd777960e6b`
- beta24-online-a4-png · 17013712043 · `sha256:819839eed062b9deff2c1c4543deed9151ad17c681cf4bbc93f31a7ea771b19a`
- c5-online-a4-png · 17013491593 · `sha256:dae078da8812979e6eee2c7619eb6cacf6c4a637a4b59f831ebae689257d08f9`
- c5-online-a4-pdf · 17013453764 · `sha256:82149b81d3320e616a97351d40041304dabf1a8230ab4756a56ba03ddbc561a8`
- c4-online-a4-pdf · 17013229491 · `sha256:7e9f6f8a8f51b728d99c51a13b6809a27651cd17f324640b60f5ad58ee78ffce`

검증 기준 제품은 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`이다.

Main native close는 settings-presented이면 settings 이벤트, tool-presented이면 `p0:tool:close-requested`, 일반 Palette mode에서는 창 숨김 및 상태 저장, 나머지는 tray 또는 quit 정책을 적용한다. NewsletterStudio의 in-app 나가기는 편집 모델에서 unapplied, 저장 원고 차이와 저장 중 상태를 검사한다. 종료 트랜잭션은 Main app quit 요청 경로와 별개로 취급한다. QA가 renderer의 Main Dock만 열거나 Main 창을 강제로 표시해도 controller의 tool handoff 객체가 생기지 않는다. R3의 해당 단언은 목적과 선행 조건이 맞지 않았다.

R4는 실제 Palette 도구 버튼으로 진입하고 Main 창 표시·도구 제목을 먼저 단언한다. dirty 원고는 닫기 → 경고 → 계속 편집 → 값 유지 → 재닫기와 폐기를, clean 원고는 native 닫기 후 Palette 복귀를 확인하도록 구현했다. 기존 확인창 포커스, 저장과 실제 파일 decode/parse, 임시 프로필·잔류 Electron 검사는 유지한다.

첫 QA `398713c8cd3505e6b779982bd8f09f5d9b0b5f17`, [Run 49824950754](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49824950754). 첫 실행은 학교 설정 버튼의 숨겨진 창 클릭 또는 네이티브 표시 단언에서 차단됐다. 다음 QA `d438f9988e2d7d2ead8404ab9c21dca28ab4209b`의 [Run 49825785687](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49825785687)에서 설정 진입을 정정한 상태로 실제 `returnToPalette=true`를 확인했다. 이어서 Main은 숨김 상태이고 일반 제목을 유지했다. 다음 QA `3eadb3a9b4e360ba4a64c6b17599bf6e5a4fd214`은 [Run 49826334770](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49826334770)에서 네이티브 show/hide 및 ready 거부 여부를 기록한다.

첫 Run Artifact
- c4-online-a4-png · 17013775965 · `sha256:2178c065b1b707361cf6a7292dbd73d060241fec7ed0b581ae7fa06013840e74`
- c5-offline-a4-pdf · 17013566336 · `sha256:662c4b42224d6fc62aa7a981b1b0d89e6923be10e51e9b8a5de8e0e215ee64dd`
- c5-online-a4-pdf · 17013382623 · `sha256:954f05392c928b431e4a5204464dde02a9b411d719c63ca908ca7a8590d42605`
- beta24-online-a4-png · 17013252749 · `sha256:2250a4cbe66f1508ec43308cfa0b667a4a82f73ca708967e6ed2c25dfb0afa0e`
- c5-online-a4-png · 17012923796 · `sha256:88741a15054fc438451b585a20cb7cdca6535618d87495123543ab7522ffdca2`
- beta24-online-a4-pdf · 17012814106 · `sha256:c7e4adc99d6bbd4d5366cf818c3b53daad6b1b0b6d27ba609706fb5a049ce5af`
- c5-offline-a4-png · 17012577855 · `sha256:b4c6f9f488e1ac9ed9ada5c13184f753f3f89813615941e0b074078dec2cc155`
- c4-online-a4-pdf · 17012298498 · `sha256:a3cac8efb64627046613ccd95af06e50320a554c4060820e8693301f85fdb82a`

R3 출력·초기 포커스·네이티브 복귀·정리의 독립 근거는 [R3 결과](DESK22-R3-RESULTS.md)에 있다. 동일 제품 SHA의 Win Vitest 비교는 기존 77, pending 5, 신규 0이었다. R4의 최종 실제 닫기 및 출력 결과는 문서 첫 절에 정리했다.
