# V11 baseline
2026-12-09; main 01e71e2d0fb3e8e20197df044670493bff835a77. Fresh checkout, no AGENTS.md. Node/Vite/TS/Phaser versions pinned in package-lock. npm ci, npm test, npm run build exit 0. Build emits a >500 kB chunk warning (1.49 MB uncompressed). Logs: ../artifacts/.

3270-line game.mjs owns simulation, DOM, save and audio. Renderer is 10 small TypeScript files. Original map and character WEBP and MP3 provenance is undocumented. Existing two screenshot baselines remain available in tests/visual and Git history.

Evidence → cause → action → verification:
- Numeric hit labels every hit → unconditional damageEnemy addFloatText → persistent opt-in setting → regression/browser tests.
- Whole-painting deformation → overlapping limbs in source → independent drawn limbs baked per frame → frame atlas inspection and captures.
- Unverified old asset licenses → no source manifest → original replacement public directory → hashed license manifest and network audit.
- First campaign has ten waves → region data → twenty authored waves → simulation and browser campaign tests.

Physical phone/GPU: unavailable, NOT TESTED. Headless Chromium / SwiftShader evidence is emulation only.
