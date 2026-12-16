# Windows 성능 측정

| 작업 | 실측 |
|---|---:|
| 최초 capability probe | 739.4 ms |
| 반복 capability probe | 694.3 ms |
| HWP 읽기 | 2,120.4 ms |
| HWPX 읽기 | 2,176.5 ms |
| HWPX 생성 + 재열기 | 4,783.0 ms |
| HWPX 사본 편집 + 재열기 | 4,743.4 ms |
| Main peak RSS | 88,154,112 bytes (84.07 MiB) |

예상 무결성 검사 횟수는 capability 1, read 2, create 3, edit 3이며 보호 수준을 낮추지 않았다. child process peak working set은 artifact `process-observation.json`에 수집됐지만 최종 요약값으로 승격하지 않아 NOT REPORTED로 유지한다. 작업 종료 후 임시 항목 0개와 잔여 Electron process 0개를 확인했다.

OS Job Object memory hard cap은 현재 없다. document bomb과 악성/오작동 child에 대한 방어를 강화할 수 있으므로 B2 후보이나, Electron executable을 함께 쓰는 다른 제품 process를 오종료하지 않도록 job별 child 할당과 kill-on-close를 별도 설계해야 한다.
