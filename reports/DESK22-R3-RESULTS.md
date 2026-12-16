# DESK22-R3 Windows 저장 확인창 검증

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
