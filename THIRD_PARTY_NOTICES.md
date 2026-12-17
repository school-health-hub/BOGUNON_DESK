# Third-Party Notices

BOGUNON DESK includes or depends on third-party open-source software.
Those components remain subject to their respective licenses.

Key directly used components include:

| Component | License |
| --- | --- |
| Pretendard / @fontsource/pretendard | SIL Open Font License 1.1 |
| Sniglet | SIL Open Font License 1.1 |
| React / react-dom | MIT |
| Supabase JavaScript client | MIT |
| Tauri and Tauri plugins | MIT and/or Apache-2.0 |
| Lucide | ISC |
| react-grid-layout | MIT |
| TypeScript | Apache-2.0 |
| Vite / Vitest | MIT |
| Rust crates listed in `src-tauri/Cargo.lock` | Individual upstream licenses |

The authoritative license text and attribution for each dependency are
provided by the corresponding upstream project/package. Dependency
versions are pinned or recorded in `package-lock.json` and
`src-tauri/Cargo.lock`.

## Pretendard

Pretendard is distributed under the SIL Open Font License 1.1.
The font is consumed through the `@fontsource/pretendard` package.

## Notes for binary distribution

When distributing compiled Windows installers, preserve all notices and
license obligations required by bundled third-party software. Before a
production release, regenerate or review the dependency license inventory
against the committed lockfiles.

## INSTRUCTOR-02 spreadsheet adapter

The health-support instructor XLSX import/payment-statement adapter reuses SheetJS
Community Edition 0.20.3 from the original BOGUNON web implementation.
Source: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
License: Apache-2.0; full text is retained in
`school-workspace/instructors/SHEETJS-LICENSE.txt`.

## Sniglet

The SUDARI wordmark uses Sniglet under the SIL Open Font License 1.1. The Windows application includes the original license alongside the font in `main/sudari-assets/sniglet-OFL.txt`. [Original license](scripts/qa/sudari-ux-03/fonts/sniglet-OFL.txt)

## IeumOffice document engine

The optional local HWP/HWPX document feature uses a subset of the IeumOffice
0.14.2 CLI, based on GenOffice. The public project is maintained at
[pblsketch/ieumoffice](https://github.com/pblsketch/ieumoffice) and the
[source revision is pinned](https://github.com/pblsketch/ieumoffice/tree/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91).
See the [upstream legal notices](https://ieumoffice.com/legal.html) and the
[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

For an engine-inclusive distribution, preserve the upstream LICENSE, NOTICE,
Unicode license, and applicable third-party license and attribution texts.
This summary does not replace those texts. The final notice set must match
the exact CLI, WASM, and other resources included in that distribution.

> 본 제품은 한컴의 HWP 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다.

[한컴 HWP·OWPML 공개 규격](https://online.hancom.com/support/downloadCenter/hwpOwpml)
