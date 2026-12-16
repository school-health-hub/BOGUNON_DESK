# DESK22-R3 Windows 저장 확인창 검증

## Windows 회귀 비교 완료

[Run 49820197156](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49820197156) SUCCESS. 두 비교 모두 고정 beta.24 1,890 PASS, 77 FAIL, 5 Pending을 재현했다. 기존 Vitest 범위는 electron-p0/tests, src/dashboard, src/dock이며 별도 실제 Electron UI 결과는 아래와 같다. 두 Artifact ZIP digest를 로컬에서 GitHub 값과 대조했다.

| 후보 | PASS | 기존 FAIL | Pending | 신규 | Artifact | Digest |
|---|---:|---:|---:|---:|---:|---|
| c5 | 1910 | 77 | 5 | 0 | 17010958236 | `sha256:906de9a313751dbc96ba137b3b690dccf5e5f957edc5b9e294460055708fd6d6` |
| c4 | 1908 | 77 | 5 | 0 | 17010914040 | `sha256:b8fd8b15ee52999b06704c32fcfdc11729280fccace9dd0e5d45f35419b44caa` |

## 포커스 복귀 완료 및 남은 회귀

정리 확인 Run 49822111062의 Artifact 8개에서 ZIP SHA-256을 GitHub digest와 대조했다. Windows CIM의 잔여 electron.exe는 전 조건 0개였다. Electron 루트 프로세스 종료와 QA 임시 프로필 삭제도 기록했다. 비 Electron 자손과 실제 사용자 PC는 이 측정의 범위 밖이다.

- beta24-online-a4-png · 17012156617 · `sha256:8ba1b36f967d255b08c80b5086d44fa52c91e6f66a278fe25eed3be77fbf9068`
- c5-online-a4-png · 17012136493 · `sha256:80ec2fd6a4e9bb114e509099718d525827f2e5dd7e69c98fbe1c8931fe05b15c`
- beta24-online-a4-pdf · 17012111512 · `sha256:6b4c972cb159cb03917f3da701cf96c26803bb58064a2f3993b9a87ab23b382c`
- c5-online-a4-pdf · 17011712029 · `sha256:e2517a4dadd3a61dc00a0a558c2820e848fe6cda7e3bbaa066743e22e09b885b`
- c5-offline-a4-png · 17011322651 · `sha256:6d6a749c95495158249f7d04cad8a5c5b34e3c7243dfe2ae29902f1100b300b7`
- c4-online-a4-png · 17011242698 · `sha256:071748329831fa99566833aafe2d975f548993d12ccd1a184b1bef35a9f4d14a`
- c5-offline-a4-pdf · 17010624537 · `sha256:fd6d3c5149226a5770a9b79ad0d530de6f8a29ab9e941009c6bcb5e8061e8c2b`
- c4-online-a4-pdf · 17010584891 · `sha256:03ba8804dee48259b63d4856d35b70623979af0f0be5cfa751758894d35706cd`

Run 49821127494, QA `9b9f2296114497e448b38d5d006881609090d723`에서 QA가 숨겨진 owner를 표시한 뒤 사전 native 포커스를 확인했다. 8/8에서 실제 PNG/PDF 파일 저장, 모달 초기 포커스, 양방향 탭 순환, Escape와 닫기 버튼 취소, Escape 후 owner focus 복귀, 루트 Electron 종료와 임시 프로필 제거가 통과했다. 4개 PNG SHA와 4개 PDF의 Poppler 렌더 픽셀 SHA는 R2와 일치한다. 화면 낭독기 동작은 미실행이다.

전체 job은 8/8 실패다. 위 검증 이후 inherited 미저장 원고에서 Main 창을 직접 close할 때 guard 표시 단언(228행)이 실패했다. in-app 나가기의 미저장 guard와 편집값 유지 단언은 통과했다. Main close 정책은 실제 tool-presented 상태에서만 close-requested를 보내므로 하네스 경로와 제품 창 상태를 별도 재현해야 한다. 해당 회귀 단언은 그대로 보존했다.

Run 49821127494 Artifact

- c5-online-a4-png · 17012115851 · `sha256:3a6f77b84baf1cfb9ea101c587c828193d783b92d78610e1dde42aed751176af`
- c5-offline-a4-pdf · 17011241800 · `sha256:0f4a3151e31d58a6a84ba56f6ab6f6e6ae3048d6eb46e37e4245d6faa96e32b1`
- c5-online-a4-pdf · 17010981968 · `sha256:d85150ffeba4eb5d5ac1e57a1ee46225091db293f74d27901eab52488fa1eb15`
- c4-online-a4-pdf · 17010778318 · `sha256:1064eb2627defb37ad1a60b43d0572d5893d25af89c4a372795187d4a59e492a`
- beta24-online-a4-pdf · 17010538991 · `sha256:f25c3b7b724457dcb1f5b458a3390f34753a7352c0ed2b6166933dcef309996b`
- c5-offline-a4-png · 17010498908 · `sha256:42f2aef90c7d4c2102eceea5c751922b6c616ad81595b06793edeca0e2513173`
- beta24-online-a4-png · 17010143908 · `sha256:defeb6edf47273087bf6d40e3dd47a0ba3d79ca6e0052cd1f8bfe76a4b44c929`
- c4-online-a4-png · 17009949103 · `sha256:b6d43593d3c581dd79e704db8abc9666986ae4eb2fd4df780aa4117771860455`

실패 후에도 Windows CIM으로 잔여 Electron 프로세스를 확인하는 추가 QA SHA는 `134dc4a228dfbfbd27498677956e1a936f1213d2`이다. [정리 Run 49822111062](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49822111062)

