# 패키지 무결성 검수

고정 Source와 버전, 승인 OAuth Desktop Client 및 Scope, SUDARI projection CJS와 캐릭터, native helper와 오프라인 진입, 운영 Ed25519 설정, DESK17 기본 OFF를 승인 패키징 절차에서 확인한다. NSIS와 Portable을 별도로 추출해 각 내장 ASAR를 스테이징과 대조한다. 파일별 SHA-256, 암호화 컨테이너 해시, 인증 복원 및 Authenticode 결과는 실행 영수증에 기록한다. [패키징 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618)

NSIS와 Portable의 제작 및 암호화 Artifact 업로드가 끝났다. 최초 검사기는 beta.21 Source 고정값 때문에 실패했다. 패키징 당일 암호화 복원 검증은 PASS이며, Source 고정값과 재검증 모드 환경변수 이름을 수정한 뒤, 같은 암호화 Artifact에서 복원한 Portable·NSIS의 내장 계약을 검증했다. 두 실행 파일 모두 Authenticode `NotSigned`다. 두 파일에 포함된 운영 Ed25519 공개키 및 운영 피드 설정은 고정 기준과 일치한다. [원본 바이트 재검증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178)

| 실행 파일 | SHA-256 |
| --- | --- |
| `BOGUNON-DESK-Setup-2.0.0-beta.22-x64.exe` | `e8e8e30fc7371d949e7770ea07ae0dade434c095ea2a859450e998f8eda68b01` |
| `BOGUNON-DESK-2.0.0-beta.22-win-x64.exe` | `2b09aa81d8bceb2a7ddc8d2cf0f2df065f6e08d6e177384daba74dd462678228` |

Windows Runner는 원본 암호화 Artifact를 받아 두 파일을 복원했고, 고정된 실행 파일 SHA-256을 모두 대조했다. Cloud 셸 직접 다운로드는 GitHub의 Artifact 저장소가 HTTP 403을 반환해 BLOCKED다. [해시 및 복원 Run](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49354949785)

암호화 파일 SHA-256은 `e1d98b741072f5e812a8e419c8a4801a809ddfa1c58c9a084a5e2a2381878fe8`이다. Windows Runner의 두 단계 인증 복원이 통과했다. [검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178)
