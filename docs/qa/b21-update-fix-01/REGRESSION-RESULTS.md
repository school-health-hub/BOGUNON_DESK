# B21-UPDATE-FIX-01 회귀 증거

- Windows 집중 회귀 **36/36 PASS** 및 Main TypeScript PASS. 기존 실행 파일 검증·변조 거부·파일 접근 실패·부모 종료 후 설치기 실행, 신규 진행 중 설치기 관찰과 실제 종료 코드 기록, 서명·다운로드·설치 동의 모듈 검사를 포함한다. [Windows 소스 테스트](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49347045154/artifacts/16787738507)
- 진행 중 테스트는 일시 실행되는 합성 Windows 프로그램을 사용한다. 대기 상태에서 설치 PID가 살아 있는지 확인하고, 실제 종료 코드 7이 나온 뒤에만 실패로 분류했다. 합성 이전 앱 파일 내용은 일치했다. 실제 NSIS 롤백을 검수한 결과는 아니다.
- 초기 JSON 진단 후보에서는 Windows 헬퍼 상태 테스트가 통과하지 않았다. PowerShell 모듈 로딩에 의존하지 않는 고정 텍스트 상태 기록으로 줄이고 같은 테스트를 통과시켰다. 실제 지연의 내부 원인으로 이 차이를 단정하지 않는다. 별도로 시도했던 직접 PowerShell 실행 변경은 보존 최종 런타임에서 되돌렸다. 기존 분리 시작 경로와 `/S`를 유지한다.
- 실제 설치본 E2E, 물리 다중 모니터, 실제 고배율은 NOT RUN. 운영 피드·인증서·변경된 바이너리의 서명은 다루지 않았다.

## 실제 고정 패키지 + 수정 헬퍼

Windows 격리 runner에서 원래 beta.20 NSIS로 합성 자료를 만들고, 원본 beta.21 NSIS의 SHA-256 및 서명 fixture를 대조해 수정 헬퍼로 전달했다. 150초 뒤 진단은 `installer-running`, `parentExited=True`, `installerExited=False`, 종료 코드 없음, `restart=not-attempted`를 기록했다. 해당 시점에 NSIS와 `old-uninstaller.exe`가 남아 있었다. 진행 중 프로세스를 종료하거나 실패·롤백 성공으로 판정하지 않았다.

비교한 설치본은 EXE FileVersion beta.20이었고 `app.asar` 및 합성 일정·할 일·메모 파일 세 개는 관측 전후 SHA-256이 같았다. 이 결과는 관측한 설치 경로와 파일들에 한정된다. 이전 앱이 다시 실행되는지, 다른 설치 파일에 부분 변경이 있었는지, 사용자가 실제로 복구할 수 있는지는 미검증이다.

이 실행에 사용된 선행 QA 정리 단계는 작업 파일이 사용 중이라 실패했다. 이후 독립 브랜치에서는 진행 중이거나 관측이 불확실한 영수증이 있으면 Runner 전용 임시 파일을 그대로 두도록 정리 단계를 변경했다. 파일 잠금이나 설치 대기의 원인은 확정하지 않았다. [실제 후보 헬퍼·설치기·자료 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49346832285/artifacts/16787903093)
