# Windows portable / NSIS preparation

The frozen product is df4bfee2198acf2a01090b31ec914b1e21c8d04b. Resource selection does not activate the document adapter. RC creation, installation and distribution are on hold.

Use the pinned Windows Electron 45.2.1 distribution and the existing approved production build and OCR staging. Stage the official IeumOffice 0.14.2 resources with scripts/desk22/stage-document-engine.ps1 before validation. The release source is pinned in that script. Do not use real documents. To inspect file selection only from the project root, run the following command.

```powershell
node --input-type=module -e "import {checkWindowsResources} from './scripts/electron-p0/check-windows-resources.mjs'; console.log(JSON.stringify(await checkWindowsResources()))"
```

The Windows beforePack hook runs this same check. It copies only the selected engine, OCR and notices to a temporary directory and verifies the pinned manifest and notice hashes. The selected array covers these areas, the builder-selected application files and the two runtime licenses. The existing native helpers in builder.json remain subject to their original checks. This does not verify a signed installer.

## Provenance

- The 76 paths in install-notices.tsv include the original engine LICENSE, NOTICE, Unicode and aggregate texts, 46 physical dependency notices, OCR, fonts, SheetJS, Electron and Chromium. The asar paths are logical paths. The seven standalone test and harness paths in exclude.txt must stay out of the app. Modules imported by application code are not removed.
- [saxes 6.0.0](https://github.com/lddubeau/saxes/blob/211fa0ebec9b628affc09219199639887174bfc3/LICENSE) and [OCR tr46 0.0.3](https://github.com/jsdom/tr46/commit/3a6f29721e7063b9ffd421e461a54beae6170001) supplement incomplete upstream notice sets. The JS file retains original notices for 26 package versions contributing to 35 verified chunks, including pako MIT and zlib terms.
- [Closure-05](https://github.com/school-health-hub/BOGUNON_DESK/blob/d9e1edb53abddcfd7094470d996b87bb7708199a/reports/desk22-license-closure-05/UPDATED-LICENSE-INVENTORY.json) remains the obligation inventory. Preserve Apache-2.0 and applicable notices for the CLI and hwp5, modification notices for altered sources, MIT terms for rhwp and the PDFium wrapper, PDFium BSD and embedded third-party terms, Unicode and the upstream copyright and license texts. The fixed aggregate includes PDFium, rhwp and hwp5 sections. It does not prove completeness for the linked components and embedded assets of these WASM files or the CJS bundle. Final clearance requires that mapping and checking the offline notices and Hancom attribution on the actual distribution. No runtime changes are authorized.
