# DESK22-B1 공식 자산 검증

## 결론

검증된 Windows asset SHA-256은 `f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487`다. DESK22-A-WIN 기록과 GitHub metadata 및 신규 다운로드가 일치한다. DESK22-B의 `f5a19297...` 값은 실제 파일에서 나온 값이 아니라 staging script에 수기로 잘못 전사된 값이다.

## 공식 metadata

- Release ID: `481609378`, tag `v0.14.2`, published `2026-12-14T12:29:12Z`
- Asset ID: `879654545`
- 이름: `IeumOffice-Setup-0.14.2.exe`
- 크기: `292,485,126 bytes`
- created: `2026-12-14T12:48:05Z`
- updated: `2026-12-14T12:48:17Z`
- GitHub digest: `sha256:f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487`

`gh release download`로 신규 다운로드한 파일의 전체 hash와 크기가 위 metadata와 일치했다. A-WIN 보고서도 같은 hash와 크기를 기록한다. B1 staging은 이 신규 파일을 7-Zip으로 직접 해제한 단일 경로 `resources/cli/genoffice.cjs`에서 수행했다.

Manifest, PowerShell downloader, DELIVERY와 보고서는 검증값으로 정정했다. Manifest에는 asset ID/크기/created/updated/hash를 함께 고정한다.
