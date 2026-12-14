# B19-RC-02 Windows 집중 검수

## 대상 및 무결성

동결 제품 3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152, 내장 패키징 Source 7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356, RC 브랜치 release/beta19-rc01의 기준 HEAD fa48787c59628cdc9383c8002dbe614e435b3523. QA 전용 브랜치는 qa/beta19-rc02다. 신규 제품 빌드·패키징은 0회다.

[원본 Artifact 16707075877](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49186383963/artifacts/16707075877)의 Actions 등록 ZIP digest는 1668a85935c4a5fda0a6b0addc04ed90b145f9d204cb832c48a1bf20ec9e4c12다. Cloud Windows에서 기존 암호문을 인증·복원하고 **실행 전에 두 EXE 모두** 아래 고정 SHA-256과 비교했다.

| 파일 | SHA-256 |
|---|---|
| NSIS | 7B448EA94342F02E2727EE1FA2A6F59F58DC4EF4E7FBE600919D57FFFBA6D2E3 |
| Portable | 59F8990458F4811D06E540CE40A6956369305AE0568C8EF0519402CD4ACE39FD |

로컬 자원 확인 시 가용 RAM 2.95 GiB, C: 여유 47.56 GiB, F: 여유 102.28 GiB였다. GUI 검수는 각각 독립된 일회성 windows-2025 runner에서 진행했다. 운영 사용자 프로필을 사용하지 않았다.

## 종료 및 Portable

