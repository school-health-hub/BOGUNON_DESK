# Legacy 기능 복구 대안 비교

> 03A 설계 제출 · 2026-12-13 UTC · 제품 구현·검수 결과가 아닌 후속 승인용 제안. 03B HOLD.

| 대안 | 보안성 | 비용·기능 영향 | 판정 |
| --- | --- | --- | --- |
| 기존 bridge namespace만 분리 | 같은 sender가 모든 namespace 호출 가능, 단독으로 우회 차단 불충분 | 낮은 비용, UX 변화 적음 | 보조 수단 |
| 기능별 typed operation만 추가 | schema/실행 권한 분리 가능, 같은 Renderer의 원문을 LOW 필드로 넣는 문제 잔존 | 중간, 기존 함수 재사용 높음 | 필수지만 단독 불충분 |
| 별도 최소 실행 context | 실제 자료 접근 권한을 분리, parent proxy/공유 storage 차단 필요 | 중간 이상, 기존 입력부와 dirty lifecycle 연결 필요 | LOW 일반 작성에 권장 |
| generic generation 정책 보호 | 기존 API 호환성과 자연어 유지, 목적 위조·검사 미탐 관리 필요 | 중간, 기존 업무 영향 작음 | privileged sender에는 MEDIUM 기본 adapter |
| typed + Main context + generic 호환 adapter | 기존 업무와 안전 경계 모두 검증 가능 | 기능별 단계 구현, 전체 Renderer 교체 불필요 | 추천 |

현재 blockSharedGeneration을 단순 삭제하지 않는다. 각 진입점은 context role과 policy registry로 허용되는 경우에만 기존 생성 엔진에 전달한다. privileged workspace의 기존 generate({tool,prompt})는 호환 adapter로 유지하되 tool 문자열을 LOW 권한으로 해석하지 않는다. 현재 원문을 보유한 context는 안전한 MEDIUM 검사/필요 승인 흐름으로 실행한다. 새 작성 LOW 흐름은 분리된 입력 context에서 직접 사용자 요청으로 실행한다.

모든 기능을 B schema에 맞추지 않는다. Newsletter text는 기존 structured request, Finder 일반 작성은 기존 자유 prompt, 공문은 기존 create/revision/summary 입력, Purchase는 기존 승인한 이미지 packet을 각 policy가 검사한다. 실제 최종 URL/body가 모두 authority에 결합되기 전 해당 adapter만 미완료로 둔다. 다른 검증된 Provider/기능을 함께 막지 않는다.

권한 차단 테스트는 raw IPC/legacy marker 제거/operation·tool 바꾸기/parent proxy/다른 frame·계정 capability/모델·URL·body 변경을 대상으로 한다. 성공 조건에는 실제 기존 업무 생성과 결과 검토까지 포함한다. 버튼 숨김/새 보안 suite PASS만으로 복구 완료 판정하지 않는다.

context 분리 때문에 LOW 입력부를 일시적으로 구현하지 못하더라도 안전하게 검증된 MEDIUM 전송본 검토 경로를 기능별로 복구할 수 있다. 이를 최종적으로 모든 정상 업무에 확인창을 강요하는 설계로 고착하지 않는다. 해당 기능의 LOW 경로는 분리 완료 및 무확인창 검증을 별도 마일스톤으로 둔다.
