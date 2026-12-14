# Compact 편집 결함 원인

부모 Palette의 layout effect는 React의 layout 또는 surface 신호가 갱신될 때 메뉴를 측정했다. 선택 카드의 실제 RGL transform이 그 이후 적용되면 메뉴 좌표는 이전 카드에서 계산된 값으로 남을 수 있었다. 기존 IPC y=7→3 검수에서 700ms 후에도 메뉴가 핸들을 덮었고 재선택 후 정상화됐다. [동결 IPC 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337253783/artifacts/16781243413)

정상 ‘배치 정리’에서는 메뉴 좌표가 갱신됐지만, Compact에서 줄바꿈된 상단 편집 제어 영역이 첫 행 핸들의 hit target을 가렸다. 원래 검수에서 카드가 (28,72)로 이동했고 해당 핸들의 실제 DOM hit target은 `.palette-edit-controls`였다. 메뉴 잔류와 별개다. [동결 정상 조작 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49341496418/artifacts/16782528303)