- **NSIS 정상 종료 PASS.** 실제 설치 후 수다리 → 더보기 → 프로그램 종료를 클릭했다. 강제 종료 없이 실행 프로세스 종료 코드 0, Renderer 연결 종료, 설치 디렉터리에 남은 프로세스 0개를 확인했다. [설치본 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49189823044/artifacts/16707358067)
- **Portable PASS.** 실제 Portable wrapper를 별도 runner와 프로필에서 두 번 직접 실행했다. 두 번 모두 버전 2.0.0-beta.19와 내장 SHA, 바탕화면 위젯 및 수다리 표시를 확인했다. 첫 실행에서 저장한 합성 메모를 재실행 후 읽었다. 사용자 메뉴로 두 번 종료했고 각각 wrapper 종료 코드 0, Renderer 연결 종료 및 격리 TEMP에 남은 실행 프로세스 0개를 확인했다. [Portable 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49189823044/artifacts/16708161421)
- RC01의 최초 검사는 CloseMainWindow 호출 후 10초 이내 프로세스가 사라지는지를 검사했다. 제품 Main은 일반 닫기를 받으면 모드와 설정에 따라 창 숨김, 현재 도구 닫기 또는 전체 종료로 분기한다. 사용자 메뉴의 프로그램 종료는 전체 업무 창 승인과 저장 flush 후 앱 종료를 요청한다. 개별 서비스의 dispose 완료 시각을 별도 계측하지 않았다. [동결 Main](https://github.com/school-health-hub/BOGUNON_DESK/blob/7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356/electron-p0/main/main.mts#L760)
- RC01 업무 도구 검수의 reload 및 자동화 teardown이 멈춘 정확한 지점은 당시 증거만으로 특정할 수 없다. 정상 메뉴 종료와 미저장 시 거절을 따로 판정한다.

## 사용자 자료 호환성

기존 beta.18 후보 NSIS의 SHA-256을 고정값과 대조한 후 패키지에서 실제 앱을 추출했다. 제품 Source 954eb97338592e19b6d301166fe7d3fb05a1fe5c인 beta.18 Windows 앱에서 합성 자료를 저장하고 종료했다. 별도 경로에 프로필을 복사한 후 같은 Windows 사용자 및 DPAPI 환경에서 beta.19 설치본으로 열었다. 일정·할 일·메모·Finance·위젯·화면 설정·Dock 7개 비교가 모두 일치했다. 합성 암호문 복호화 성공. 스냅샷 SHA-256은 5f5db0dce4a3e9b4d34f213ad3364d886141d08fa8e3f7a60c5ae63bdcd5cd25다. 실계정 로그인·토큰 복원과 운영 사용자 이전은 실행하지 않았다. 이 beta.18 배포 후보에는 후속 Skill Engine이 없으므로 기존 스킬 이력 이전은 이 프로필로 검증할 수 없다. [두 버전 실행 및 비교 기록](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49190380414/artifacts/16708535420)

## 기존 증거 및 한계

RC01의 NSIS 초기 설정, 재시작 데이터 보존, 기본 패널 및 기존 7개 업무 도구 화면은 기존 판정을 유지하며 신규 PASS에 합산하지 않는다. 기존 소식지 모듈 직접 검사도 GUI 검사와 별도로 유지한다. [RC01 보고서](https://github.com/school-health-hub/BOGUNON_DESK/blob/fa48787c59628cdc9383c8002dbe614e435b3523/docs/qa/B19-RC-01-WINDOWS.md)

Windows runner의 실제 단일 화면은 1024×768, 작업 영역 1024×720, OS 100%였다. 실제 768×720 바탕화면 창에서 패널 360×456이 경계 안에 표시됐다. 네 모서리로 드래그를 시도했으나 측정된 최종 위치가 같아서 네 모서리 PASS로 판정하지 않았다. 고배율(125/150/200%)과 실제 복수 모니터는 NOT RUN이다. 입력한 LOW 한글 문안의 실행 캡처를 보존했다. 캡처의 실제 글리프에 대한 육안 판정은 미확인이다.

승인된 저장 지연 및 업데이트 실패 주입 경로를 설치본에 추가하지 않았다. 해당 시나리오는 NOT RUN이다. 운영 계정·DB·AI·모바일·공개 Release·운영 업데이트는 HOLD다. 검수 근거는 암호화 Artifact에 있으며 qa.zip.bogc 복원에는 기존 승인 전달 방식과 암호가 필요하다.

## 다중 창 종료 보호

실제 NSIS 설치본에서 수다리 입력과 독립 LOW 창의 서로 다른 합성 문안을 입력했다. 수다리의 사용자 메뉴로 종료를 요청하자 종료가 보류됐고 두 입력값을 읽고 다시 수정할 수 있었다. 다음으로 독립 LOW 두 창에 별도 문안을 넣고, 수다리 메뉴가 사용하는 production quit 요청을 해당 Palette의 실제 Preload에서 호출했다. 첫 확인창에서 닫기를 승인하고 두 번째에서 취소했다. 두 LOW 창의 문안이 일치했고 각각 새 텍스트를 입력할 수 있었다. 입력을 정리한 뒤 사용자 메뉴로 정상 종료됐다. 실제 작성창은 기존 production openWriter 경로로 열었다. AI 전송은 실행하지 않았다. [창별 승인·거절 및 LOW 실행 캡처](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49190630615/artifacts/16707448663)

## 소식지 GUI 및 기존 Scene 자료

실제 GUI에서 기존 합성 JSON을 작업 파일로 열고 내부 프로젝트로 저장했다. 별도의 완성 이미지 프로젝트에 PNG 2개를 같은 A4 페이지의 v1·v2로 등록했다. v1을 v3로 복원하고 화면에 표시된 SHA-256을 최초 이미지와 대조한 뒤 실제 승인 확인창을 눌렀다. 템플릿으로 돌아와 디자인을 포함한 원본 프로젝트의 모든 저장 파일을 이전 바이트와 대조했다. 기존 입력 JSON의 SHA-256도 965e0f6ad0a84e6d0c64760f19075ce3616571a0f84684343c63c099fb74a301로 유지됐다. 원본 파일 보존 PASS. 합성 JSON이 참조하는 이미지 원본 세트는 확보하지 못해 렌더링된 Scene의 시각 동일성은 NOT RUN이다. [Windows GUI 복원·승인 기록](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49190635502/artifacts/16707927808)

**GUI 출력 판정.** 승인된 페이지에서 A4 PNG 출력을 눌러 앱 소유 Windows 저장 대화상자까지 열었다. 격리 runner의 UI Automation에서 파일명과 저장 컨트롤이 모두 Pane으로 노출됐고 값 설정·실행에 필요한 패턴 요청이 실패했다. PNG GUI 파일 저장은 BLOCKED, 같은 경로에 의존하는 PDF GUI 저장은 NOT RUN이다. 대화상자를 가로채거나 저장 콜백으로 대체하지 않았다. RC01의 저장 모듈 출력 2종은 별도 PASS로 남긴다. [실제 대화상자 진단 및 승인 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49191520944/artifacts/16707978861)

## 수다리·계정 설정 호환성

beta.18 실행본에서 수다리 활성화·표시 설정, 높이 144 및 정규화 위치 (0.28, 0.71)를 저장했다. 프로필 복사본을 읽은 beta.19의 수다리 설정이 전체 필드에서 일치했다. 두 버전 모두 오프라인 계정 상태 조회가 성공했고 signedOut을 반환했다. Windows 계정 저장 구현 AccountVault의 두 Source Git blob은 3eeb59493e0622d0719dd57ec020a24b803a845f로 동일하다. 로그인 세션을 넣지 않았으므로 실제 계정 토큰 이전은 미검수다. [설정 호환성 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49191056763/artifacts/16707409481)

## RC01 업무 도구 검수 시간 초과 재현

동일 설치본의 생활기록부 도우미를 열고 자동화 종료를 요청한 대조 실행은 성공했다. 두 번째 실행에서는 창을 연 뒤 Renderer를 reload하고 DOMContentLoaded가 돌아오자마자 Playwright app.close를 호출했다. 이 경우 15초 이내 반환되지 않았다. 두 경우 모두 사용자에게 강제 종료를 요청하지 않았다. [teardown 단계별 대조 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49191124696/artifacts/16708142050)

후속 실행에서는 같은 reload 뒤 업무 화면이 나타나고 실제 초기 설정 버튼이 입력을 받을 때까지 기다렸다. 이후 app.close가 정상 반환했다. **RC01 자동화의 종료 요청 시점 문제를 재현하고 해소했다.** 제품 종료 코디네이터는 모든 Renderer가 준비되기 전에 온 종료 요청을 거절한다. 검수 절차에서는 화면 전환 직후 자동으로 종료하는 대신 실제 사용자 종료 메뉴 또는 업무 창 준비 완료를 기다린 뒤 종료하는 방법을 사용한다. [준비 완료 후 teardown 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49191348408/artifacts/16707629941)

일반 창 모드에 트레이 설정을 켠 합성 프로필에서는 Windows UI Automation으로 실제 표시 중인 업무 창의 닫기를 실행했다. 창이 숨겨진 뒤에도 같은 프로세스가 응답했다. 일반 창 닫기·트레이 상주 PASS. 이 결과와 사용자 메뉴의 완전 종료 PASS는 서로 다른 사용자 동작이다. [실제 Windows 창 닫기](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49191222268/artifacts/16707753216) · [화면 배율 및 가장자리 측정](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49190510764/artifacts/16708122603)

## 판정 및 사용자 실기 확인

Windows 전체 제품 수락은 PARTIAL, 공개 출시는 HOLD다. 현재까지 실제 사용을 막는 제품 결함은 확인되지 않았다. 제품 수정·새 패키징 대상이 없어 기존 두 실행본을 그대로 유지한다. release/beta19-rc01 원격은 fa48787c, integration/beta19 원격은 ffbe1add로 유지됐다. 기존 활성 체크아웃의 선행 3커밋 및 src-tauri/Cargo.toml 수정도 보존했다.

실기 확인은 기존 운영 프로필을 사용하지 않는 별도 Windows 계정에서 진행한다. 사용자 PC에서는 먼저 C: 10 GiB, F: 30 GiB, 가용 RAM 4 GiB 기준을 확인한다.

1. 평소 사용하는 Windows 디스플레이 배율에서 수다리를 네 모서리로 이동하고, 패널과 Dock이 작업표시줄에 가려지지 않는지 확인한다. 사용하는 보조 모니터가 있으면 한 번 옮긴다. 독립 작성창에 한글 한 줄을 입력해 표시를 확인한다. 지원 배율 전체에 대한 수락에는 125·150·200% 조건의 실제 화면 확인이 남는다.
2. 원본 이미지가 모두 포함된 합성 소식지를 열고 템플릿 Scene을 확인한다. 완성 이미지 프로젝트에서 복원·승인한 A4의 PNG와 PDF를 격리 폴더로 저장해 파일을 열고, 원래 템플릿으로 돌아와 미리보기를 대조한다. 실제 인증 및 AI 전송은 필요하지 않다.
