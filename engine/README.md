# Pullsheet conduit engine (in development)

Pure-JavaScript geometry and layout engine for the 3D conduit tool. No screen code.
Not shipped: the live page and the apps update from `main` only.

- `psce.js`: data (sizes, ODs, locknuts, strut, NEC Ch. 9 Table 2 radii), centerline with true bend arcs, developed length, offsets, rolling offsets, saddles, distances, panel face layout with strut stand-off.
- `test_psce.js`: `node engine/test_psce.js`, hand-worked cases.

Written independently for Pullsheet; data sources are noted beside each table.
