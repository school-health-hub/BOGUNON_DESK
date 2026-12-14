# B21-PRODUCT-FIX-02 회귀 증거

- 301개 소스 및 69개 영향 범위, Main·Renderer·Tests TS는 같은 런타임 Source로 실행했다. 첫 브라우저 실행의 세로 드래그 fixture는 카드 한 장의 높이만큼으로 grid가 제한되어 빈 행이 없었다. 제품을 변경하지 않고 아래쪽의 격리 카드로 이동 가능 행을 확보했다. [소스·TS 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49344709043)
- 최종 Windows-hosted Chromium은 실제 컴파일된 제품 Renderer·CSS와 합성 Preload를 사용했다. 선택 상태에서 IPC y=7→3 이후 메뉴 좌표 이동을 확인했다. 정상 배치 정리 뒤 편집 영역의 y=20, 높이 80px 대비 카드 y=120을 관측했다. 핸들은 hit-test를 통과했고 세로 드래그가 저장 좌표를 바꿨다. 네 프리셋의 중앙·가장자리, 키보드 및 학교 런처, 가로 드래그·크기 변경·충돌 거부·설정 확인창·저장 복원도 통과했다. [최종 QA 및 합성 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49345855649/artifacts/16788131694)
- 종료 및 취소 시 선택 카드 style observer가 0개로 돌아오는 것을 측정했다. ResizeObserver 및 예약 프레임의 취소는 소스 정리 경로로 확인했다. 사방 공간이 부족한 달력 위치에서 메뉴와 핸들이 작업 영역에 남았다.
- Chromium GUI는 OS 마우스가 직접 조작한 Electron 설치본이 아니다. 새 후보의 Windows OS 입력, 물리 다중 모니터 및 실제 고배율은 NOT RUN이다. 동결 beta.21 Win32 증거는 그대로 보존했다.
