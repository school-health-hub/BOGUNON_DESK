# DESK22-G2 커밋 분류 원장

beta.24 이후 B 구현부터 C6 QA checkpoint까지의 순서다. 제품 또는 혼합 행만 선택 이식 후보로 사용한다. QA·지원 검토 행은 재현용 harness, workflow, 시험 준비 변경을 자체 계층으로 검토한다. 적용 시 같은 기능을 보호하는 제품 단위 테스트는 선택 이식하고 배포 워크플로는 승인 SHA에서 별도로 확인한다. 실제 제품 및 혼합 커밋의 변경 파일은 [G2 인계](DESK22-G2-HANDOFF.md)에 기록했다.

| 전체 SHA | 분류 | Git 제목 |
|---|---|---|
| `bc0ebc3faa229e5ece7d5d084579ccbae4eaa56a` | 제품 또는 혼합 | feat(electron): add isolated document processing service |
| `ec41d40b7c42af1b09920c41439bdc5a53ff8143` | 보고서 | docs(desk22): record QA evidence and integration handoff |
| `d07b123b02d2248ca6586160b1cb293969426bfb` | 제품 또는 혼합 | fix(document-engine): harden ownership integrity and staging |
| `fcfd9d1568ccffa57ecf12aee97979f0c30cbb90` | 보고서 | docs(desk22): record B1 security and asset verification |
| `66c685086f74a0587381ed43c60a66ca835d6006` | QA·지원 검토 | test(document-engine): use physical fixture root on Windows |
| `2e063dfdc70c884b81b1e626b31cccf4278f9e4f` | 제품 또는 혼합 | feat(document-engine): add gated product adapter |
| `7e4028a357df527bc412dea0978eec6cb0584bed` | QA·지원 검토 | test(document-engine): add C1 Windows product QA |
| `0be28f05c307dab2ec15acc032d07a7cac6f4237` | QA·지원 검토 | ci(document-engine): enable isolated C1 branch QA |
| `486cd61076e3bd0e7aa85e1577320904722106f4` | QA·지원 검토 | fix(qa): extract nested IeumOffice NSIS payload |
| `61fbac3aabec51866e03c8f264d4457bd6eccd43` | QA·지원 검토 | test(document-engine): keep C1 profile inside runner temp |
| `2c5c226861ea37f62bdafdfeb921677c4fa13e89` | QA·지원 검토 | test(document-engine): bound Electron harness shutdown |
| `e94f0681e5dd3a20e1e0cd46a13dd17d2e708d59` | QA·지원 검토 | test(document-engine): retry Windows profile cleanup |
| `773fe3f6552bba88e5d58ee8b5cd512a7b06fa91` | QA·지원 검토 | fix(qa): normalize regression worktree paths |
| `830c31976ff62da84b5c461d423d38552efb38e9` | 보고서 | docs(desk22): record C1 product adapter verification |
| `d3c3c1ff8fb79317a54f4fb252824c3aeacbb381` | 제품 또는 혼합 | feat(official-document): connect guarded HWPX workflow |
| `0de67c8960a334a71912284506e90b400b9be4f7` | QA·지원 검토 | test(desk22): add isolated C2 Windows UI QA |
| `c4d59dd9cd9175e0091272545d731de2b0bdc934` | QA·지원 검토 | test(desk22): pass first-run setup in C2 UI harness |
| `295c2917d2ddbe74a9816e434eac7bd5a6d7eb55` | QA·지원 검토 | test(desk22): complete first-run guide in C2 harness |
| `0687c8c7cd4d684fe70b7f2eccf6b45df375df3f` | QA·지원 검토 | test(desk22): select current official-document tool card |
| `20024744caf1e45537d1955d543f79a7f9a1e732` | QA·지원 검토 | test(desk22): use exact draft body locator |
| `930ab92b5363547ba1d9cc5ad8cab0c0c387ff8b` | QA·지원 검토 | test(desk22): locate editable draft body structurally |
| `9baaca56da0f5b0653371aab2fa4f22dbd368b03` | 제품 또는 혼합 | fix(document-engine): report output collisions safely |
| `7deabbc63b5389e724eb8ea7312e62a25c5ba57c` | QA·지원 검토 | test(desk22): include document boundary fixes in C2 QA |
| `2511a98c6e8b685bfe32ab91d2154dcc672c2139` | QA·지원 검토 | test(desk22): capture bounded C2 UI evidence |
| `eee028f65dbcc7aca95ecde909b18b0f8a26afd4` | QA·지원 검토 | test(desk22): preserve C2 UI evidence as structured JSON |
| `bc2ef754bc4a6708805b3f570a346d55dc232c03` | 보고서 | docs(desk22): record C2 independent UI verification |
| `c752827a7da3de67c083722e6ae62d6185b7e401` | 제품 또는 혼합 | feat(official-document): add accessible structured review |
| `35031957b9a45c49ae04181667616b2e0d8a2215` | 제품 또는 혼합 | fix(official-document): reflect actual engine table output |
| `202aff349bd9c8c5a715753d30cd7e0860e18ec1` | QA·지원 검토 | test(desk22): verify C3 review and long cancellation |
| `4760e2316b8a28c6e45acd6126647e7f43a28a1e` | QA·지원 검토 | test(desk22): target exact C3 draft body |
| `98be07e7d8b7bb2d77bc0f3511099720e99b2d4f` | QA·지원 검토 | test(desk22): verify bounded Windows process drain |
| `ce394e9db8f715b64881273a15377edf6dc63dd3` | 보고서 | docs(desk22): record C3 independent verification |
| `fe2ea077fea15f3f42f4c0a76d2c1eaac0a9c634` | 보고서 | docs(desk22): correct C3 focused test count |
| `2253e095e90fc2006d7fe0fa8ed4be242b8b985b` | 제품 또는 혼합 | feat(document-engine): add general writer HWPX export |
| `7522dbd796b9ded6084dc67cf8a4cd213911b17a` | QA·지원 검토 | test(document-engine): add C4 Windows general writer QA |
| `c317947142a1ffaa19dc86e452c1ead59df71347` | QA·지원 검토 | test(document-engine): reopen C4 output through Main service |
| `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911` | 보고서 | docs(document-engine): record C4 independent QA evidence |
| `48000bc98094d3cbab91ddb82f648693c0860237` | 제품 또는 혼합 | feat(document-engine): add newsletter HWPX manuscript export |
| `dbd48744b7873f47569789a150e4ec601640d554` | QA·지원 검토 | test(document-engine): add C5 newsletter Windows QA |
| `a19066d9e330933bd0aff83c7673ec92fa1e90a5` | QA·지원 검토 | test(document-engine): isolate C5 synthetic newsletter fixture |
| `c9f12780600bc312c9fcb395b183986cea0aebae` | QA·지원 검토 | test(newsletter): follow current product entry route |
| `ae509875b42b88af0eabac64ced2b0015d0d3240` | QA·지원 검토 | test(newsletter): exercise current C5 editor and exports |
| `3c2ff2753d3b59de7784c4b39d32511fe0ead83f` | 제품 또는 혼합 | fix(newsletter): restore focus after HWPX completion |
| `ef8ee4e6085ac09167c5099fcbdad7a7af42fa65` | QA·지원 검토 | test(document-engine): trigger C5 QA on newsletter adapter fixes |
| `b537c23b84e6d8984ae410c737c9907d9d7b8adc` | QA·지원 검토 | test(newsletter): allow bounded native export rendering |
| `95df934089523bffb01321a5770a7335c1b4ed57` | QA·지원 검토 | test(newsletter): reset visual emulation before exports |
| `49d166ccd670063edf68d446fedc2fc5cc359cfe` | QA·지원 검토 | test(newsletter): classify native export runner timeout |
| `d83999903829551a8d77b3d75e5f2f1378372df3` | 보고서 | docs(document-engine): record C5 independent QA evidence |
| `c63aa6545dfe8f63fe76f77d2215f2be75c49bad` | 제품 또는 혼합 | feat(document-engine): connect Sudari reviewed HWPX export |
| `b2490b0d680805ae17dfd228242bf58d21df6096` | QA·지원 검토 | test(document-engine): add C6 Sudari Windows QA |
| `918141932d652b38b0d2bb5ff47d81ad9d8ee1c0` | QA·지원 검토 | test(document-engine): locate packaged Sudari palette by dock |
| `d47c85c8dac95659cd219f106110e542e6e4fab4` | QA·지원 검토 | test(document-engine): prepare Sudari palette QA profile |
| `8325d9890d258baca5b4742f73b1c1c3b5cd9351` | QA·지원 검토 | test(document-engine): follow Sudari auto-open contract |
| `866ac1b3e36f33493238859601da94c53ae545ef` | QA·지원 검토 | test(document-engine): locate Sudari window by product title |
| `644cff6c9b52802024260276b75baf3d0f762d08` | QA·지원 검토 | test(document-engine): enter C6 through Sudari character |
| `02d1cebdbc5349986c73a5d45966f3545f289c6a` | QA·지원 검토 | test(document-engine): enable Sudari in isolated QA |
| `91e3b34c3ce480025f6191b7c8d553dce80510c4` | QA·지원 검토 | test(document-engine): respect Sudari review visibility |
