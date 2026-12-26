# Third-party software in Pullsheet

Kept under Pullsheet's Independent Development Policy (item 6). Update this file and `sbom.cdx.json` whenever a dependency is added, removed or upgraded.

| Component | Version | License | How it is used | Where |
| --- | --- | --- | --- | --- |
| PDF.js (pdfjs-dist) | 4.10.38 (3.11.174 fallback) | Apache-2.0 | Draws PDF pages | Loaded from cdnjs/jsdelivr at run time; bundled in the Windows app (`/pdfjs/`) |
| three.js | r187 (trimmed) | MIT | 3D room layout and conduit view | Inlined, `src/scripts/031-*` |
| pdf-lib | 1.17.1 | MIT | Combine PDFs into one plan set | Inlined, `src/scripts/043-vendor-pdf-lib.js` |
| pako (in pdf-lib) | 1.0.x | MIT AND Zlib | Compression inside pdf-lib | In pdf-lib bundle |
| UPNG (@pdf-lib/upng) | 1.0.x | MIT | PNG decoding inside pdf-lib | In pdf-lib bundle |
| @pdf-lib/standard-fonts | 1.0.x | MIT | Standard PDF font metrics | In pdf-lib bundle |
| tslib | 1.11.x | Apache-2.0 | TypeScript helpers inside pdf-lib | In pdf-lib bundle (notice kept) |
| Inter typeface | current | OFL-1.1 | UI font | Google Fonts at run time, system font fallback |
| web-ifc | 0.0.81 | MPL-2.0 | Reads IFC (BIM) models for IFC import (test copy beta08) | Not bundled. Downloaded unmodified from cdn.jsdelivr.net (unpkg.com fallback) only when an IFC file is opened; script checked by SRI sha384, wasm by SHA-256 before use. Source: github.com/ThatOpen/engine_web-ifc |
| Tesseract.js | 7.0.0 | Apache-2.0 | Reads room names and numbers off picture or line-drawn plan sheets (plan scan, build 22l), on the device | Not bundled. Downloaded unmodified from cdn.jsdelivr.net (unpkg.com fallback) only when the user taps "Read room names from the picture"; main script checked by SRI sha384. Source: github.com/naptha/tesseract.js |
| tesseract.js-core | 7.0.0 | Apache-2.0 | Tesseract OCR engine compiled to WebAssembly (used by Tesseract.js) | Same as above; pinned version |
| @tesseract.js-data/eng | 1.0.0 | MIT (data from tesseract-ocr/tessdata, Apache-2.0) | English recognition data (4.0.0_best_int) | Same as above; pinned version |
| Neutralinojs | see Windows build | MIT | Windows desktop wrapper | Windows app only |

Test-only tools (never shipped in the app): Playwright (Apache-2.0) and headless Chrome for browser tests; ezdxf (MIT) to check DXF files; openpyxl (MIT) to check Excel files; IfcOpenShell (LGPL-3.0) to validate IFC files.

Services (not bundled code): Supabase (sign-in, sync, storage; free plan), Open-Meteo (weather for daily reports; free for non-commercial use only, paid plan needed if Pullsheet is sold), GitHub (app updates), Google Drive (user's own files through Drive for desktop or the Drive app).

Not used, and why: DWG readers (LibreDWG is GPL, ODA SDK is paid).

MPL-2.0 notes for web-ifc: Pullsheet does not change or copy web-ifc files, so no Pullsheet source has to be shared under MPL. If web-ifc is ever bundled (for example offline in the Windows or iPad app), ship its files unmodified with its LICENSE.md and say where its source is. Joseph approved web-ifc on 2026-12-19.

Beta07 (2026-12-19) adds no third-party code, fonts or symbol art. The 148 added symbols, SVG/DXF symbol import and one-line drawings are written for Pullsheet.

beta09 (2026-12-19): no new third-party code or assets.

2026-12-22 (build 22l): Tesseract.js added for on-device text recognition in the plan scan (room names on picture or line-drawn sheets). Free, Apache-2.0/MIT, nothing sent off the device; picked by the project coordinator, Joseph can say no.

2026-12-22 (build 22t): resedit 3.1.1 and pe-library (both MIT) are used only on the build machine to put the Conduit Cowboy icon into the Windows exe. Not shipped in the app. The icon is our own drawing.

2026-12-22 (build 22u): 073-planvec.js (plan line reader) is our own code. No new third-party code.
