# 격리 NSIS 핸드오프 조사

이전 FINAL-GATE에서 고정 beta.21 NSIS 223,779,372바이트의 격리 loopback 전송 및 해시·서명 검증은 PASS였다. 설치 헬퍼는 `installer-running` 뒤 150초까지 종료 영수증을 남기지 않았다. [기존 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49342432169/artifacts/16785636643)

별도 Windows Runner에서 원본 NSIS와 `/S` 인수를 재사용했다. 기존 beta.20 앱은 종료했고, 설치기 실행 전 프로세스 조사에서 대상 앱이 남아 있지 않았다. 관찰 중 verified-cache의 NSIS에서 `powershell.exe` 자식들이 교체됐으며, 마지막에는 `old-uninstaller.exe`가 살아 있었다. 관측한 프로세스에서 최상위 창 핸들은 없었다. 이 증거만으로 별도 모달 입력 대기 또는 파일 잠금을 확정할 수 없다. 대상 EXE FileVersion은 관측 종료 시에도 beta.20이었다. 실제 종료 코드·완료·재실행·프로필 재검증은 관측되지 않았다. [별도 관찰 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49344364031/artifacts/16787401634)

잠금 파일이 가리키는 electron-builder 26.18.0의 NSIS 템플릿은 기존 앱 인스턴스 검사 때 PowerShell을 사용한다. 이전 버전을 제거할 때는 기존 uninstaller를 임시 위치의 `old-uninstaller.exe`로 복사하고 `ExecWait`로 실행한다. 경로·권한·파일 잠금·사용자 입력 중 무엇이 종료 지연을 일으켰는지는 미확정이다. 명시적인 `/D=`를 준 기존 수동 인플레이스 검수 PASS와, 제품 헬퍼가 `/S`로 실행한 자동 핸드오프는 다른 증거다.

제품 소스에서 확인된 문제는 설치기 실행 뒤 단일 `WaitForExit()` 동안 상태와 종료 코드가 갱신되지 않는 것, 대기 확인 예외를 설치기 비정상 종료와 같은 상태로 기록하는 것, 그리고 기존 앱이나 설치기의 종료를 확인하지 못한 뒤에도 파일 버전만으로 기존 앱 시작 조건을 평가하는 것이다.

수정 헬퍼에서도 같은 NSIS·제거기 경로가 관측됐다. 진단상 부모 앱 종료를 확인했고, 설치 종료는 확인하지 못했다. 이전 ASAR와 관찰한 프로필 파일의 해시는 유지됐다. 따라서 이전 설치본의 앱 자원 변경은 관측되지 않았으나, 전체 설치 파일·앱 실행 가능성·실제 복원 경로까지 확인한 것은 아니다. [수정 헬퍼 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49346832285/artifacts/16787903093)
