# DESK22-R5 누적 독립 후보 검증

상태 **PASS — C1–C6 + R4 누적 독립 기능 후보**. C6 원격 기준 `a2c2c62143c2cb752a1f322fcb4edf233ac163f2`에 R4 제품 가드와 대응 단위 테스트만 적용했다. 제품 checkpoint `56dc27b00d49bf888ed5d60243fc84433864154b`과 테스트 포함 고정 후보 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`를 구분한다. 최초 제품 변경은 `electron-p0/main/desktop-surface-controller.ts`, 대응 테스트는 `electron-p0/tests/desktop-palette-startup-r4.test.ts`다. C6 전체 문서 처리 코드와 안전 계약 위에 Palette startup의 workspace 숨김 조건 1개를 적용했다. R4 보고서의 일괄 이식은 하지 않았다.

## 최종 UI 증거

- 실제 HWPX 5/5 PASS. 보강 QA는 C2–C6의 실제 UI JSON 다섯 개를 포함한다. 수다리의 native close·재열기 및 확정 원고 보존, 설정 handoff, create-only, 200% 확대, forced-colors, 키보드 focus, 기존 출력 보호를 확인했다. 장시간 child 종료 검증 4/4, 잔여 Electron 0. Artifact `17019883553`, `sha256:0341e2d2a2cddcfa9fffb30f01c4ea64591170639814433688865afb0191d3cb`. [Windows Run 49840814796](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49840814796)
- 실제 PNG/PDF, dirty/clean native close, 기존 편집 및 포커스 보호, 제품 정상 종료, 임시 프로필 제거와 잔류 0 모두 PASS. 최종 출력 QA `a56c7fa5867d23c18a306f84e412026956985cd4`는 숨겨진 renderer를 Main 소유 window의 webContents에서 읽고 native visibility와 각각 단언한다. PNG Artifact `17021036412`, `sha256:a0544183e3ed767e7d928f600493a261fefefe2a312e11b0f8c9bdc32c7cc430`. PDF Artifact `17020263252`, `sha256:7ede0a7ecb9a96a9d7fe8fa47c92d2dc02f0a2ac9c7288de8b2d041a19a7fb8b`. 두 다운로드 ZIP digest, PNG 바이트 및 PDF Poppler 해시를 대조했다. [Windows Run 49842465673](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49842465673)
- 첫 PNG와 동일 QA SHA의 재시도도 성공했다. Artifact `17018464136`, `sha256:90f8e88868d1b677bc15c83503117bca9540e03a86f1422f191d8cefc02eb309`. 중간 QA `97d313e267e5d6098da34e311a7797e98f19d282`는 PNG PASS `17021181627`, PDF의 실제 출력 후 Playwright evaluate 관측 지연 `17021121810`을 기록했다. 최종 수정에서는 기존 DOM 및 창 기대를 유지한 채 Main 관측으로 전환했다. [중간 Run 49841416122](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49841416122)

## 검증 이력

- Cloud Linux Main·Test·Renderer TypeScript와 Electron production build PASS. 정확한 Electron 45.2.1 Linux 배포 ZIP은 공식 release SHA-256을 대조해 준비했다. 자동 다운로드가 실패한 첫 실행과 staged 자산 미준비 실행은 환경 준비 실패로 보존한다. 준비 후 실패 0, 고유 101/101 PASS. C6 66개, R4 신규 4개, 기존 Palette lifecycle 8개, 계정 21개, ODT 2개가 각각 다른 테스트 identity다.
- Windows Server 2025 Datacenter 빌드 26100, Node 24.22.1, Electron 45.2.1. 첫 HWPX Run은 C2–C6 실제 UI 5/5, focused 78/78, ODT 2/2, TypeScript 및 production build PASS. 제품 UI 및 제한 IPC 이후 합성 user-cancel, near-complete cancel, timeout, timeout-cancel race 4가지에 parent/descendant 모두 종료되고 전역 비교에 잔여 Electron 0이었다. QA `83739c6f894a26661dd71066b76b61894e05d45c`, Artifact `17020376430`, `sha256:fc65ed06ffdf70659fa5e269c27729d90b7942f88668c0d422f6fa9d7ef9c331`, 다운로드 해시 일치. [Run 49839495511](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839495511)
- 보강 HWPX QA `daffad21bf08e9713b55e611e26d7c27be1f174d`는 C6의 실제 Palette 수다리 진입, 명시적 저장 및 재열기에 assistant native close·재열기와 설정 handoff를 추가하고 C2–C6의 개별 증거 JSON을 포함한다. [Run 49840814796](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49840814796)
- 실제 PDF 1페이지 A4 PDF 1.7, Poppler `pdftoppm -scale-to 720 -singlefile -png` 결과 `6fab270dfd9e8ec9a21c98b5591913a7be91429f05ad0337d64d4eb2990757e8`, R4와 일치. Tool handoff, dirty 경고 및 원고 보존, clean native close, 제품 종료 코드 0, 임시 프로필 제거 및 잔여 Electron 0을 함께 확인했다. Artifact `17020451718`, `sha256:7cd16d6293f58c4c33b82cdd3cea96b5f596c2221b9100351ea30c1e2948025d`, 다운로드 해시 일치. [Run 49839495268](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839495268)
- 첫 PNG는 실제 출력·디코딩 2480×3508, PNG 파일 SHA-256 `9dbf0abf06ba2caf6d877d9009754b7c3161c95cdcb6e93f0ab24efe92efe939`로 R4와 일치했다. dirty native close와 취소 원고 보존을 통과했다. 이후 clean in-app leave 과정의 Playwright `toBeHidden`에서 240초 timeout, worker teardown 60초를 기록했다. trace의 마지막 제품 동작은 저장했던 원고 재열기와 정상 leave 버튼 클릭이다. 최초 Artifact `17020876067`, `sha256:354e31ea613776395239777401c660d85082de012e7d15d8cc68015a3b5dc36d`, 다운로드 해시 일치. 같은 SHA 재시도와 별개로 QA `97d313e267e5d6098da34e311a7797e98f19d282`에서 네이티브 visibility 및 숨긴 renderer DOM의 상태를 각각 검증한다. [동일 SHA 재시도](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839495268/attempts/2) · [관측 보강 Run 49841416122](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49841416122)
- 전체 Windows 비교는 beta.24 및 C6 최종 HEAD에 대해 안전한 후보 제품 SHA를 고정했다. 최초 Run 49839495129의 setup은 잘못 지정한 Artifact action SHA로 실패했다. 핀을 바로잡은 비교 QA `6bc2e23ebca485a3644c7b825f67c9d01d051111`에서 동일 제품 후보를 검사한다. R4 최초 계정 준비 지연은 R4 증거에 남아 있으며 전체 테스트에서 계속 비교한다. [Run 49839896092](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839896092)

## 최종 전체 회귀

같은 Windows 환경, 고정 Node·Electron 및 Vitest scope에서 원본 JSON identity를 비교했다. 두 작업에서 R5 결과가 일치했다. [Windows Run 49839896092](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839896092)

| 검증 제품 | PASS | FAIL | Pending | R5 신규 |
|---|---:|---:|---:|---:|
| beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6` | 1,888 | 79 | 5 | 비교 기준 |
| C6 원본 `a2c2c62143c2cb752a1f322fcb4edf233ac163f2` | 1,911 | 77 | 5 | 비교 기준 |
| R5 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be` | 1,915 | 77 | 5 | 두 기준 모두 0 |

- 공통 실패 77개는 기존 identity다. beta.24에서만 구매 정산 XLSX 성공 안내 단언과 합성 updater 설치 거부의 12초 대기 제한 2건이 추가로 관측됐다. 비교기의 RESOLVED 2는 이번 관측 차이이며 원인 확정이나 제품 수정 근거가 없다. R4 최초 계정 준비 실패는 두 R5 전체 비교에서 재현되지 않았다.
- beta.24 비교 Artifact `17021461626`, `sha256:a01e04364f93b6da6cd95310a5e0ada5b02414c944f3a3797933348f32a62e6d`.
- C6 비교 Artifact `17022136207`, `sha256:e755388abaa20276c874c2ef0cd710a07a743d6b8f4d49955eabe66b39ffc567`.
- 두 다운로드 ZIP의 SHA-256 일치. 네 실행 모두 prepare 종료 코드 0, 테스트 실패는 위 identity로 분류했다.

## 인계

실제 화면읽기 프로그램은 NOT RUN. 엔진 manifest SHA-256 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`를 유지했다. 실제 제품의 네트워크 격리 및 hard cap, 전체 reparse 정책, 재배포는 별도 Gate다. R5를 공식 통합 대기 후보로 동결할 수 있도록 제품과 QA checkpoint를 위에 기록했다. 공식 승인 기준이 확인되면 G4 임시 index 검증을 시작하고, 재배포·서명·패키징에는 S4의 승인 절차를 적용한다.
