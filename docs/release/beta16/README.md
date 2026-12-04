# beta.16 일반판 배포 준비

이 폴더는 새 QA 보고서가 아니라 실제 Release에 사용할 자료와 승인 manifest입니다.

- 현재 공개: **v2.0.0-beta.15 사전 릴리스**, 안정판 latest 없음.
- 추천 후보: **2.0.0-beta.16 수동 다운로드 시험판**, Source **0d3082963fa3914cfc605220a832f189cab0fbf4**.
- [비공개 Draft Release](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/untagged-aca9c31d896dee0a7099): 권한 있는 저장소 검토자만 확인. 일반 사용자에게 공개하지 않음.
- [Windows 파일 준비 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47247368545): 기존 EXE 복호화·해시·ASAR 설정 확인 및 Draft 업로드 완료. 제품 빌드/제품 실행/기존 테스트 반복 없음.
- [암호화 장기 보존 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47247368545/artifacts/15793577637): EXE 평문 대신 기존 암호문을 보존. 만료 2027-03-04 10:54:05 KST.
- Store MSIX/Store no-Finance 브랜치는 제외. 일반판 Finance와 native CLI5/OCR 유지.

## 실제 준비 파일

Draft에 NSIS EXE·Portable EXE·SHA256SUMS.txt·INSTALL-KO.md·RELEASE-NOTES.md·SCREENSHOTS.zip·CANDIDATE-INSPECTION.json을 업로드했다. 배포 manifest PUBLIC-RELEASE-PREPARATION.json도 추가한다. EXE의 서버 측 digest를 고정 승인값과 대조했다. SCREENSHOTS.zip은 실제 Windows Palette/메모 PNG 2장과 출처이며 현재 Source의 새 GUI 실험이나 Google/Workspace 실연동 증거가 아니다.

[설치 안내](INSTALL-KO.md) · [즉시 사용할 Release Notes](RELEASE-NOTES.md) · [정확한 승인/게시 manifest](PUBLIC-RELEASE-PREPARATION.json)

## 공개 전에 결정할 세 가지

1. **Google 공개 이용 조건:** 기존 QA 성공과 일반 사용자 허용을 구분한다. 현재 버튼/연결 코드는 **비활성화된 상태가 아니다**. 일반 사용자 지원은 미확정이라고 문구에 명시했다. 이 제한을 포함한 시험판 공개를 승인할지, 실제 버튼을 비활성화한 별도 후보가 필요한지 결정해야 한다. 후자를 선택하면 설정 공급을 제외하는 최소 클라우드 새 빌드/새 해시가 필요하며 기존 ASAR를 사후 수정하지 않는다. 지금은 임의 새 빌드를 하지 않았다.
2. **미서명 시험판 범위:** 두 파일 모두 NotSigned. 유료 인증서나 자체서명 신뢰 설치 없이 무료 시험판으로 제공할 때 SmartScreen/기관 정책 제한을 사실대로 알린다. 과거의 '정식 서명 출시 차단'을 해소됐다고 하지 않는다. 사용자의 최종 승인은 이 정확한 미서명 시험판 범위와 파일 해시를 대상으로 한다. 정식 안정판으로 승격하지 않는다.
3. **업데이트 분리:** 예정 태그는 **desktop-v2.0.0-beta.16**, prerelease=true, make_latest=false. beta.15와 후보 소스의 기존 catalog는 v로 시작하지 않는 태그를 제외하므로 이번 공개물을 자동 업데이트 대상으로 쓰지 않는다. 기존 v2.0.0-beta.15·bogunon-update.json·운영 피드는 변경하지 않는다. 승인 없는 Ed25519 키 생성이나 가짜 매니페스트를 만들지 않는다. 향후 자동 업데이트는 기존 키 소유자의 승인 서명/배포 작업으로 별도 제공한다.

## 데이터 호환성 및 한계

기존 공개 beta.15 태그 Source dc0bf16f2ff5d7f02171e94fe35a7b978053a11e와 비교:
- Finance 소스/CLI의 선택한 36개 파일은 Git blob 동일.
- local-events.ts/local-tasks.ts/account-vault.ts 동일.
- Electron appId 동일, NSIS deleteAppDataOnUninstall=false 동일.
- 이것은 소스 호환 근거이며 실제 서명된 beta.15→beta.16 업데이트·제거·재설치/모든 이전 버전 실험을 대신하지 않는다.

기존 원고·일정·Finance DB·키·Vault·QA 프로필을 읽거나 변경하지 않았다. 백업 없는 자동 migration/다른 PC의 DPAPI 이전을 제공하지 않는다. Store 전용 .bogbackup은 일반판에 포함되지 않는다. 지원되는 기존 도구별 export/Finance 암호화 백업과 원본 프로젝트 보관을 안내한다.

## 계보와 게시 실행

main b44c6c64995738af13a969352b4ccdac87af16e9와 일반판 인계 ade42c42e0b87413444a86f2c111af80c44c3acf는 diverged(ahead334/behind6)다. 무조건 merge/fast-forward하지 않았다. 배포 tag의 target은 main이 아니라 실제 패키지 Source 0d3082963fa3914cfc605220a832f189cab0fbf4로 고정한다.

승인 후 실행할 작업은 **Draft 468583871의 기존 파일을 그대로 사용하여 desktop-v2.0.0-beta.16 수동 prerelease로 게시하고 make_latest=false를 유지**하는 것이다. main 병합, 기존 Release 수정, 업데이터 자산 게시, 제품 재빌드, 전체 QA 재실행은 하지 않는다. 다만 승인 시 위 Google/미서명 조건이 해소되거나 승인 범위에 명확히 포함돼야 한다. 승인 전에는 draft=true/published_at=null로 유지한다.

소개 홈페이지는 제품 소스의 BOGUNON 웹앱 https://bogunon.vercel.app 링크만 확인했고, 저장소 homepage는 비어 있다. /desk 소개 페이지의 현재 접근 가능성을 확인하지 못해 공식 다운로드 링크로 임의 게시하지 않았다. 지원은 [GitHub Issues](https://github.com/school-health-hub/BOGUNON_DESK/issues/new)를 사용하며 공개 글에 개인정보·키·로그인 자료를 넣지 않도록 안내했다.
