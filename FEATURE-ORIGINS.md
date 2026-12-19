# Feature origins and design decisions

Required by Pullsheet's Independent Development Policy (item 7). Each major feature: who asked for it, when, how it was built, and which public references it relies on. No competitor code, graphics or documents were used.

| Feature | Requested | Built | Origin and references |
| --- | --- | --- | --- |
| Takeoff on PDFs, counts, lengths, scales | Joseph, Dec 2026 (earlier chats) | builds 11-12 | Written for Pullsheet; PDF.js for drawing |
| Estimate, price list, Elliott prices | Joseph 2026-12-11 | 11p-11q | Prices typed by user or from supplier's public online book with dates; no supplier API |
| Cloud sync, company roles | Joseph 2026-12-12, 12-14 | 12q, 14g | Supabase REST + row-level security written for Pullsheet |
| 3D room layout, NEC 2023 working space | Joseph 2026-12-14 | 14f, 14i | NEC 2023 110.26, Chapter 9 Tables 1-2, 358/344/352 support rules; three.js (MIT) |
| Trace room on PDF to 3D | Joseph 2026-12-14 | 14k | Written for Pullsheet; uses the sheet scale |
| Conduit groups, pads, lineups | Joseph 2026-12-14 | 14l | Written for Pullsheet; NEC 110.26(C) |
| Combine PDFs | Joseph 2026-12-15 | 14m | pdf-lib (MIT) |
| Signed self-updates | Joseph approved 2026-12-14 | 14h, 14n | ECDSA P-256 (WebCrypto, CryptoKit) |
| Conduit engine (psCE): centerline, true bend arcs, offsets, saddles, face layout, strut stand-off | Joseph 2026-12-18 (master prompt) | test copy 2026-12-19 | Plane geometry worked from first principles (tangent setback R*tan(t/2), arc R*t, offset H/sin a, shrink H*tan(a/2)); NEC 2023 Ch. 9 Table 2 radii; EMT ODs from Unistrut's public P1425-31 page; locknut ODs from a published manufacturer table (editable); strut depths 1-5/8 and 7/8 per Joseph |

Patent review flags (policy item 9): automatic conduit routing (A*) and automatic clash detection exist in commercial BIM products; run a patent search on routing and clash claims before commercial release. Pullsheet's methods are general textbook algorithms written independently.
