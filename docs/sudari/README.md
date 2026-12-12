# SUDARI-03B 검수

개발 기준은 beta.17 통합 브랜치 `codex/final-product-experience-fixes`의 `cce545a90c75c54891f8ed285b129ceb4c7df174`입니다. 제품 구현 커밋은 `5c5c65a8fa10811de5d9b96d81b0df2f5ecd64ef`입니다.

## 승인 디자인 참고 자료

[승인 시안](references/)에는 공급 ZIP의 데스크톱 시안 3장, 상태 시트 및 캐릭터 가이드가 있습니다. [PNG 해시](SHA256.txt)는 런타임에서 사용하는 승인 캐릭터 9종을 검증합니다. 공급 ZIP의 SHA-256은 `d39d1b0817d9b327360630bc0eb8f3a92bdc047839f49ac05ca0260013830889`입니다. 런타임 PNG는 모두 ZIP 엔트리와 바이트가 같습니다. 발 기준점과 크기는 렌더링에서 맞춥니다.

## Cloud 제품 Renderer 캡처

`electron-p0/renderer/palette/index.html`의 실제 React Palette를 Cloud Chromium에서 실행했습니다. 승인 시안과 별도로 보존합니다. 검수 스크립트는 합성 Task·Calendar 데이터와 테스트용 Preload 응답을 제공합니다. Windows 네이티브 창, OS 전체화면 상태 질의, 실제 공문 이미지 입력과 최종 저장, 업데이트 설치 및 종료 확인은 별도 검증 대상입니다.

| 장면 | 캡처 |
|---|---|
| 기본 위치, 기존 Dock 및 위젯 | [01](renderer/01-idle-dock-widgets.png) |
| 출근 인사 | [02](renderer/02-greeting.png) |
| 오늘의 업무 안내 | [03](renderer/03-briefing.png) |
| 긴급 업무 | [04](renderer/04-urgent.png) |
| 오늘 마감 | [05](renderer/05-due-today.png) |
| 개별 완료 | [06](renderer/06-completion.png) |
| 전체 완료 | [07](renderer/07-all-done.png) |
| 클릭 메뉴 | [08](renderer/08-click-menu.png) |
| 알림 일시 중지 | [09](renderer/09-pause.png) |
| 수다리 숨김 및 복원 | [10](renderer/10-hidden.png), [11](renderer/11-restored.png) |
| 작은 화면 | [12](renderer/12-small-screen.png) |

재현 시 저장소의 Electron Vite 설정으로 개발 서버를 연 뒤 `node docs/sudari/capture-renderer.mjs`를 실행합니다. Chromium 경로는 `SUDARI_CHROMIUM`으로, Vite 주소는 `SUDARI_VITE_ORIGIN`으로 지정할 수 있습니다.

## 집중 검사와 제한

- Main·Preload, Renderer, 테스트 TypeScript 프로젝트를 검사했습니다. 집중 단위 테스트와 Dock 검사 9건을 통과했습니다.
- 확장 Dashboard·Dock 검사에서 `src/dashboard/presets.test.ts` 1건이 실패했습니다. 동일한 실패를 승인 기준 SHA에서도 재현했습니다.
- Cloud에서 SheetJS CDN이 HTTP 403을 반환했습니다. Renderer와 집중 검증에는 별도 경로에 Excel 의존성만 제외한 동일 잠금 버전의 의존성을 설치했습니다. 제품 manifest와 lockfile은 그대로 유지했습니다.
- Windows 검증은 DPI·모니터 연결 해제·투명 영역 입력, 외부 전체화면 감지, 실제 공문 저장, 트레이·종료와 업데이트 동작을 포함합니다.
- 기본 사용 여부는 옵트인입니다. 알림은 음향 없이 표시하며 출퇴근 기준과 당일 일시 중지는 KST입니다.