Run 49820399329의 8개 focus JSONL에는 모달을 열기 전 ownerVisible=false, ownerMinimized=false, focus=none이 기록됐다. 숨겨진 owner에 대한 focus 요청은 native 포커스를 획득하지 못했다. 8개 작업 모두 실제 파일 생성 증거와 QA Electron 루트 종료, 임시 프로필 제거 이벤트를 남겼다. QA에서만 owner를 표시하고 foreground를 획득한 것을 확인한 뒤 동일한 Escape 복귀 계약을 재검증한다. QA SHA `9b9f2296114497e448b38d5d006881609090d723`. [Run 49821127494](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49821127494)

Run 49820399329 Artifact

- c4-online-a4-pdf · 17012330071 · `sha256:d9976083a5b6540c30c0896bb8d1eba44db9563f298dbf03ac83dcb635658495`
- c5-online-a4-png · 17011750701 · `sha256:3e539786e8efd7351977396ff97747f5cc30bcc5a8e2b5fd4ca3ce857b4e7ec6`
- beta24-online-a4-png · 17011610821 · `sha256:f1f4ded245b151b2d5c84899f1996822d1865dded1a7ba71b923e18a504beaf3`
- c5-offline-a4-png · 17011001360 · `sha256:af706643169fffc67566c222ca3fe2a6342bfd88734ecc1c8ac42cd725714bb3`
- beta24-online-a4-pdf · 17010926126 · `sha256:1f94cc76f8314f208ca1c429f5b6b5a1ed2341fdffda77b76b7ed9e28bc3889f`
- c4-online-a4-png · 17010572756 · `sha256:bd8d786c383c06a7d35a565540e006658e8e443485860529952f6d0d8928583f`
- c5-online-a4-pdf · 17010433085 · `sha256:6a8dbd9cfb0f1bc2a82419571a66e10679cd231b1dedc3eaa3b34a51a1a3531b`
- c5-offline-a4-pdf · 17010143328 · `sha256:8a75db0efbeb4d59c519aa946bd3e78f30adfc05c82be54acc93e8014aaba520`

종합 PARTIAL. Run [49819721272](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49819721272)에서 실제 출력 8/8, 모달 초기 포커스 및 양방향 탭 순환 8/8을 확인했다. Escape로 모달을 닫은 뒤 native 창 포커스 복귀에서 실패했다. 동일 조건에서 beta.24, C4, C5 모두 재현됐다.

제품 Source는 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`이다. 최초 QA Source `489b987de5dede05b4b6ef9be91a97e37650c84a`. 제품 코드 변경은 없다.

R2 Playwright trace에서 최초 ‘취소’ focused 단언은 통과했다. Shift+Tab 다음의 ‘닫기’ 단언만 실패했다. `rose-confirmation.ts`에 `p#description[tabindex="0"]`가 있고 실제 R3 focus JSONL 순서는 close → description → cancel → approve였다. 모달 가시화 직후·애니메이션 완료와 두 프레임 후·안정화 이후 모두 cancel이었다. 첫 Shift+Tab은 description이었다. QA 모델을 실제 접근성 계약에 맞췄고 기존 닫기, 저장하기, 취소 및 Tab 순환 단언을 유지했다.

네 PNG는 2480×3508 decode를 통과했고 R2와 동일 SHA-256이다. 네 PDF는 Windows 파싱에서 단일 페이지였고 Poppler로 렌더링한 결과가 R2 합성 페이지와 동일한 SHA-256 `6fab270dfd9e8ec9a21c98b5591913a7be91429f05ad0337d64d4eb2990757e8`이었다. Escape 후 모달 제거와 취소 파일 미생성을 확인했다. 첫 실행에서 native 창 포커스 복귀가 실패했으며 전체 잔여 프로세스 수는 검증되지 않았다.

| 조건 | Artifact | 원격 digest |
|---|---:|---|
| c5-offline-a4-pdf | 17011665159 | `sha256:8dd7585dce9bc665756c39f5213a168cf7cb18da0825f15c8769f33917d2c572` |
| beta24-online-a4-png | 17011400338 | `sha256:6394ba5836cd0b9bbef1ef32d8f4dc610140b9e02359926f241c0a81598de815` |
| c5-offline-a4-png | 17011235700 | `sha256:8085cd0b12079e0e14bd850e14636332159bfde9faf5834aeb2992e0a8b6c017` |
| c5-online-a4-pdf | 17011015629 | `sha256:61546b75ede71129759b7eb7ed1d587a9fe7fbb24519253036d062b60a485bfe` |
| c4-online-a4-png | 17010611957 | `sha256:5638950385addf61e0cab11db1dcfc30027acc363f904b43babb2f2835236e82` |
| c5-online-a4-png | 17010437367 | `sha256:7a51b714e26b59148a7c3b008fbbfcdeb1622426ff43b0869f8d26a3125c8e18` |
| beta24-online-a4-pdf | 17008949410 | `sha256:4c71cc6aa0ebf32a59a416c6558e0870c0238a265f3db6a93dcfbbf5ea076069` |
| c4-online-a4-pdf | 17008589429 | `sha256:5a905426c616255fdaf3bf356f0ba6ba76a49855ebfd2a7dbeb29640b558ef5b` |

후속 QA `e7305f973233c8b1ef60a4a5ca1e68c81d254470`는 모달 표시 전 Main 창 foreground를 확립하고 Escape 뒤 실제 복귀를 관찰한다. 자체 QA 프로필 제거도 단언한다. [후속 Run 49820399329](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49820399329)

별도 Windows 회귀 QA `ec87f628ec262478107db5cf727ebc6084bee4f7`는 고정 beta.24 대 C4/C5를 각각 기존 C6 비교 범위와 동일 설정으로 실행해 테스트 identity를 비교한다. [회귀 Run 49820197156](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49820197156)
