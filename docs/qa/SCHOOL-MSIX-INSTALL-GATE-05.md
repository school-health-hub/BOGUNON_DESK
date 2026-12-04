# SCHOOL-MSIX-INSTALL-GATE-05

2026-12-04 KST. 학교 PC의 설치 전 읽기 전용 점검. **설치 HOLD**. 이전 해시·복호화·payload 검증은 [SCHOOL-LOW-RAM-QA-04](SCHOOL-LOW-RAM-QA-04.md)의 PASS를 재사용했다.

## 검증 파일 및 신뢰 상태

F:의 비공개 검증 폴더에서 signed MSIX 264,494,074 bytes 및 공개 CER 796 bytes의 존재를 확인했다. 파일명은 각각 `BOGUNON-STORE-QA-signed-x64.msix`와 `BOGUNON-STORE-QA-public.cer`다. 다운로드·복호화·파일 내용 해시를 반복 실행하지 않았다.

CER에서 읽은 Subject는 `CN=BOGUNON-PRIVATE-QA`, thumbprint는 `8686E8C264EE1EE79BEF946B6453C3515102B429`로 일치했다. 개인 키는 없고 인증서는 2026-12-11 09:20:21 KST에 만료된다. CurrentUser와 LocalMachine의 TrustedPeople, Root, Disallowed, My에서 동일 thumbprint와 동일 Subject가 모두 0건이었다. QA AppX `BogunonDesk.StoreNoFinanceTrial`은 현재 사용자 및 전체 사용자 조회에서 0건이었다.

## 기기 관리자 정책 및 자원

현 셸은 상승된 관리자 토큰이다. 확인한 Appx 정책 키와 ApplicationManagement 정책 경로의 AllowAllTrustedApps, AllowDevelopmentWithoutDevLicense, BlockNonAdminUserInstall에서 명시된 값은 발견하지 못했다. 이는 기기 관리자 허가, 실제 적용되는 모든 보안 정책 또는 MDM 등록 상태를 증명하지 않는다. **학교 기기 관리자 허용 여부 미확인**. 새 신뢰 등록 전에 관리자 정책 허가와 사용자의 명시 승인이 모두 필요하다.

C: 50.26 GiB, F: 114.68 GiB로 10/30 GiB 조건 충족. 가용 RAM 1206–1376 MiB, 커밋 여유 약 13.67–13.85 GiB. 재표본에서도 페이지 인 활동이 최대 4425/s로 관측됐다. TiWorker·TrustedInstaller는 응답 중이었고 BOGUNON 및 msiexec 이름의 프로세스는 조회되지 않았다. Windows 서비스가 보인다는 사실만으로 실제 설치 진행을 확정하지 않았다. 현 단계에서 설치·신규 수동 QA 묶음은 기존 2.5 GiB 기준 미달로 HOLD. Guardian의 일반 단일 데스크톱 기동 하한 0.75 GiB는 충족하지만, 이번 설치 승인이나 안정적인 현장 QA를 보장하지 않는다. 자동 GUI 4 GiB도 미충족이다.

## 승인 범위와 정확한 원상 복구

