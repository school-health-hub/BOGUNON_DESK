# DESK22-C1 보안 검토

## 적용 계약

- Renderer는 opaque grant ID와 구조화 payload만 전달한다.
- grant는 sender ID, frame routing ID, consumer와 operation에 결속된다.
- TTL 60초, 1회 소비, 완료/폐기 후 재사용 거부를 적용한다.
- 입력 grant 소비 시 canonical path, 파일 identity와 SHA-256을 다시 확인한다.
- 출력 grant는 Main save dialog, 부모 identity 재검증, 기존 파일 거부를 적용한다.
- 문서 path와 본문은 응답·로그에 남기지 않는다.
- flag는 renderer/env 일반 입력으로 활성화할 수 없고, 격리된 비패키징 QA 조건에서만 켜진다.
- navigation, destroyed, render-process-gone, will-quit에서 owner grant와 job을 정리한다.
- B2의 allowed roots, symlink/junction/reparse, timeout, child 환경 격리와 원본 보호를 그대로 사용한다.

## 실제 검증

Windows runner에서 Electron 45.2.1 실제 Main, typed preload와 제한 IPC를 경유했다. outbound firewall이 Electron 실행파일을 차단한 동안 문서 읽기·생성·편집이 성공했다. flag off와 engine missing은 기존 앱을 중단하지 않았다. renderer iframe에는 bridge가 노출되지 않았고 임의 path는 거부됐다. 종료 후 신규 Electron process는 0이었다.

## 잔여 위험

- 모든 Windows reparse tag의 handle 기반 검사와 TOCTOU 완전 제거는 미구현이다.
- OS Job Object 기반 hard memory/process cap은 미구현이다.
- 제품 자체의 네트워크 syscall 차단은 미구현이다. 이번 PASS는 격리 runner firewall 결과이며 제품 보장과 구분한다.
- IeumOffice 공식 Windows installer는 Authenticode 미서명이다.
- Node/WASM/폰트 전체 재배포 라이선스의 수동 법무 검토가 완료되지 않았다.
- 엔진 83,108,165 bytes는 후보 리소스일 뿐 builder에 반영되지 않았다.

위 항목은 C1 독립 후보 PASS를 막지 않지만 C2 제품 통합 또는 D 패키징의 gate로 유지한다.
