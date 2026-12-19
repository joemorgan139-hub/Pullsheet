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
| 3D CAD view tools, code findings with fixes, offsets/saddles, bending sheet, auto routing, racks, circuits, clash list, 3D takeoff + Excel, DXF/IFC export (conduit stages 2-6) | Joseph 2026-12-18 master prompt; beta scope 2026-12-19 | test copy 2026-12-19 | Written for Pullsheet. NEC 2023 344.30(B)(2), 348/350 support rules, 210.20(A), 220.14(I); bending math from first principles; A* is a textbook search; XLSX written from the public Office Open XML spec; DXF R12 and IFC4 from the public format specs (IFC checked with IfcOpenShell, test only) |
| Drafting phases 1-6: redo, angle steps, square-to/parallel snaps, spatial index, line weights/types, layer lock, groups, mirror, X/Y readout, right-click menu, shortcuts; sheets, buildings and levels, blank sheets, title blocks, sheet index; symbol library format, editor, versions, project/company libraries, JSON import/export; circuits linked to devices and panel schedules, checks, auto numbering, switch legs, schedules, one-line/riser SVG; plan <-> 3D device sync with conflicts; takeoff by sheet/level/room/circuit; issue states, revisions, compare, object history, frozen estimate quantities, revision clouds and tables; viewports; vector PDF set; DXF line types | Joseph 2026-12-18 drafting master prompt; he chose "Add drafting phases 1-6 too" 2026-12-19 7:53 AM CT | test copy 2026-12-19 (module 052) | Written for Pullsheet on its own CAD layer (module 020). The 62 standard symbols are Pullsheet's own drawings, converted to the new format by recording them. Sheet sizes ARCH/ANSI are public standards. pdf-lib (MIT) writes the PDFs. No competitor UI, symbols or file formats copied |

Patent review flags (policy item 9): automatic conduit routing (A*), automatic clash detection, plan-to-3D device sync and revision compare/clouds exist in commercial BIM/CAD products; run a patent search on routing and clash claims before commercial release. Pullsheet's methods are general textbook algorithms written independently.