승인 대상은 위 공개 CER 한 장을 상승된 관리자 권한으로 `LocalMachine/TrustedPeople`에 임시 추가하는 것이다. 이 컴퓨터의 사용자 전반에 영향을 미치며, 같은 키로 서명된 다른 MSIX에도 신뢰가 적용될 수 있다. Trusted Root·CurrentUser 신뢰·PFX·보안 정책 변경은 이 승인 범위 밖이다. [Microsoft MSIX 서명 가이드](https://learn.microsoft.com/en-us/windows/msix/package/sign-msix-package-guide) · [Microsoft Windows 앱 키 및 신뢰 지침](https://learn.microsoft.com/en-us/windows/apps/dev-tools/winapp-cli/security).

승인 후 변경 전 해당 인증서 저장소의 thumbprint와 사용자별 QA PackageFullName을 기록한다. 지정 CER 한 장만 추가한 뒤 차이가 정확히 해당 thumbprint 한 건인지 확인하고, SignTool 서명 검증을 통과한 경우에만 별도 설치 승인 범위에서 진행한다. QA 후 외부 암호화 백업과 증거를 보존하고 앱을 정상 종료한다. 별도 제거 승인에 따라 이번에 등록한 정확한 QA PackageFullName만 제거한다. 이번 작업이 추가한 경우에만 관리자 권한으로 `Cert:/LocalMachine/TrustedPeople/8686E8C264EE1EE79BEF946B6453C3515102B429` 항목 하나를 제거한다. 같은 Subject 전체를 제거하지 않는다. 전후 인증서 목록과 QA 앱 등록, 소유 프로세스의 차이가 원상 복구됐는지 확인한다. 이번 점검은 복구 명령을 실행하지 않았다.

## 인계

기능 브랜치 `feature/msix-store-no-finance-01`의 로컬·추적·실시간 원격 HEAD 일치 `54802b6654007c3aa000c0d86a026a37e3350d93`. 공개 Git에는 04·05 보고서만 보존한다. 제품·설정 파일 변경, 인증서 등록, 앱 설치·제거, 서비스 중단은 수행하지 않았다.

## Windows 11 x64 별도 설치 QA 인계

[기존 클라우드 백업 QA](STORE-DATA-BACKUP-01.md)의 Windows Server 2025 x64 설치·합성 일정 백업·제거·재설치·복원 PASS와 기존 ARM64 설치 이력은 각 환경에 귀속한다. [학교 PC 경량 검증](SCHOOL-LOW-RAM-QA-04.md)에서 동일 제품 payload의 2-pass 인증, 원본 대비 284개 payload 항목 및 manifest·ASAR·block map 일치, signed MSIX 및 CER 해시 일치를 확인했다. 학교 PC 설치는 정책 허가 미확인과 자원 미달로 종료한다.

- 학교 PC의 Windows Sandbox는 Disabled이며 로컬 Hyper-V VM 목록은 0개였다. 학교 PC 기능 활성화나 VM 생성은 수행하지 않는다. [Microsoft Sandbox 요구사항](https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-install).
- GitHub 문서에는 x64 Base Windows 11 Desktop larger runner가 있다. 이 조직의 hosted-runners API는 미지원 응답을 반환했다. 현재 사용 가능한 조직 러너는 확보되지 않았다. 기존 Server 2025 x64 러너의 결과는 Windows 11 데스크톱 결과로 승계하지 않는다. [GitHub larger runners](https://docs.github.com/en/actions/reference/runners/larger-runners).
- 재개 환경은 승인된 별도 Windows 11 x64 VM 또는 전용 테스트 PC다. 실제 대화형 사용자, 관리자 승인, 지원 NTFS 백업 경로, 충분한 가용 RAM과 커밋 여유, QA 앱·인증서 등록 0건을 먼저 확인한다. VM은 시험 전에 스냅샷을 남긴다. 제품 Source와 현재 signed MSIX 해시를 위 보고서 값으로 고정한다.
- F:의 기존 원본과 증거는 보존한다. 외부 환경에는 승인된 전달 경로로 암호화 Artifact만 옮기고 기존 암호는 별도 보안 입력으로 사용한다. [기존 서명 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47235324250/artifacts/15787707719). 타임스탬프 없는 CER의 만료 2026-12-11 09:20:21 KST를 먼저 확인한다. 만료 후에는 별도 승인된 QA 서명 갱신이 필요하다.
- 남은 검증은 Windows 11 x64에서 임시 신뢰 및 SignTool 확인, 동일 signed MSIX 설치·실행, 합성 일정 한 건을 앱 외부 NTFS 위치에 암호화 백업, 정상 종료, QA 등록만 제거·동일 패키지 재설치, 일정 값 복원 대조, 정상 종료와 QA 등록·이번 인증서만 정리다. 합성 증거와 플랫폼·파일 해시만 보고한다. 실제 운영 프로필과 기존 클라우드 PASS 전체 재검증은 범위 밖이다.
