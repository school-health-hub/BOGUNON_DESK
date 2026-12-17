# BOGUNON DESK 2.0.0-beta.16 — Windows 무료 시험판

> 일반판 Windows x64용 무료 사전 릴리스입니다. Store 배포본이나 정식 안정판이 아닙니다. 다운로드 전 미서명·계정 연동·백업 제한을 확인해 주세요.

보건교사의 일정·문서 업무를 한곳에서 정리하는 Windows x64 데스크톱 작업 공간입니다. 기존 Soft Rose Glass · Bento Workspace를 유지합니다.

- 업무 폴더가 비어 있을 때 Dock에서 관리 화면으로 연결하고, 설정에서도 등록 목록을 관리할 수 있습니다.
- DESK 로컬 일정과 BOGUNON 온라인 일정을 구분해 사용합니다. 공문 분석 결과를 사용자가 확인한 뒤 선택한 일정 대상으로 연결하는 흐름을 포함합니다.
- 위젯·Dock·빠른 메모와 공문·품의·생기부·보건소식지·교육영상 Finder·개인 Inventory·MY FINANCE 기존 기능을 유지합니다.
- 공동 SCHOOL WORKSPACE 운영 기능은 일반 사용자에게 제공하지 않습니다.
- Google Calendar는 기존 QA 실연동 기록이 있지만 일반 사용자 공개 OAuth 상태가 미확정입니다. 누구나 연결할 수 있는 기능으로 광고하지 않습니다.

## 다운로드

| 파일 | bytes | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214985074 | 5D3FAEBEBC3D99766D32A9C4C540607390917292827461A49200E75DE0D4B26E |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196078151 | 1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B |

제품 Source: 0d3082963fa3914cfc605220a832f189cab0fbf4, 기존 build-meta dirty=false.
현재 후보 두 파일은 NotSigned입니다. SmartScreen/기관 보안 정책이 실행을 제한할 수 있으며 보안 기능 비활성화나 인증서 신뢰 등록을 안내하지 않습니다.

처음 사용하는 분은 설치형을, 설치 없이 시험하려는 분은 Portable을 선택하세요. Portable도 자료를 Windows 사용자 프로필에 저장합니다. 설치형과 Portable을 동시에 실행하지 마세요.

## 자료와 업데이트 주의

일반판 Finance·기존 저장 스키마는 유지합니다. 제거·업데이트 전 원고·프로젝트를 저장하고 지원되는 도구별 백업을 보관하세요. 모든 이전 버전 업그레이드나 다른 PC/사용자 자료 이동을 보장하지 않습니다. Store 전용 백업/프로필은 이 후보와 다릅니다.

수동 다운로드 전용 태그 desktop-v2.0.0-beta.16을 사용합니다. 기존 beta 업데이터의 v 태그 검색과 분리되어 자동 업데이트로 제공되지 않습니다. 기존 공개 beta.15와 운영 피드는 유지합니다. 향후 자동 업데이트에는 승인된 Ed25519 매니페스트가 별도로 필요합니다. Windows Authenticode 서명과는 다른 검증입니다.

[설치 안내](https://github.com/school-health-hub/BOGUNON_DESK/blob/release/public-github-beta16-prep/docs/release/beta16/INSTALL-KO.md) · [문제 신고](https://github.com/school-health-hub/BOGUNON_DESK/issues/new)

## 재사용한 검증

- Windows 빌드·NSIS/Portable 패키징·CLI5/OCR 포함/ASAR 및 공개 설정 검사: Actions 47036542816.
- 변경 범위: 업무 폴더 집중 40건 성공/플랫폼 사유 1건 제외, Palette 6건, ASAR 4건.
- 학교 PC: 폴더 등록·Explorer 연결·등록 해제 시 디스크 폴더 유지·같은 프로필 재실행·정상 종료 성공 기록.
- 기존 BOGUNON/Google 실연동은 각각 당시 Source와 범위의 증거입니다. 새 Source에서 모든 실서버 기능을 반복한 것으로 표시하지 않습니다.
- 실제 서명된 업데이트·서명된 NSIS 제거/재설치·모든 이전 버전 데이터 보존 검증은 미완료입니다.

실제 화면은 별도 SCREENSHOTS.zip의 출처/범위를 참고하세요. 과거 GUI 증거를 현재 실계정/공동 Workspace 동작으로 표시하지 않습니다.
