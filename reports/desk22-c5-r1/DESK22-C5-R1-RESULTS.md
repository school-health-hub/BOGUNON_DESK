# DESK22-C5-R1 PNG/PDF 실제 출력 보완 결과

## 판정

**BLOCKED — 제품 기준선 공통 Windows renderer timeout**. C5 HWPX 기능 PASS는 유지하지만 PNG/PDF 실제 출력 완료 조건은 충족하지 못했으므로 C5 전체 판정은 PARTIAL을 유지한다.

- 비교 기준: beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`
- 브랜치: `feature/desk22-c5-r1-render-qa`
- 최종 비교 Run: [49787759297](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49787759297)
- 제품 Source 변경: 없음

Artifact는 beta.24 `16994424144` (`sha256:1c7fab50537e3513d2034a63fd24f9f89718022f5c161bd1d1953f1bb56b74e5`), C4 `16995616439` (`sha256:583b309a8220df028ef022ab0a8dfc1809ee7e159304815298a722d30e2ff1f1`), C5 online `16993662643` (`sha256:8cda395511238ad0288a0d3578faecdfae1f54b42bb46f8a9d8266130e638bfc`), C5 offline `16995646266` (`sha256:585d56e764abaee006159952b4b7fe1a64b5b2bb7aa2db2a02e0251493388422`)이며 모두 2027-01-15 만료다.

## 원인 분석

초기 재현 하네스에는 세 가지 독립 결함이 있었다. 고정 QA source checkout, PowerShell boolean 직렬화, Windows 승인 임시 루트 지정이 잘못되어 제품 renderer 전에 실패했다. 이를 QA 코드에서만 수정했고 기존 renderer는 변경하지 않았다.

수정 후 동일 Electron 45.2.1, Node 24.22.1, 합성 소식지·이미지·폰트·출력 옵션과 240초 bounded test timeout으로 세 기준선을 비교했다. 네 조건 모두 스튜디오 준비와 Main 소유 저장 확인 흐름에 진입했으나 실제 render 완료 응답을 받지 못했고 worker teardown도 60초를 초과했다. C5 온라인과 outbound firewall 차단 결과가 같고 beta.24 및 C4에서도 동일하므로 `BASELINE_EXISTING`으로 분류한다. C5 신규 회귀는 0건이다.

## 실제 출력 판정

| 조건 | PNG | PDF | 분류 |
|---|---|---|---|
| beta.24 online | BLOCKED | NOT RUN (PNG 선행 timeout) | BASELINE_EXISTING |
| C4 online | BLOCKED | NOT RUN (PNG 선행 timeout) | BASELINE_EXISTING |
| C5 online | BLOCKED | NOT RUN (PNG 선행 timeout) | BASELINE_EXISTING |
| C5 outbound blocked | BLOCKED | NOT RUN (PNG 선행 timeout) | BASELINE_EXISTING |

PNG signature, decode, 2480×3508 크기, non-white/contrast와 PDF signature, parse, 1 page, content stream 검사는 하네스에 구현했지만 파일 생성 단계에 도달하지 못했으므로 PASS로 기록하지 않는다. firewall 결과는 폐기 가능한 runner의 Electron outbound rule이며 제품 자체 네트워크 차단 보장이 아니다.

## 변경 범위와 잔여 위험

변경은 R1 전용 workflow와 `ux-cleanup-03-output.e2e.ts`뿐이다. C5 제품, 기존 PNG/PDF renderer, builder, Release/updater를 수정하지 않았다. 실제 출력 완료 원인은 renderer 내부 phase telemetry가 없어 더 세분화하지 못했으며 별도 기존 제품 renderer 결함 트랙이 필요하다. Job Object, 모든 reparse tag handle 검사, 제품 자체 네트워크 강제 차단, 화면읽기 프로그램과 재배포 라이선스 검토도 미해결이다.
